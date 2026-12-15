/** Terrain hazards, new enemy traits, elemental combos, boss wind-ups, objectives, doors and the new encounters. */

import { describe, expect, it } from 'vitest';
import { createCombat, endHeroTurn, heroMoveOptions, moveUnit, previewAbility, useAbility } from '../src/engine/combat';
import { planTurn } from '../src/engine/ai';
import { BARREL_DAMAGE, BLOOD_SHRINE_CHOICES, LAVA_DAMAGE, MAX_ABILITIES, SPIKE_DAMAGE } from '../src/engine/data/constants';
import { ENEMIES, getEnemy } from '../src/engine/data/enemies';
import { bossRelicPicks, bossRelics, claimBloodAbility, generateEncounter, payBloodShrineCost, train } from '../src/engine/encounters';
import { abilityForClass, BLOOD_POOL, getAbility } from '../src/engine/data/abilities';
import { describeAbility, describeAbilityCard } from '../src/engine/describe';
import { getItem } from '../src/engine/data/items';
import { buildRoomSpec, roomRadius, SPAWN_TABLE } from '../src/engine/data/rooms';
import { makeItem } from '../src/engine/stats';
import { canCast, isValidTarget } from '../src/engine/targeting';
import { hexEquals, hexKey, type Hex } from '../src/engine/hex';
import { bossRecovery, createParty, generateDraftOffers, generatePath, recoverParty } from '../src/engine/run';
import { getUnit, hasStatus } from '../src/engine/state';
import type { CombatEvent, CombatState, Telegraph, Terrain } from '../src/engine/types';
import { combatState, hex, makeUnit, withAbilities } from './helpers';

const unit = (s: CombatState, id: string) => {
  const u = getUnit(s, id);
  if (!u) throw new Error(`no unit ${id}`);
  return u;
};
const damageTo = (events: CombatEvent[], id: string) =>
  events.reduce((sum, e) => (e.type === 'DAMAGE' && e.unitId === id ? sum + e.amount + e.absorbed : sum), 0);
const combos = (events: CombatEvent[]) => events.flatMap((e) => (e.type === 'COMBO' ? [e.combo] : []));

