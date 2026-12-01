import { describe, expect, it } from 'vitest';
import { previewAbility, useAbility } from '../src/engine/combat';
import { SPEED_BONUS_STEP, UPROOT_DAMAGE } from '../src/engine/data/constants';
import { getEnemy } from '../src/engine/data/enemies';
import { combatGoldEarned, speedBonusGold, speedBonusPct, speedPar } from '../src/engine/run';
import { combatState, hex, makeUnit, withAbilities } from './helpers';

const rooted = { statuses: [{ id: 'root' as const, duration: 2, potency: 0 }] };

describe('Uproot: forcibly moving a Rooted unit hurts it', () => {
  const bash = (target: ReturnType<typeof makeUnit>) => {
    const g = withAbilities(makeUnit('g', 'guardian', hex(0, 2)), 'g_shield_bash');
    return { g, state: combatState([g, target]) };
  };

  it(`deals ${UPROOT_DAMAGE} extra damage when Shield Bash pushes a Rooted foe`, () => {
    const free = makeUnit('e', 'thrall', hex(0, 1), { hp: 60, maxHp: 60 });
    const stuck = makeUnit('e', 'thrall', hex(0, 1), { hp: 60, maxHp: 60, ...rooted });
    const a = useAbility(bash(free).state, 'g', 0, hex(0, 1));
    const b = useAbility(bash(stuck).state, 'g', 0, hex(0, 1));
    const hpA = a.state.units.find((u) => u.id === 'e')!.hp;
    const hpB = b.state.units.find((u) => u.id === 'e')!.hp;
    expect(hpA - hpB).toBe(UPROOT_DAMAGE);
    expect(b.events.some((e) => e.type === 'COMBO' && e.combo === 'uproot')).toBe(true);
    expect(b.state.units.find((u) => u.id === 'e')!.pos).toEqual(hex(0, 0));
    // The preview shows it too.
    const prev = previewAbility(bash(stuck).state, 'g', 0, hex(0, 1));
    const prevFree = previewAbility(bash(free).state, 'g', 0, hex(0, 1));
    expect(prev.outcomes.e.damage - prevFree.outcomes.e.damage).toBe(UPROOT_DAMAGE);
  });

  it('does nothing when the push is blocked and the unit never moves', () => {
    const stuck = makeUnit('e', 'thrall', hex(0, 1), { hp: 60, maxHp: 60, ...rooted });
    const { state } = bash(stuck);
    state.tiles['0,0'] = { hex: hex(0, 0), terrain: 'pillar' };
    const res = useAbility(state, 'g', 0, hex(0, 1));
    expect(res.events.some((e) => e.type === 'COMBO' && e.combo === 'uproot')).toBe(false);
  });
});

describe('speed bonus gold', () => {
  const fight = (foes: number, turn: number) => {
    const hero = makeUnit('h', 'guardian', hex(0, 3));
    const enemies = Array.from({ length: foes }, (_, i) => makeUnit(`e${i}`, 'ghoul', hex(i - 2, -2), { alive: false, hp: 0 }));
    return { ...combatState([hero, ...enemies]), phase: 'VICTORY' as const, turn };
  };

  it('sets par at 4 rounds plus 1 per 3 foes', () => {
    expect(speedPar(fight(2, 1))).toBe(4);
    expect(speedPar(fight(3, 1))).toBe(5);
    expect(speedPar(fight(6, 1))).toBe(6);
  });

  it('pays more the fewer rounds the room took, nothing past par', () => {
    const c = fight(3, 1); // par 5
    expect([1, 2, 3, 4, 5, 6].map((r) => speedBonusPct(c, r))).toEqual([5, 4, 3, 2, 1, 0].map((n) => n * SPEED_BONUS_STEP));
    const base = 3 * getEnemy('ghoul').gold;
    const fast = fight(3, 2);
    const slow = fight(3, 6);
    expect(speedBonusGold(fast)).toBe(Math.round(base * 4 * SPEED_BONUS_STEP));
    expect(combatGoldEarned(fast)).toBe(base + speedBonusGold(fast));
    expect(speedBonusGold(slow)).toBe(0);
    expect(combatGoldEarned(slow)).toBe(base);
    expect(combatGoldEarned(fast)).toBeGreaterThan(combatGoldEarned(fight(3, 5)));
  });

  it('only pays out once the room is won', () => {
    const c = { ...fight(3, 1), phase: 'COMBAT' as const };
    expect(speedBonusGold(c)).toBe(0);
    expect(combatGoldEarned(c)).toBe(3 * getEnemy('ghoul').gold);
  });
});
