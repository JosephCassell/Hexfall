import { describe, expect, it } from 'vitest';
import { planTurn } from '../src/engine/ai';
import { endHeroTurn } from '../src/engine/combat';
import { hexDistance, hexKey } from '../src/engine/hex';
import { isLava } from '../src/engine/state';
import { combatState, hex, makeUnit, withAbilities } from './helpers';

describe('enemy AI', () => {
  it('attacks an adjacent hero without moving', () => {
    const s = combatState([makeUnit('h', 'guardian', hex(0, 1)), makeUnit('x', 'thrall', hex(0, 0))]);
    const plan = planTurn(s, 'x', { stay: true });
    expect(plan.kind).toBe('attack');
    expect(plan.abilityId).toBe('e_claw');
    expect(plan.target).toEqual(hex(0, 1));
    expect(plan.path).toHaveLength(0);
  });

  it('walks into reach and then attacks', () => {
    const s = combatState([makeUnit('h', 'guardian', hex(0, 2)), makeUnit('x', 'thrall', hex(0, -1))]);
    const plan = planTurn(s, 'x');
    expect(plan.kind).toBe('attack');
    const end = plan.path[plan.path.length - 1];
    expect(hexDistance(end, hex(0, 2))).toBe(1);
  });

  it('closes distance when no attack is possible this turn', () => {
    const s = combatState([makeUnit('h', 'guardian', hex(0, 4)), makeUnit('x', 'thrall', hex(0, -4))]);
    const plan = planTurn(s, 'x');
    expect(plan.kind).toBe('move');
    const end = plan.path[plan.path.length - 1];
    expect(hexDistance(end, hex(0, 4))).toBeLessThan(8);
    expect(plan.path.length).toBeLessThanOrEqual(3);
  });

  it('walks around lava rather than through it', () => {
    const lava: [ReturnType<typeof hex>, 'lava'][] = [hex(-1, 0), hex(0, 0), hex(1, -1)].map((h) => [h, 'lava']);
    const s = combatState([makeUnit('h', 'guardian', hex(0, 4)), makeUnit('x', 'ghoul', hex(0, -2))], { terrain: lava });
    const plan = planTurn(s, 'x');
    expect(plan.path.some((h) => isLava(s, h))).toBe(false);
  });

  it('must hit its taunter', () => {
    const weak = makeUnit('w', 'mage', hex(1, 0), { hp: 1 });
    const tank = makeUnit('t', 'guardian', hex(-1, 1));
    const x = makeUnit('x', 'thrall', hex(0, 0), { statuses: [{ id: 'taunt', duration: 2, potency: 0, sourceId: 't' }] });
    const plan = planTurn(combatState([weak, tank, x]), 'x', { stay: true });
    expect(plan.kind).toBe('attack');
    expect(hexKey(plan.target!)).toBe(hexKey(tank.pos));
  });

  it('does nothing while frozen, and only moves while stunned', () => {
    const frozen = makeUnit('x', 'thrall', hex(0, 0), { statuses: [{ id: 'freeze', duration: 1, potency: 0 }] });
    expect(planTurn(combatState([makeUnit('h', 'guardian', hex(0, 1)), frozen]), 'x').kind).toBe('stunned');
    const stunned = makeUnit('x', 'thrall', hex(0, 0), { statuses: [{ id: 'stun', duration: 1, potency: 0 }] });
    expect(planTurn(combatState([makeUnit('h', 'guardian', hex(0, 1)), stunned]), 'x').kind).not.toBe('attack');
  });

  it('never wastes an attack on an empty hex', () => {
    // Archers may target empty hexes now; the AI must still only shoot at heroes.
    const s = combatState([makeUnit('h', 'guardian', hex(0, 4)), makeUnit('x', 'skeleton_archer', hex(0, -4))]);
    const plan = planTurn(s, 'x', { stay: true });
    expect(plan.kind).not.toBe('attack');
  });

  it('2-AP elites with self-buffs still advance after buffing out of range', () => {
    const hero = makeUnit('h', 'guardian', hex(0, 4));
    const stalker = withAbilities(
      makeUnit('gs', 'gloomstalker', hex(0, -4), { elite: true, mp: 5, maxMp: 5 }),
      'e_gloom_ambush',
      'e_shadow_veil',
    );
    const res = endHeroTurn(combatState([hero, stalker]));
    expect(res.ok).toBe(true);
    const after = res.state.units.find((u) => u.id === 'gs')!;
    expect(after.statuses.some((st) => st.id === 'veil')).toBe(true);
    expect(hexDistance(after.pos, hero.pos)).toBeLessThan(8);
  });

  it('prefers squishy low-armor heroes over armored tanks when untaunted, while taunted bosses may still AoE', () => {
    const tank = makeUnit('g', 'guardian', hex(-1, 1), { stats: { strength: 0, dexterity: 0, intellect: 0, armor: 4, dodge: 0 } });
    const mage = makeUnit('m', 'mage', hex(1, 0), { hp: 22, maxHp: 22 });
    const ghoul = withAbilities(makeUnit('x', 'ghoul', hex(0, 0)), 'e_ghoul_claw');
    const plan = planTurn(combatState([tank, mage, ghoul]), 'x', { stay: true });
    expect(plan.kind).toBe('attack');
    expect(hexKey(plan.target!)).toBe(hexKey(mage.pos));

    const boss = withAbilities(makeUnit('b', 'colossus', hex(0, 0), {
      boss: true,
      statuses: [{ id: 'taunt', duration: 1, potency: 0, sourceId: 'g' }],
    }), 'e_seismic_slam');
    const farTank = makeUnit('g', 'guardian', hex(0, 4));
    const farMage = makeUnit('m', 'mage', hex(3, -3));
    const bossPlan = planTurn(combatState([farTank, farMage, boss]), 'b', { stay: true });
    expect(bossPlan.kind).toBe('attack');
    expect(bossPlan.abilityId).toBe('e_seismic_slam');
  });
});