describe('terrain', () => {
  it('rubble costs an extra MP to enter', () => {
    const h = makeUnit('h', 'guardian', hex(0, 2), { mp: 2, maxMp: 2 });
    const s = combatState([h, makeUnit('x', 'thrall', hex(0, -4))], { terrain: [[hex(0, 1), 'rubble']] });
    const { destinations, reach } = heroMoveOptions(s, 'h');
    expect(reach.get(hexKey(hex(0, 1)))?.steps).toBe(2);
    expect(destinations.has(hexKey(hex(0, 1)))).toBe(true);
    // (0,0) lies straight past the rubble: 3 MP, out of reach with 2.
    expect(destinations.has(hexKey(hex(0, 0)))).toBe(false);
    const s3 = combatState([{ ...h, mp: 3, maxMp: 3 }, makeUnit('x', 'thrall', hex(0, -4))], { terrain: [[hex(0, 1), 'rubble']] });
    expect(heroMoveOptions(s3, 'h').destinations.has(hexKey(hex(0, 0)))).toBe(true);
  });

  it('spikes hurt whoever steps on them', () => {
    const h = makeUnit('h', 'guardian', hex(0, 2));
    const s = combatState([h, makeUnit('x', 'thrall', hex(0, -4))], { terrain: [[hex(0, 1), 'spikes']] });
    const r = moveUnit(s, 'h', hex(0, 1));
    expect(damageTo(r.events, 'h')).toBe(SPIKE_DAMAGE);
  });

  it('lava deals heavy damage and burns', () => {
    expect(LAVA_DAMAGE).toBe(10);
    const h = makeUnit('h', 'guardian', hex(0, 2), { hp: 40, maxHp: 40 });
    const s = combatState([h, makeUnit('x', 'thrall', hex(0, -4))], { terrain: [[hex(0, 1), 'lava']] });
    const r = moveUnit(s, 'h', hex(0, 1));
    expect(damageTo(r.events, 'h')).toBe(LAVA_DAMAGE);
    expect(hasStatus(unit(r.state, 'h'), 'burn')).toBe(true);
  });

  it('fire makes an oil barrel explode, hurting and burning its neighbours, and the barrel is gone', () => {
    const m = withAbilities(makeUnit('m', 'mage', hex(0, 3)), 'm_fireball');
    const x = makeUnit('x', 'thrall', hex(1, 0), { hp: 30, maxHp: 30 });
    const s = combatState([m, x], { terrain: [[hex(0, 0), 'barrel']] });
    const r = useAbility(s, 'm', 0, hex(0, 0));
    expect(r.ok).toBe(true);
    expect(r.events.some((e) => e.type === 'EXPLODE')).toBe(true);
    expect(r.state.tiles[hexKey(hex(0, 0))].terrain).toBe('floor');
    expect(damageTo(r.events, 'x')).toBe(BARREL_DAMAGE + 8);
    expect(hasStatus(unit(r.state, 'x'), 'burn')).toBe(true);
  });

  it('barrels set each other off', () => {
    const m = withAbilities(makeUnit('m', 'mage', hex(0, 3)), 'm_fireball');
    const s = combatState([m, makeUnit('x', 'thrall', hex(3, -4))], {
      terrain: [
        [hex(0, 0), 'barrel'],
        [hex(0, -1), 'barrel'],
      ],
    });
    const r = useAbility(s, 'm', 0, hex(0, 0));
    expect(r.events.filter((e) => e.type === 'EXPLODE')).toHaveLength(2);
    expect(r.state.tiles[hexKey(hex(0, -1))].terrain).toBe('floor');
  });

  it('barrels block movement', () => {
    const h = makeUnit('h', 'guardian', hex(0, 2));
    const s = combatState([h, makeUnit('x', 'thrall', hex(0, -4))], { terrain: [[hex(0, 1), 'barrel']] });
    expect(heroMoveOptions(s, 'h').destinations.has(hexKey(hex(0, 1)))).toBe(false);
  });

  it('heroes can push and pull barrels unless the ability also burns', () => {
    const g = withAbilities(makeUnit('g', 'guardian', hex(0, 2), { stance: 'vanguard' }), 'g_shield_bash', 'g_chain_hook');
    const foe = makeUnit('x', 'thrall', hex(0, -1), { hp: 30, maxHp: 30 });
    // Push preview shows where the barrel will slide and whether it bumps into the foe.
    const s1 = combatState([g, foe], { terrain: [[hex(0, 1), 'barrel']] });
    const pushPrev = previewAbility(s1, 'g', 0, hex(0, 1));
    expect(pushPrev.valid).toBe(true);
    expect(pushPrev.barrelPushes).toEqual([{ from: hex(0, 1), path: [hex(0, 0)], bumped: true }]);
    expect(pushPrev.outcomes['x']?.damage).toBeGreaterThan(0);

    // Push barrel from (0,1) into foe at (0,-1) -> stops at (0,0) and bumps foe!
    const pushed = useAbility(s1, 'g', 0, hex(0, 1));
    expect(pushed.ok).toBe(true);
    expect(pushed.state.tiles[hexKey(hex(0, 1))].terrain).toBe('floor');
    expect(pushed.state.tiles[hexKey(hex(0, 0))].terrain).toBe('barrel');
    expect(damageTo(pushed.events, 'x')).toBeGreaterThan(0);

    // Pull preview shows the barrel sliding toward the guardian.
    const pullPrev = previewAbility(pushed.state, 'g', 1, hex(0, 0));
    expect(pullPrev.valid).toBe(true);
    expect(pullPrev.barrelPushes).toEqual([{ from: hex(0, 0), path: [hex(0, 1)] }]);

    // Pull barrel from (0,0) toward guardian at (0,2) -> moves to (0,1).
    const pulled = useAbility(pushed.state, 'g', 1, hex(0, 0));
    expect(pulled.ok).toBe(true);
    expect(pulled.state.tiles[hexKey(hex(0, 0))].terrain).toBe('floor');
    expect(pulled.state.tiles[hexKey(hex(0, 1))].terrain).toBe('barrel');

    // Pushing a barrel into lava makes it explode.
    const sLava = combatState([g, makeUnit('x', 'thrall', hex(1, -1), { hp: 30, maxHp: 30 })], {
      terrain: [
        [hex(0, 1), 'barrel'],
        [hex(0, 0), 'lava'],
      ],
    });
    const intoLava = useAbility(sLava, 'g', 0, hex(0, 1));
    expect(intoLava.events.some((e) => e.type === 'EXPLODE')).toBe(true);
    expect(intoLava.state.tiles[hexKey(hex(0, 1))].terrain).toBe('floor');
  });
});

