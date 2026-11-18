import { describe, expect, it } from 'vitest';
import { hexDistance, hexKey, keyToHex } from '../src/engine/hex';
import { threatZone } from '../src/engine/threat';
import { combatState, hex, makeUnit } from './helpers';

describe('threatZone', () => {
  it('covers where a melee enemy can walk plus one hex', () => {
    const x = makeUnit('x', 'thrall', hex(0, -2)); // 3 MP, melee claw
    const z = threatZone(combatState([makeUnit('h', 'guardian', hex(0, 4)), x]), 'x');
    expect(z.move.has(hexKey(x.pos))).toBe(true);
    for (const k of z.move) expect(hexDistance(keyToHex(k), x.pos)).toBeLessThanOrEqual(3);
    for (const k of z.attack) expect(hexDistance(keyToHex(k), x.pos)).toBeLessThanOrEqual(4);
    expect(z.attack.has(hexKey(hex(0, 2)))).toBe(true); // 4 away: walk 3, claw 1
    expect(z.attack.has(hexKey(hex(0, 3)))).toBe(false);
  });

  it('only threatens from where it stands when rooted, and nothing when stunned', () => {
    const rooted = makeUnit('x', 'thrall', hex(0, 0), { statuses: [{ id: 'root', duration: 1, potency: 0 }] });
    const z = threatZone(combatState([makeUnit('h', 'guardian', hex(0, 4)), rooted]), 'x');
    expect([...z.move]).toEqual([hexKey(hex(0, 0))]);
    expect(z.attack.size).toBe(6);

    const stunned = makeUnit('x', 'thrall', hex(0, 0), { statuses: [{ id: 'stun', duration: 1, potency: 0 }] });
    expect(threatZone(combatState([makeUnit('h', 'guardian', hex(0, 4)), stunned]), 'x').attack.size).toBe(0);
  });

  it('respects line of sight for ranged attackers', () => {
    // A rooted archer at (0,-4) with a pillar right in front of it can't shoot straight down the column.
    const archer = makeUnit('x', 'skeleton_archer', hex(0, -4), { statuses: [{ id: 'root', duration: 1, potency: 0 }] });
    const s = combatState([makeUnit('h', 'guardian', hex(0, 4)), archer], { terrain: [[hex(0, -3), 'pillar']] });
    const z = threatZone(s, 'x');
    expect(z.attack.has(hexKey(hex(0, -1)))).toBe(false);
    expect(z.attack.has(hexKey(hex(2, -3)))).toBe(true);
  });

  it('is empty for unknown or dead units', () => {
    const s = combatState([makeUnit('h', 'guardian', hex(0, 4)), makeUnit('x', 'thrall', hex(0, 0), { alive: false })]);
    expect(threatZone(s, 'x').move.size).toBe(0);
    expect(threatZone(s, 'nobody').attack.size).toBe(0);
  });
});
