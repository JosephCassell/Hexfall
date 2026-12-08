import { describe, expect, it } from 'vitest';
import { getAbility } from '../src/engine/data/abilities';
import { previewAbility, useAbility } from '../src/engine/combat';
import { hexKey } from '../src/engine/hex';
import { allowsEmptyTarget, canAimAtEdge, canCast, isValidTarget, scaledAmount, targetIssue, validTargets } from '../src/engine/targeting';
import { combatState, hex, makeUnit, withAbilities } from './helpers';

const quickShot = getAbility('a_quick_shot'); // range 2–5, needs line of sight
const charge = getAbility('g_charge'); // range 2–4, clear path, dash
const blink = getAbility('m_blink'); // empty hex
const mend = getAbility('c_mend'); // ally

describe('targetIssue', () => {
  const archer = makeUnit('a', 'archer', hex(0, 3));

  it('accepts an enemy in range with a clear line', () => {
    const s = combatState([archer, makeUnit('x', 'thrall', hex(0, 0))]);
    expect(targetIssue(s, archer, quickShot, hex(0, 0))).toBeNull();
    expect(isValidTarget(s, archer, quickShot, hex(0, 0))).toBe(true);
  });

  it('explains a pillar blocking line of sight', () => {
    const s = combatState([archer, makeUnit('x', 'thrall', hex(0, 0))], { terrain: [[hex(0, 1), 'pillar']] });
    expect(targetIssue(s, archer, quickShot, hex(0, 0))).toBe('No line of sight');
  });

  it('explains min and max range', () => {
    const s = combatState([archer, makeUnit('x', 'thrall', hex(0, 2)), makeUnit('y', 'thrall', hex(0, -4))]);
    expect(targetIssue(s, archer, quickShot, hex(0, 2))).toBe('Too close');
    expect(targetIssue(s, archer, quickShot, hex(0, -4))).toBe('Out of range');
  });

  it('rejects pillars and off-board hexes', () => {
    const s = combatState([archer], { terrain: [[hex(0, 0), 'pillar']] });
    expect(targetIssue(s, archer, quickShot, hex(0, 0))).toBe('Blocked by a pillar');
    expect(targetIssue(s, archer, quickShot, hex(0, 5))).toBe('Off the board');
  });

  it('allows multi-hex radius AoEs to target map edge barriers/chasms and pull rim enemies into chasms or walls', () => {
    const gravityWell = getAbility('m_gravity_well'); // range 2-4, radius 1, pull 1
    const fireball = getAbility('m_fireball');
    const smite = getAbility('c_smite'); // 1-hex burst (radius 0) cannot hit board tiles from the edge
    expect(canAimAtEdge(gravityWell)).toBe(true);
    expect(canAimAtEdge(fireball)).toBe(true);
    expect(canAimAtEdge(smite)).toBe(false);
    expect(canAimAtEdge(blink)).toBe(false);

    const mage = withAbilities(makeUnit('m', 'mage', hex(0, 2)), 'm_gravity_well', 'm_fireball');
    const rimEnemy = makeUnit('e1', 'thrall', hex(0, 4), { hp: 30, maxHp: 30 });
    const wallEnemy = makeUnit('e2', 'thrall', hex(4, 0), { hp: 30, maxHp: 30 });
    const chasmHex = hex(0, 5);
    const wallHex = hex(5, 0);
    const s = {
      ...combatState([mage, rimEnemy, wallEnemy]),
      edges: {
        [hexKey(chasmHex)]: 'chasm' as const,
        [hexKey(wallHex)]: 'wall' as const,
      },
    };

    expect(targetIssue(s, mage, gravityWell, chasmHex)).toBeNull();
    expect(targetIssue(s, mage, fireball, chasmHex)).toBeNull();
    expect(targetIssue(s, mage, smite, chasmHex)).toBe('Off the board');
    expect(targetIssue(s, mage, blink, chasmHex)).toBe('Off the board');
    expect(validTargets(s, mage, gravityWell).some((h) => hexKey(h) === hexKey(chasmHex))).toBe(true);

    // Preview and cast Gravity Well on the chasm hex -> pulls rimEnemy off the edge to its death.
    const prev = previewAbility(s, 'm', 0, chasmHex);
    expect(prev.valid).toBe(true);
    expect(prev.outcomes.e1.killed).toBe(true);
    expect(prev.outcomes.e1.pushPath).toEqual([chasmHex]);

    const castChasm = useAbility(s, 'm', 0, chasmHex);
    expect(castChasm.ok).toBe(true);
    expect(castChasm.state.units.find((u) => u.id === 'e1')!.alive).toBe(false);

    // Aiming at a wall edge hex pulls wallEnemy into the wall for bump damage.
    const mageWall = withAbilities(makeUnit('m', 'mage', hex(2, 0)), 'm_gravity_well');
    const sw = { ...s, units: [mageWall, wallEnemy] };
    const castWall = useAbility(sw, 'm', 0, wallHex);
    expect(castWall.ok).toBe(true);
    expect(castWall.events.some((ev) => ev.type === 'BUMP' && ev.unitId === 'e2')).toBe(true);
  });

  it('lets attacks hit empty hexes but not allies', () => {
    const ally = makeUnit('b', 'cleric', hex(0, 0));
    const s = combatState([archer, ally]);
    expect(allowsEmptyTarget(quickShot)).toBe(true);
    expect(targetIssue(s, archer, quickShot, hex(1, 0))).toBeNull();
    expect(targetIssue(s, archer, quickShot, hex(0, 0))).toBe('Needs an enemy target');
  });

  it('keeps movement abilities locked to real targets', () => {
    const g = withAbilities(makeUnit('g', 'guardian', hex(0, 3)), 'g_charge');
    const s = combatState([g]);
    expect(allowsEmptyTarget(charge)).toBe(false);
    expect(targetIssue(s, g, charge, hex(0, 0))).toBe('Needs an enemy target');
  });

  it('requires a clear lane for dashes', () => {
    const g = withAbilities(makeUnit('g', 'guardian', hex(0, 3)), 'g_charge');
    const s = combatState([g, makeUnit('x', 'thrall', hex(0, 0)), makeUnit('y', 'thrall', hex(0, 1))]);
    expect(targetIssue(s, g, charge, hex(0, 0))).toBe('Path is blocked');
  });

  it('checks empty-hex and ally abilities', () => {
    const mage = makeUnit('m', 'mage', hex(0, 3));
    const cleric = makeUnit('c', 'cleric', hex(1, 2));
    const s = combatState([mage, cleric, makeUnit('x', 'thrall', hex(0, 2))], { terrain: [[hex(-1, 3), 'pit']] });
    expect(targetIssue(s, mage, blink, hex(0, 2))).toBe('Occupied');
    expect(targetIssue(s, mage, blink, hex(-1, 3))).toBe('Over a pit');
    expect(targetIssue(s, mage, blink, hex(0, 1))).toBeNull();
    expect(targetIssue(s, cleric, mend, hex(0, 3))).toBeNull();
    expect(targetIssue(s, cleric, mend, hex(1, 1))).toBe('Needs an ally');
  });
});