describe('enemy traits', () => {
  it('the vampire heals for the damage it deals', () => {
    const h = makeUnit('h', 'guardian', hex(0, 1), { hp: 40, maxHp: 40 });
    const v = makeUnit('v', 'vampire', hex(0, 0), { hp: 5 });
    const s = combatState([h, v]);
    const r = endHeroTurn(s);
    const dealt = damageTo(r.events, 'h');
    expect(dealt).toBeGreaterThan(0);
    expect(unit(r.state, 'v').hp).toBe(Math.min(unit(r.state, 'v').maxHp, 5 + dealt));
  });

  it('a volatile unit bursts when burned, hurting its own allies', () => {
    const m = withAbilities(makeUnit('m', 'mage', hex(0, 3)), 'm_fireball');
    const b = makeUnit('b', 'bloater', hex(0, 0));
    const g = makeUnit('g', 'ghoul', hex(1, 0), { hp: 40, maxHp: 40 });
    // Assume the hit (previews never roll) to see the detonation deterministically.
    const p = previewAbility(combatState([m, b, g]), 'm', 0, hex(0, 0));
    expect(p.outcomes.b?.killed).toBe(true);
    expect(p.outcomes.g?.damage).toBeGreaterThan(0);
  });

  it('mindless zombies walk straight through hazards toward a hero', () => {
    const h = makeUnit('h', 'guardian', hex(0, 3));
    const z = makeUnit('z', 'zombie', hex(0, 0));
    const lava = [hex(-1, 2), hex(0, 2), hex(1, 2), hex(0, 1), hex(-1, 1), hex(1, 1)].map((x): [Hex, Terrain] => [x, 'lava']);
    const s = combatState([h, z], { terrain: [...lava] });
    const plan = planTurn(s, 'z');
    expect(plan.path.some((p) => lava.some(([l]) => hexEquals(l, p)))).toBe(true);
    // A ghoul in the same spot refuses to enter the lava.
    const s2 = combatState([h, makeUnit('z', 'ghoul', hex(0, 0))], { terrain: [...lava] });
    expect(planTurn(s2, 'z').path.some((p) => lava.some(([l]) => hexEquals(l, p)))).toBe(false);
  });

  it('a mindless zombie blunders into a pit', () => {
    const h = makeUnit('h', 'guardian', hex(0, 2));
    const z = makeUnit('z', 'zombie', hex(0, -1));
    const s = combatState([h, z], { terrain: [[hex(0, 0), 'pit'], [hex(1, 0), 'pit'], [hex(-1, 0), 'pit'], [hex(1, -1), 'pit'], [hex(-1, 1), 'pit']] });
    const r = endHeroTurn(s);
    expect(unit(r.state, 'z').alive).toBe(false);
  });

  it('shieldbearers carry a guardian-style block', () => {
    expect(ENEMIES.shieldbearer.block).toEqual({ front: 50, frontLeft: 40, frontRight: 15 });
    const party = createParty(['guardian'], { rng: 1 });
    for (let seed = 1; seed < 200; seed++) {
      const c = createCombat(party, 6, seed, { theme: 'elite' });
      const sb = c.units.find((u) => u.defId === 'shieldbearer');
      if (!sb) continue;
      expect(sb.block).toEqual({ front: 50, frontLeft: 40, frontRight: 15 });
      return;
    }
    throw new Error('no shieldbearer spawned');
  });

  it('elite rooms are banned on room 2 and spawn a dedicated elite from room 3 onward', () => {
    for (let seed = 1; seed < 150; seed++) {
      const doors = generatePath(2, { rng: seed }, false);
      expect(doors.some((d) => d.theme === 'elite')).toBe(false);
    }
    const party = createParty(['guardian', 'mage'], { rng: 1 });
    const c = createCombat(party, 4, 42, { theme: 'elite' });
    expect(c.units.some((u) => u.team === 'enemy' && u.elite)).toBe(true);
  });

  it('the acolyte heals a wounded ally instead of attacking', () => {
    const h = makeUnit('h', 'guardian', hex(0, 3));
    const a = makeUnit('a', 'acolyte', hex(0, -2));
    const g = makeUnit('g', 'ghoul', hex(0, -1), { hp: 3 });
    const plan = planTurn(combatState([h, a, g]), 'a');
    expect(plan.kind).toBe('attack');
    expect(plan.abilityId).toBe('e_dark_mend');
  });

  it('magic-resistant units (golem, null_wight, spellbane) take only a sliver of magical damage', () => {
    const mage = withAbilities(makeUnit('m', 'mage', hex(0, 1)), 'm_frost_nova');
    const guard = withAbilities(makeUnit('g', 'guardian', hex(0, 1)), 'g_shield_bash');
    for (const enemyId of ['golem', 'null_wight', 'spellbane']) {
      const e = makeUnit('e', enemyId, hex(0, 0), { hp: 30, maxHp: 30 });
      // Magical Frost Nova (AoE area attack)
      const pMage = previewAbility(combatState([mage, e]), 'm', 0, hex(0, 1));
      expect(pMage.outcomes.e?.damage).toBe(1);
      expect(pMage.outcomes.e?.immune).toBe(true);
      // Physical shield bash
      const pGuard = previewAbility(combatState([guard, e]), 'g', 0, hex(0, 0));
      expect(pGuard.outcomes.e?.damage).toBeGreaterThan(0);
      expect(pGuard.outcomes.e?.immune).toBeFalsy();
    }
  });

  it('physical-resistant units (banshee, wisp, shade) take only a sliver of physical damage', () => {
    const guard = withAbilities(makeUnit('g', 'guardian', hex(0, 1)), 'g_shield_bash');
    const mage = withAbilities(makeUnit('m', 'mage', hex(0, 1)), 'm_frost_nova');
    for (const enemyId of ['banshee', 'wisp', 'shade']) {
      const e = makeUnit('e', enemyId, hex(0, 0), { hp: 30, maxHp: 30 });
      // Physical shield bash
      const pGuard = previewAbility(combatState([guard, e]), 'g', 0, hex(0, 0));
      expect(pGuard.outcomes.e?.damage).toBe(1);
      expect(pGuard.outcomes.e?.immune).toBe(true);
      // Magical Frost Nova (AoE area attack)
      const pMage = previewAbility(combatState([mage, e]), 'm', 0, hex(0, 1));
      expect(pMage.outcomes.e?.damage).toBeGreaterThan(0);
      expect(pMage.outcomes.e?.immune).toBeFalsy();
    }
  });

  it('immune enemies do not appear in the first 4 rooms', () => {
    for (const entry of SPAWN_TABLE) {
      if (getEnemy(entry.enemyId).immune?.length) {
        expect(entry.minRoom).toBeGreaterThanOrEqual(5);
      }
    }
    const themes = ['standard', 'horde', 'hazard', 'elite', 'ritual'] as const;
    for (let room = 1; room <= 4; room++) {
      for (const theme of themes) {
        for (let seed = 1; seed <= 10; seed++) {
          const spec = buildRoomSpec(room, { rng: seed }, theme);
          for (const enemyId of spec.enemies) {
            expect(getEnemy(enemyId).immune ?? []).toEqual([]);
          }
        }
      }
    }
  });
});

