import { afterAll, expect, it } from 'vitest';
import { Vector3 } from 'three';
import { spellCost } from '../src/components/combat/MageMana';
import { getAbility } from '../src/engine/data/abilities';
import { hex } from '../src/engine/hex';
import { disposeShared } from '../src/three/resources';
import { buildUnitModel } from '../src/three/units/models';
import { makeUnit, withAbilities } from './helpers';

afterAll(() => disposeShared());

it('shows the full Fireball cost after Surge and respects Unbound Focus', () => {
  const unit = makeUnit('m', 'mage', hex(0, 0), { ap: 3, mana: 4 });
  const fireball = getAbility('m_fireball');
  expect(spellCost(unit, fireball)).toEqual({ allAp: true, ap: 3, mana: 2 });
  const focused = withAbilities(unit, 'm_fireball', 'm_unbound_focus');
  expect(spellCost(focused, fireball)).toEqual({ allAp: false, ap: 1, mana: 2 });
});

it('shows Cataclysm spending the current pool, including extra Mana from equipment', () => {
  const unit = makeUnit('m', 'mage', hex(0, 0), { mana: 7, maxMana: 8 });
  expect(spellCost(unit, getAbility('m_cataclysm'))).toEqual({ allAp: false, ap: 1, mana: 7 });
});

it('holds Mana through casting and keeps each Mage’s effects independent', () => {
  const a = buildUnitModel('mage');
  const b = buildUnitModel('mage');
  const joint = (name: string) => a.root.getObjectByName(name)!;
  const hand = () => a.anchors.hand.getWorldPosition(new Vector3());
  const idle = { time: 0, dt: 0, cast: 0, strike: 0, windingUp: false, bloodied: false };
  const rest = hand();
  a.pose!({ ...idle, mana: .5 });
  const radius = joint('wisp').scale.x;
  expect(joint('orbit').visible).toBe(true);
  expect(b.root.getObjectByName('orbit')!.visible).toBe(false);
  a.pose!({ ...idle, cast: 1 });
  expect(hand().z).toBeGreaterThan(rest.z + .2);
  expect(joint('wisp').scale.x).toBeGreaterThan(radius);
  a.pose!(idle);
  expect(joint('wisp').scale.x).toBe(radius);
  expect(hand().distanceTo(rest)).toBeLessThan(.00001);
  a.pose!({ ...idle, mana: 0 });
  expect(joint('orbit').visible).toBe(false);
  expect(joint('wisp').scale.x).toBeLessThan(radius);
  a.dispose();
  b.dispose();
});
