import { afterAll, expect, it } from 'vitest';
import { Vector3 } from 'three';
import { disposeShared } from '../src/three/resources';
import { buildUnitModel } from '../src/three/units/models';

afterAll(() => disposeShared());
const idle = { time: 0, dt: 0, cast: 0, strike: 0, windingUp: false, bloodied: false };

it.each([
  ['necromancer', 'summoning', 'drain', { abilityId: 'e_raise_dead' }, { abilityId: 'e_drain_bolt', shotProgress: 0.35 }],
  ['acolyte', 'mend', 'ward', { abilityId: 'e_dark_mend' }, { abilityId: 'e_unholy_ward' }],
] as const)('%s shows only the active spell and clears it at rest', (id, first, second, primary, alternate) => {
  const a = buildUnitModel(id),
    b = buildUnitModel(id);
  const effects = (model: typeof a) => [first, second].map((name) => model.root.getObjectByName(name)!.visible);
  const rest = a.anchors.hand.getWorldPosition(new Vector3());
  expect(effects(a)).toEqual([false, false]);
  a.pose!({ ...idle, ...primary, cast: 1 });
  expect(effects(a)).toEqual([true, false]);
  a.pose!({ ...idle, ...alternate, cast: 0.9 });
  expect(effects(a)).toEqual([false, true]);
  expect(effects(b)).toEqual([false, false]);
  expect(a.anchors.hand.getWorldPosition(new Vector3()).distanceTo(rest)).toBeGreaterThan(0.03);
  a.pose!(idle);
  expect(effects(a)).toEqual([false, false]);
  expect(a.anchors.hand.getWorldPosition(new Vector3()).distanceTo(rest)).toBeLessThan(0.00001);
  a.dispose();
  b.dispose();
});

it('winds up the Null Wight strike and recovers without moving a second copy', () => {
  const a = buildUnitModel('null_wight'),
    b = buildUnitModel('null_wight');
  const hand = () => a.anchors.hand.getWorldPosition(new Vector3());
  const rest = hand();
  a.pose!({ ...idle, cast: 1 });
  expect(hand().y).toBeGreaterThan(rest.y + 0.18);
  a.pose!({ ...idle, cast: 0.48, strike: 1 });
  expect(hand().z).toBeGreaterThan(rest.z + 0.07);
  expect(b.anchors.hand.getWorldPosition(new Vector3()).distanceTo(rest)).toBeLessThan(0.00001);
  a.pose!(idle);
  expect(hand().distanceTo(rest)).toBeLessThan(0.00001);
  a.dispose();
  b.dispose();
});