describe('combos', () => {
  it('shatter: hitting a frozen unit deals more damage and thaws it', () => {
    const g = withAbilities(makeUnit('g', 'guardian', hex(0, 1)), 'g_shield_bash');
    const base = makeUnit('x', 'thrall', hex(0, 0), { hp: 40, maxHp: 40 });
    const plain = previewAbility(combatState([g, base]), 'g', 0, hex(0, 0)).outcomes.x.damage;
    const frozen = { ...base, statuses: [{ id: 'freeze' as const, duration: 1, potency: 0 }] };
    const r = useAbility(combatState([g, frozen]), 'g', 0, hex(0, 0));
    expect(damageTo(r.events, 'x')).toBe(Math.round(plain * 1.5));
    expect(combos(r.events)).toContain('shatter');
    expect(hasStatus(unit(r.state, 'x'), 'freeze')).toBe(false);
  });

  it('extinguish: freezing a burning unit puts out the fire', () => {
    const m = withAbilities(makeUnit('m', 'mage', hex(0, 1), { mana: 2 }), 'm_frost_nova');
    const x = makeUnit('x', 'thrall', hex(0, 0), { hp: 40, maxHp: 40, statuses: [{ id: 'burn', duration: 2, potency: 3 }] });
    const p = previewAbility(combatState([m, x]), 'm', 0, hex(0, 1));
    expect(p.outcomes.x.statuses).toContain('freeze');
    const r = useAbility(combatState([m, x]), 'm', 0, hex(0, 1));
    if (r.events.some((e) => e.type === 'AVOID')) return; // a rolled miss: nothing to check
    expect(hasStatus(unit(r.state, 'x'), 'burn')).toBe(false);
    expect(combos(r.events)).toContain('extinguish');
  });

  it('rupture: slamming a bleeding unit into a wall tears its wounds', () => {
    const g = withAbilities(makeUnit('g', 'guardian', hex(0, 1)), 'g_shield_bash');
    const x = makeUnit('x', 'thrall', hex(0, 0), { hp: 40, maxHp: 40, statuses: [{ id: 'bleed', duration: 2, potency: 3 }] });
    const r = useAbility(combatState([g, x], { terrain: [[hex(0, -1), 'pillar']] }), 'g', 0, hex(0, 0));
    expect(combos(r.events)).toContain('rupture');
  });
});

describe('boss wind-ups', () => {
  it('the colossus marks hexes, then lands the blow at the start of its next turn', () => {
    const h = makeUnit('h', 'guardian', hex(0, 3), { hp: 60, maxHp: 60 });
    const c = withAbilities(makeUnit('c', 'colossus', hex(0, -1), { mp: 0, maxMp: 0 }), 'e_seismic_slam');
    const s1 = endHeroTurn(combatState([h, c]));
    expect(s1.state.telegraphs).toHaveLength(1);
    expect(damageTo(s1.events, 'h')).toBe(0);
    const marked = s1.state.telegraphs![0].hexes;
    expect(marked.some((x) => hexEquals(x, hex(0, 3)))).toBe(true);
    const s2 = endHeroTurn(s1.state);
    expect(s2.events.some((e) => e.type === 'TELEGRAPH_END' && e.reason === 'resolved')).toBe(true);
    expect(damageTo(s2.events, 'h')).toBeGreaterThan(0);
  });

  it('knocking the caster off its hex with a heavy push interrupts the wind-up', () => {
    const g = withAbilities(makeUnit('g', 'guardian', hex(0, 1)), 'g_battering_ram');
    const c = makeUnit('c', 'colossus', hex(0, 0), { hp: 70, maxHp: 70 });
    const tg: Telegraph = { id: 'w1', unitId: 'c', abilityId: 'e_seismic_slam', target: hex(0, 3), hexes: [hex(0, 3)], from: hex(0, 0), breakHp: 99 };
    const s = { ...combatState([g, c]), telegraphs: [tg] };
    const r = useAbility(s, 'g', 0, hex(0, 0));
    if (r.events.some((e) => e.type === 'AVOID')) return;
    expect(r.state.telegraphs).toHaveLength(0);
    expect(r.events.some((e) => e.type === 'TELEGRAPH_END' && e.reason === 'interrupted')).toBe(true);
  });

  it('enough damage breaks the wind-up of a stable boss', () => {
    const g = withAbilities(makeUnit('g', 'guardian', hex(0, 1)), 'g_shield_bash');
    const l = makeUnit('l', 'lich', hex(0, 0), { hp: 110, maxHp: 110 });
    const tg: Telegraph = { id: 'w1', unitId: 'l', abilityId: 'e_death_knell', target: hex(0, 3), hexes: [hex(0, 3)], from: hex(0, 0), breakHp: 2 };
    const r = useAbility({ ...combatState([g, l]), telegraphs: [tg] }, 'g', 0, hex(0, 0));
    if (r.events.some((e) => e.type === 'AVOID')) return;
    expect(r.state.telegraphs).toHaveLength(0);
  });
});

