import { describe, expect, it } from 'vitest';
import { endHeroTurn, heroMoveOptions, previewAbility, useAbility } from '../src/engine/combat';
import { BRAZIER_DAMAGE, BRAZIER_LAVA_ROUNDS } from '../src/engine/data/constants';
import { hexKey } from '../src/engine/hex';
import { getUnit, hasStatus } from '../src/engine/state';
import type { CombatEvent, CombatState } from '../src/engine/types';
import { combatState, hex, makeUnit, withAbilities } from './helpers';

const unit = (s: CombatState, id: string) => {
  const u = getUnit(s, id);
  if (!u) throw new Error(`no unit ${id}`);
  return u;
};

const damageTo = (events: CombatEvent[], id: string) =>
  events.reduce((sum, e) => (e.type === 'DAMAGE' && e.unitId === id ? sum + e.amount + e.absorbed : sum), 0);

describe('Toppleable Braziers', () => {
  it('blocks movement onto its tile', () => {
    const h = makeUnit('h', 'guardian', hex(0, 1));
    const foe = makeUnit('x', 'thrall', hex(0, -2));
    const s = combatState([h, foe], { terrain: [[hex(0, 0), 'brazier']] });
    const opts = heroMoveOptions(s, 'h');
    expect(opts.destinations.has(hexKey(hex(0, 0)))).toBe(false);
  });

  it('tips away from a melee attacker, clears its tile, deals fire damage + Burn, and creates temporary lava', () => {
    // Guardian at (0, 1) hits brazier at (0, 0) -> direction (0, -1): spills onto (0, -1), (0, -2), (0, -3).
    const g = withAbilities(makeUnit('g', 'guardian', hex(0, 1)), 'g_shield_bash');
    const f1 = makeUnit('f1', 'thrall', hex(0, -1), { hp: 30, maxHp: 30 });
    const f2 = makeUnit('f2', 'thrall', hex(0, -3), { hp: 30, maxHp: 30 });
    const side = makeUnit('side', 'thrall', hex(1, 0), { hp: 30, maxHp: 30 });
    const s = combatState([g, f1, f2, side], {
      terrain: [[hex(0, 0), 'brazier']],
    });

    const preview = previewAbility(s, 'g', 0, hex(0, 0));
    expect(preview.valid).toBe(true);
    expect(preview.affected.map(hexKey)).toContain(hexKey(hex(0, -1)));
    expect(preview.affected.map(hexKey)).toContain(hexKey(hex(0, -2)));
    expect(preview.affected.map(hexKey)).toContain(hexKey(hex(0, -3)));
    expect(preview.outcomes['f1']?.damage).toBeGreaterThan(0);

    const r = useAbility({ ...s, sureHits: true }, 'g', 0, hex(0, 0));
    expect(r.ok).toBe(true);
    // Original brazier tile cleared to floor.
    expect(r.state.tiles[hexKey(hex(0, 0))].terrain).toBe('floor');
    // Three forward hexes turned into temporary lava.
    for (const h of [hex(0, -1), hex(0, -2), hex(0, -3)]) {
      const tile = r.state.tiles[hexKey(h)];
      expect(tile.terrain).toBe('lava');
      expect(tile.tempTerrain).toEqual({ revertTo: 'floor', turnsLeft: BRAZIER_LAVA_ROUNDS });
    }
    // Units in the spill path take fire damage + Burn; side unit is untouched.
    expect(damageTo(r.events, 'f1')).toBe(BRAZIER_DAMAGE);
    expect(damageTo(r.events, 'f2')).toBe(BRAZIER_DAMAGE);
    expect(hasStatus(unit(r.state, 'f1'), 'burn')).toBe(true);
    expect(hasStatus(unit(r.state, 'f2'), 'burn')).toBe(true);
    expect(damageTo(r.events, 'side')).toBe(0);
  });

  it('spills toward your own frontline if struck from the wrong angle', () => {
    // Guardian at (0, -1) hits brazier at (0, 0) -> tips south toward (0, 1), (0, 2), (0, 3).
    const g = withAbilities(makeUnit('g', 'guardian', hex(0, -1)), 'g_shield_bash');
    const ally = makeUnit('ally', 'guardian', hex(0, 1), { hp: 30, maxHp: 30 });
    const foe = makeUnit('x', 'thrall', hex(2, 0), { hp: 30, maxHp: 30 });
    const s = combatState([g, foe, ally], { terrain: [[hex(0, 0), 'brazier']] });

    const r = useAbility({ ...s, sureHits: true }, 'g', 0, hex(0, 0));
    expect(r.ok).toBe(true);
    expect(damageTo(r.events, 'ally')).toBe(BRAZIER_DAMAGE);
    expect(hasStatus(unit(r.state, 'ally'), 'burn')).toBe(true);
    expect(r.state.tiles[hexKey(hex(0, 1))].terrain).toBe('lava');
  });

  it('tips away from ranged knockback (Concussive Shot), while pull abilities do not topple it', () => {
    const a = withAbilities(makeUnit('a', 'archer', hex(-3, 0)), 'a_concussive_shot');
    const foe = makeUnit('x', 'thrall', hex(2, 0));
    const s = combatState([a, foe], { terrain: [[hex(0, 0), 'brazier']] });

    const r = useAbility({ ...s, sureHits: true }, 'a', 0, hex(0, 0));
    expect(r.ok).toBe(true);
    expect(r.state.tiles[hexKey(hex(0, 0))].terrain).toBe('floor');
    expect(r.state.tiles[hexKey(hex(1, 0))].terrain).toBe('lava');
    expect(r.state.tiles[hexKey(hex(2, 0))].terrain).toBe('lava');
    expect(damageTo(r.events, 'x')).toBe(BRAZIER_DAMAGE);

    // Pull ability (Chain Hook) should not topple the brazier.
    const g = withAbilities(makeUnit('g', 'guardian', hex(-2, 0)), 'g_chain_hook');
    const sPull = combatState([g, foe], { terrain: [[hex(0, 0), 'brazier']] });
    const rPull = useAbility({ ...sPull, sureHits: true }, 'g', 0, hex(0, 0));
    expect(rPull.ok).toBe(true);
    expect(rPull.state.tiles[hexKey(hex(0, 0))].terrain).toBe('brazier');
  });

  it('topples when a unit is pushed into it', () => {
    // Guardian at (0, 2) shoves enemy at (0, 1) into brazier at (0, 0) -> brazier tips to (0, -1), (0, -2), (0, -3).
    const g = withAbilities(makeUnit('g', 'guardian', hex(0, 2)), 'g_shield_bash');
    const e1 = makeUnit('e1', 'thrall', hex(0, 1), { hp: 30, maxHp: 30 });
    const e2 = makeUnit('e2', 'thrall', hex(0, -1), { hp: 30, maxHp: 30 });
    const s = combatState([g, e1, e2], { terrain: [[hex(0, 0), 'brazier']] });

    const r = useAbility({ ...s, sureHits: true }, 'g', 0, hex(0, 1));
    expect(r.ok).toBe(true);
    expect(r.state.tiles[hexKey(hex(0, 0))].terrain).toBe('floor');
    expect(r.state.tiles[hexKey(hex(0, -1))].terrain).toBe('lava');
    expect(damageTo(r.events, 'e2')).toBe(BRAZIER_DAMAGE);
  });

  it('stops spill at pillars and ignites oil barrels in the spill path', () => {
    const g = withAbilities(makeUnit('g', 'guardian', hex(0, 1)), 'g_shield_bash');
    const foe = makeUnit('x', 'thrall', hex(1, -2));
    const s = combatState([g, foe], {
      terrain: [
        [hex(0, 0), 'brazier'],
        [hex(0, -1), 'barrel'],
        [hex(0, -2), 'pillar'],
      ],
    });

    const r = useAbility({ ...s, sureHits: true }, 'g', 0, hex(0, 0));
    expect(r.ok).toBe(true);
    // Barrel at (0, -1) ignited and cleared to floor, damaging adjacent foe at (1, -2).
    expect(r.state.tiles[hexKey(hex(0, -1))].terrain).toBe('floor');
    expect(r.events.some((e) => e.type === 'EXPLODE')).toBe(true);
    expect(damageTo(r.events, 'x')).toBeGreaterThan(0);
    // Spill stopped before pillar at (0, -2), so (0, -3) stays floor.
    expect(r.state.tiles[hexKey(hex(0, -2))].terrain).toBe('pillar');
    expect(r.state.tiles[hexKey(hex(0, -3))].terrain).toBe('floor');
  });

  it('reverts temporary lava back to floor after BRAZIER_LAVA_ROUNDS rounds', () => {
    const g = withAbilities(makeUnit('g', 'guardian', hex(0, 1)), 'g_shield_bash');
    const foe = makeUnit('x', 'thrall', hex(3, 0), { hp: 50, maxHp: 50 });
    let s = combatState([g, foe], { terrain: [[hex(0, 0), 'brazier']] });

    const r = useAbility({ ...s, sureHits: true }, 'g', 0, hex(0, 0));
    expect(r.ok).toBe(true);
    s = r.state;
    expect(s.tiles[hexKey(hex(0, -1))].terrain).toBe('lava');

    // End round 1 -> enters round 2: temp lava still remains (1 round left).
    s = endHeroTurn(s).state;
    expect(s.turn).toBe(2);
    expect(s.tiles[hexKey(hex(0, -1))].terrain).toBe('lava');

    // End round 2 -> enters round 3: temp lava cools back to floor.
    s = endHeroTurn(s).state;
    expect(s.turn).toBe(3);
    expect(s.tiles[hexKey(hex(0, -1))].terrain).toBe('floor');
    expect(s.tiles[hexKey(hex(0, -1))].tempTerrain).toBeUndefined();
  });
});
