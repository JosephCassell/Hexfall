import { describe, expect, it } from 'vitest';
import { planTurn } from '../src/engine/ai';
import { hexDistance, hexKey } from '../src/engine/hex';
import { isLava } from '../src/engine/state';
import { combatState, hex, makeUnit } from './helpers';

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
});