describe('objectives', () => {
  it('ritual rooms have a phylactery; breaking it crumbles its thralls and completes the objective in time', () => {
    const party = createParty(['guardian', 'mage'], { rng: 3 });
    const c = createCombat(party, 4, 77, { theme: 'ritual' });
    const jar = c.units.find((u) => u.defId === 'phylactery');
    expect(jar).toBeDefined();
    expect(c.objective?.status).toBe('active');

    const g = withAbilities(makeUnit('g', 'guardian', hex(0, 1)), 'g_shield_bash');
    const p = makeUnit('p', 'phylactery', hex(0, 0), { hp: 1 });
    const t = makeUnit('t', 'thrall', hex(3, -3), { summonerId: 'p' });
    const other = makeUnit('o', 'ghoul', hex(-3, 0));
    const s: CombatState = { ...combatState([g, p, t, other]), objective: { kind: 'phylactery', unitId: 'p', deadline: 4, status: 'active' } };
    const r = useAbility(s, 'g', 0, hex(0, 0));
    if (r.events.some((e) => e.type === 'AVOID')) return;
    expect(unit(r.state, 'p').alive).toBe(false);
    expect(unit(r.state, 't').alive).toBe(false);
    expect(unit(r.state, 'o').alive).toBe(true);
    expect(r.state.objective?.status).toBe('done');
    expect(r.state.bonusTreasure).toBe(true);
  });
});

describe('doors', () => {
  it('scouted combat doors list exactly the enemies the room spawns', () => {
    const party = createParty(['guardian', 'archer', 'mage'], { rng: 9 });
    for (let seed = 1; seed < 20; seed++) {
      for (const door of generatePath(4, { rng: seed }, true)) {
        if (door.kind === 'encounter') {
          expect(door.ambush).toBe(false);
          continue;
        }
        if (door.kind !== 'combat') continue; // campfires and merchants have no roster
        const c = createCombat(party, 4, door.seed, { theme: door.theme });
        const spawned = c.units
          .filter((u) => u.team === 'enemy' && u.defId !== 'loot_carrier')
          .map((u) => u.defId)
          .sort();
        expect([...(door.enemies ?? [])].sort()).toEqual(spawned);
        expect(door.tags.length).toBeGreaterThan(0);
      }
    }
  });
});

describe('new encounters', () => {
  const party = () => createParty(['guardian', 'mage'], { rng: 5 });

  it('blood shrine offers 3 distinct blood abilities from a 9+ pool and charges HP + permanent max HP', () => {
    expect(BLOOD_POOL.length).toBeGreaterThanOrEqual(9);
    for (const id of BLOOD_POOL) {
      const def = getAbility(id);
      expect(def.owner).toBe('blood');
      expect(def.hpCost ?? 0).toBeGreaterThan(0);
      expect(describeAbility(id).effects.length).toBeGreaterThan(0);
      expect(describeAbilityCard(id).effects.length).toBeGreaterThan(0);
      expect(abilityForClass(def, 'mage').scaling).toBe('intellect');
      expect(abilityForClass(def, 'guardian').scaling).toBe('strength');
    }

    const p = party();
    let shrine: ReturnType<typeof generateEncounter> | null = null;
    for (let seed = 1; seed < 400; seed++) {
      const e = generateEncounter(p, { rng: seed });
      if (e.kind === 'bloodShrine') {
        shrine = e;
        break;
      }
    }
    expect(shrine?.kind).toBe('bloodShrine');
    if (shrine?.kind !== 'bloodShrine') return;
    expect(shrine.abilities).toHaveLength(BLOOD_SHRINE_CHOICES);
    expect(new Set(shrine.abilities).size).toBe(BLOOD_SHRINE_CHOICES);

    const [g] = p;
    const lowHp = payBloodShrineCost({ ...g, hp: 3 }, 0.25, 3);
    expect(lowHp.hp).toBe(1);
    expect(lowHp.maxHp).toBe(g.maxHp - 3);

    const learned = claimBloodAbility(g, 'b_blood_lance', shrine.hpPct, shrine.maxHpLoss);
    expect(learned).not.toBeNull();
    expect(learned!.abilities.some((a) => a.id === 'b_blood_lance')).toBe(true);
    expect(learned!.maxHp).toBe(g.maxHp - shrine.maxHpLoss);
    expect(learned!.hp).toBeLessThan(g.hp);

    // Full active kit requires replacing a non-primary active slot
    const fullHero = {
      ...g,
      abilities: [
        ...g.abilities,
        { id: 'g_charge', level: 1, cooldown: 0 },
        { id: 'g_ground_slam', level: 1, cooldown: 0 },
        { id: 'g_chain_hook', level: 1, cooldown: 0 },
      ],
    };
    expect(fullHero.abilities).toHaveLength(MAX_ABILITIES);
    expect(claimBloodAbility(fullHero, 'b_blood_lance', shrine.hpPct, shrine.maxHpLoss)).toBeNull();
    expect(claimBloodAbility(fullHero, 'b_blood_lance', shrine.hpPct, shrine.maxHpLoss, 0)).toBeNull();
    const replaced = claimBloodAbility(fullHero, 'b_blood_lance', shrine.hpPct, shrine.maxHpLoss, 2);
    expect(replaced?.abilities[2].id).toBe('b_blood_lance');
  });

  it('blood abilities spend HP on cast, require strictly more HP than hpCost, and heal via lifesteal', () => {
    const casterLow = withAbilities(makeUnit('m', 'mage', hex(0, 2), { hp: 4, maxHp: 28 }), 'b_blood_lance');
    expect(canCast(casterLow, 0)).toEqual({ ok: false, reason: 'Not enough HP' });

    const caster = withAbilities(makeUnit('m', 'mage', hex(0, 2), { hp: 20, maxHp: 28 }), 'b_blood_lance');
    const foe = makeUnit('f', 'thrall', hex(0, 0), { hp: 40, maxHp: 40 });
    expect(canCast(caster, 0).ok).toBe(true);
    const res = useAbility({ ...combatState([caster, foe]), sureHits: true }, 'm', 0, hex(0, 0));
    expect(res.ok).toBe(true);
    // Blood Lance costs 4 HP (20 -> 16), deals 8 dmg with 75% lifesteal (+6 HP -> 22 HP)
    expect(unit(res.state, 'm').hp).toBe(20 - 4 + Math.round(8 * 0.75));
    expect(unit(res.state, 'f').hp).toBe(40 - 8);
  });

  it('training swaps a starter for a rare, and skipping the rest really skips it', () => {
    const [, m] = party();
    const trained = train(m, { kind: 'swap', index: 0 }, 'm_meteor', 'noHeal', 0.15);
    expect(trained?.abilities[0].id).toBe('m_meteor');
    const hurt = { ...trained!, hp: 5 };
    expect(recoverParty([hurt])[0].hp).toBe(5);
    expect(recoverParty(recoverParty([hurt]))[0].hp).toBeGreaterThan(5);
  });

  it('training grounds offer each hero a rare technique and start unclaimed', () => {
    for (let seed = 1; seed < 400; seed++) {
      const e = generateEncounter(party(), { rng: seed });
      if (e.kind !== 'training') continue;
      expect(Object.keys(e.rares)).toHaveLength(2);
      expect(e.claimed).toEqual([]);
      return;
    }
    throw new Error('no training grounds rolled');
  });
});