describe('validTargets', () => {
  it('lists every legal hex, including empty ones, and skips blocked ones', () => {
    const archer = makeUnit('a', 'archer', hex(0, 3));
    const s = combatState([archer], { terrain: [[hex(0, 2), 'pillar']] });
    const keys = new Set(validTargets(s, archer, quickShot).map(hexKey));
    expect(keys.has(hexKey(hex(0, 0)))).toBe(false); // behind the pillar
    expect(keys.has(hexKey(hex(2, 1)))).toBe(true); // empty, in range
    expect(keys.has(hexKey(hex(0, 2)))).toBe(false); // the pillar itself
  });

  it('returns the caster for self abilities', () => {
    const g = makeUnit('g', 'guardian', hex(0, 3));
    expect(validTargets(combatState([g]), g, getAbility('g_bulwark'))).toEqual([hex(0, 3)]);
  });
});

describe('canCast', () => {
  it('checks AP, cooldown, mana and incapacitation', () => {
    const base = withAbilities(makeUnit('m', 'mage', hex(0, 0)), 'm_fireball');
    expect(canCast(base, 0).ok).toBe(true);
    expect(canCast({ ...base, ap: 0 }, 0).reason).toBe('Not enough AP');
    expect(canCast({ ...base, abilities: [{ id: 'm_fireball', level: 1, cooldown: 2 }] }, 0).reason).toBe('Cooldown 2');
    if (getAbility('m_fireball').manaCost > 0) expect(canCast({ ...base, mana: 0 }, 0).reason).toBe('Not enough mana');
    expect(canCast({ ...base, statuses: [{ id: 'stun', duration: 1, potency: 0 }] }, 0).reason).toBe('Cannot act');
    expect(canCast(base, 5).ok).toBe(false);
  });
});

describe('scaledAmount', () => {
  it('adds the per-level step, defaulting to 40% of the base', () => {
    expect(scaledAmount(5, 3, 1)).toBe(5);
    expect(scaledAmount(5, 3, 3)).toBe(11);
    expect(scaledAmount(10, undefined, 2)).toBe(14);
  });
});