describe('item passives', () => {
  it('start shield lasts through the first round, mana on kill refunds mana', () => {
    const party = createParty(['guardian', 'mage'], { rng: 2 });
    const g = { ...party[0], items: [...party[0].items, makeItem('aegis_of_dawn', 'x1')] };
    const c = createCombat([g, party[1]], 2, 3);
    expect(unit(c, g.id).shield).toBe(7);

    // Entangle costs 1 mana: spend the only point, get it back from the kill.
    const m = makeUnit('m', 'mage', hex(0, 1), { mana: 1, passives: [{ kind: 'manaOnKill', amount: 1 }] });
    const x = makeUnit('x', 'thrall', hex(0, 0), { hp: 1 });
    const r = useAbility(combatState([withAbilities(m, 'm_entangle'), x]), 'm', 0, hex(0, 0));
    expect(r.ok).toBe(true);
    if (r.events.some((e) => e.type === 'AVOID')) return;
    expect(unit(r.state, 'x').alive).toBe(false);
    expect(unit(r.state, 'm').mana).toBe(1);
  });

  it('melee push knocks a struck foe back; thorns hurt melee attackers; lifesteal heals', () => {
    const g = withAbilities(makeUnit('g', 'rogue', hex(0, 1), { hp: 10, passives: [{ kind: 'meleePush', amount: 1 }, { kind: 'lifesteal', pct: 1 }] }), 'r_backstab');
    const x = makeUnit('x', 'thrall', hex(0, 0), { hp: 40, maxHp: 40, passives: [{ kind: 'thorns', amount: 3 }] });
    const p = previewAbility(combatState([g, x]), 'g', 0, hex(0, 0));
    expect(p.outcomes.x.pushedTo).toEqual(hex(0, -1));
    expect(p.outcomes.g.damage).toBe(3);
    expect(p.outcomes.g.heal).toBeGreaterThan(0);
  });

  it('spell burn sets spell targets alight', () => {
    const m = withAbilities(makeUnit('m', 'mage', hex(0, 2), { passives: [{ kind: 'spellBurn', potency: 2 }] }), 'm_entangle');
    const x = makeUnit('x', 'thrall', hex(0, 0), { hp: 40, maxHp: 40 });
    const p = previewAbility(combatState([m, x]), 'm', 0, hex(0, 0));
    expect(p.outcomes.x.statuses).toContain('burn');
  });
});

describe('map edges', () => {
  it('pushing a unit over a chasm edge kills it; a wall edge is a bump', () => {
    const g = withAbilities(makeUnit('g', 'guardian', hex(0, -3)), 'g_shield_bash');
    const x = makeUnit('x', 'thrall', hex(0, -4), { hp: 40, maxHp: 40 });
    const base = combatState([g, x]);
    const chasm = { ...base, edges: { [hexKey(hex(0, -5))]: 'chasm' as const } };
    const fall = previewAbility(chasm, 'g', 0, hex(0, -4));
    expect(fall.outcomes.x.killed).toBe(true);
    const wall = previewAbility(base, 'g', 0, hex(0, -4));
    expect(wall.outcomes.x.killed).toBe(false);
    expect(wall.outcomes.x.bumped).toBe(true);
  });

  it('big units bounce off a chasm edge', () => {
    const g = withAbilities(makeUnit('g', 'guardian', hex(0, -3)), 'g_shield_bash');
    const c = makeUnit('c', 'colossus', hex(0, -4));
    const s = { ...combatState([g, c]), edges: { [hexKey(hex(0, -5))]: 'chasm' as const } };
    expect(previewAbility(s, 'g', 0, hex(0, -4)).outcomes.c.killed).toBe(false);
  });

  it('every board has a full ring of edges, and room 1 is walled in', () => {
    const party = createParty(['guardian'], { rng: 1 });
    const c1 = createCombat(party, 1, 5);
    expect(Object.values(c1.edges ?? {}).every((e) => e === 'wall')).toBe(true);
    expect(Object.keys(c1.edges ?? {})).toHaveLength(6 * (c1.radius + 1));
  });
});

describe('map size', () => {
  it('grows with the fight but not strictly room by room', () => {
    const party = createParty(['guardian', 'mage', 'rogue'], { rng: 1 });
    const avg = (room: number) => {
      let sum = 0;
      for (let seed = 1; seed <= 40; seed++) sum += createCombat(party, room, seed * 31).radius;
      return sum / 40;
    };
    expect(avg(1)).toBe(4);
    expect(avg(9)).toBeGreaterThan(avg(2));
    expect(roomRadius(['zombie', 'zombie'], null)).toBe(4);
    expect(roomRadius(['brute', 'brute', 'shieldbearer', 'vampire', 'brute'], null)).toBe(6);
  });

  it('heroes deploy on the bottom rows of a bigger board', () => {
    const party = createParty(['guardian', 'mage', 'rogue'], { rng: 1 });
    for (let seed = 1; seed < 100; seed++) {
      const c = createCombat(party, 9, seed);
      if (c.radius < 6) continue;
      for (const u of c.units.filter((x) => x.team === 'hero')) expect(u.pos.r).toBeGreaterThanOrEqual(c.radius - 1);
      return;
    }
    throw new Error('no radius-6 room');
  });
});

describe('boss rewards', () => {
  it('the boss draft offers rare techniques and the hoard holds boss relics', () => {
    const party = createParty(['guardian', 'mage'], { rng: 4 });
    const offers = generateDraftOffers(party, { rng: 8 }, { rare: true });
    for (const o of offers) {
      expect(['rare', 'legendary']).toContain(getAbility(o.options[0]).rarity);
      expect(o.options.every((id) => ['rare', 'legendary'].includes(getAbility(id).rarity))).toBe(true);
    }
    const hoard = bossRelics({ rng: 3 });
    expect(hoard.kind === 'treasure' && hoard.items.every((it) => getItem(it.defId).boss)).toBe(true);
    // Act II (room 20) boss offers 2 of 4 boss relics (3 of 5 with doubleRewards).
    expect(bossRelicPicks(10)).toBe(1);
    expect(bossRelicPicks(20)).toBe(2);
    expect(bossRelicPicks(20, true)).toBe(3);
    const act2Hoard = bossRelics({ rng: 3 }, ['guardian', 'mage'], bossRelicPicks(20));
    expect(act2Hoard.kind === 'treasure' && act2Hoard.picks).toBe(2);
    expect(act2Hoard.kind === 'treasure' && act2Hoard.items).toHaveLength(4);
    // Survivors are fully healed; the fallen auto-revive at 50% HP without spending their Ember and still get the boss draft.
    const healed = bossRecovery([{ ...party[0], hp: 1 }, { ...party[1], hp: 0, alive: false }]);
    expect(healed[0].hp).toBe(healed[0].maxHp);
    expect(healed[0].fellLastRoom).toBe(false);
    expect(healed[1].alive).toBe(true);
    expect(healed[1].hp).toBe(Math.ceil(party[1].maxHp * 0.5));
    expect(healed[1].fellLastRoom).toBe(false);
  });
});

describe('enemy overhaul traits', () => {
  it('thralls are weak to holy and skeletons are immune to bleed', () => {
    const c = withAbilities(makeUnit('c', 'cleric', hex(0, 1)), 'c_smite');
    const thrall = makeUnit('t', 'thrall', hex(0, 0), { hp: 30, maxHp: 30 });
    const p = previewAbility(combatState([c, thrall]), 'c', 0, hex(0, 0), 0);
    expect(p.outcomes.t.damage).toBe(8); // 5 * 1.5 rounded = 8

    const r = withAbilities(makeUnit('r', 'rogue', hex(0, 1)), 'r_serrated_blade');
    const arch = makeUnit('sa', 'skeleton_archer', hex(0, 0), { hp: 30, maxHp: 30, facing: 4 });
    const res = useAbility(combatState([r, arch]), 'r', 0, hex(0, 0));
    expect(res.ok).toBe(true);
    expect(hasStatus(unit(res.state, 'sa'), 'bleed')).toBe(false);
  });

  it('skeleton archer gains +1 range with Steady Aim when no foe is within 3 hexes', () => {
    const sa = makeUnit('sa', 'skeleton_archer', hex(0, -2));
    const farHero = makeUnit('h', 'guardian', hex(0, 3));
    const sFar = combatState([sa, farHero], { controlled: 'sa' });
    expect(isValidTarget(sFar, sa, getAbility('e_bone_arrow'), hex(0, 3))).toBe(true);

    const nearHero = makeUnit('h', 'guardian', hex(0, 0));
    const sNear = combatState([sa, nearHero], { controlled: 'sa' });
    expect(isValidTarget(sNear, sa, getAbility('e_bone_arrow'), hex(0, 3))).toBe(false);

    // Adjacent hero drops Bone Arrow accuracy from 80% to 50%
    const adjHero = makeUnit('h1', 'guardian', hex(0, -1));
    const targetHero = makeUnit('h2', 'guardian', hex(0, 1));
    const sAdj = combatState([sa, adjHero, targetHero], { controlled: 'sa' });
    expect(previewAbility(sAdj, 'sa', 0, hex(0, 1)).outcomes.h2.hitChance).toBeCloseTo(0.5);
  });

  it('shade loses physical resistance after a magical hit until the caster next turn', () => {
    const m = withAbilities(makeUnit('m', 'mage', hex(0, 2)), 'm_fireball');
    const g = withAbilities(makeUnit('g', 'guardian', hex(0, 1)), 'g_shield_bash');
    const shade = makeUnit('sh', 'shade', hex(0, 0), { hp: 30, maxHp: 30 });
    const s0 = combatState([m, g, shade], { controlled: 'm' });

    // Before magic hit, guardian's slash is resisted (90%)
    expect(previewAbility(s0, 'g', 0, hex(0, 0)).outcomes.sh.immune).toBe(true);

    const cast = useAbility(s0, 'm', 0, hex(0, 0));
    expect(cast.ok).toBe(true);
    expect(unit(cast.state, 'sh').immuneSuppressedBy).toBe('m');
    expect(previewAbility(cast.state, 'g', 0, hex(0, 0)).outcomes.sh.immune).toBeFalsy();
  });

  it('vampire resists frost, is immune to freeze, weak to fire, and gains Bloodshield on overheal', () => {
    const m = withAbilities(makeUnit('m', 'mage', hex(0, 2)), 'm_fireball');
    const mFrost = withAbilities(makeUnit('mf', 'mage', hex(0, 1)), 'm_frost_nova');
    const vamp = makeUnit('v', 'vampire', hex(0, 0), { hp: 20, maxHp: 20, facing: 4 });
    // Fireball (8 base) -> +50% fire weakness = 12
    expect(previewAbility(combatState([m, vamp], { controlled: 'm' }), 'm', 0, hex(0, 0)).outcomes.v.damage).toBe(12);
    // Frost Nova (5 base) -> -50% frost resist = 3, and immune to freeze
    const frost = useAbility(combatState([mFrost, vamp], { controlled: 'mf' }), 'mf', 0, hex(0, 1));
    expect(frost.ok).toBe(true);
    expect(damageTo(frost.events, 'v')).toBe(3);
    expect(hasStatus(unit(frost.state, 'v'), 'freeze')).toBe(false);

    // Bloodshield: vampire at full HP biting a hero turns overheal into Shield
    const hero = makeUnit('h', 'guardian', hex(0, 1), { hp: 30, maxHp: 30, shield: 0, stats: { strength: 0, dexterity: 0, intellect: 0, armor: 0, dodge: 0 } });
    const vFull = makeUnit('v', 'vampire', hex(0, 0), { hp: 20, maxHp: 20, shield: 0 });
    const bite = endHeroTurn(combatState([hero, vFull], { controlled: 'h' }));
    expect(unit(bite.state, 'v').shield).toBeGreaterThan(0);
  });

  it('frail enemies take +50% melee and bleed damage while resisting 50% magic (hex_caster)', () => {
    const g = withAbilities(makeUnit('g', 'guardian', hex(0, 1)), 'g_shield_bash');
    const m = withAbilities(makeUnit('m', 'mage', hex(0, 2)), 'm_fireball');
    const hc = makeUnit('hc', 'hex_caster', hex(0, 0), { hp: 30, maxHp: 30, facing: 4 });
    const s0 = combatState([g, m, hc], { controlled: 'g' });
    // g_shield_bash (7 base) * 1.5 (frail melee) = 11
    expect(previewAbility(s0, 'g', 0, hex(0, 0)).outcomes.hc.damage).toBe(11);
    // m_fireball (8 base) * 0.5 (50% magic resist) = 4
    expect(previewAbility(s0, 'm', 0, hex(0, 0)).outcomes.hc.damage).toBe(4);
  });

  it('void wisp is weak to magical damage and teleports with Phase Flicker when surviving an attack', () => {
    const m = withAbilities(makeUnit('m', 'mage', hex(0, 2)), 'm_fireball');
    const wisp = makeUnit('w', 'wisp', hex(0, 0), { hp: 20, maxHp: 20 });
    const s0 = combatState([m, wisp], { controlled: 'm' });
    // 8 * 1.5 = 12
    expect(previewAbility(s0, 'm', 0, hex(0, 0)).outcomes.w.damage).toBe(12);
    const hit = useAbility(s0, 'm', 0, hex(0, 0));
    expect(hit.events.some((e) => e.type === 'TELEPORT' && e.unitId === 'w')).toBe(true);
    expect(hexEquals(unit(hit.state, 'w').pos, hex(0, 0))).toBe(false);
  });

  it('cyclops is rooted for 1 turn when struck by a critical hit', () => {
    const a = withAbilities(makeUnit('a', 'archer', hex(0, 3), { critChance: 100 }), 'a_piercing_arrow');
    const cyc = makeUnit('cy', 'cyclops', hex(0, 0), { hp: 40, maxHp: 40 });
    const shot = useAbility(combatState([a, cyc], { controlled: 'a' }), 'a', 0, hex(0, 0));
    expect(shot.ok).toBe(true);
    expect(hasStatus(unit(shot.state, 'cy'), 'root')).toBe(true);
  });
});
