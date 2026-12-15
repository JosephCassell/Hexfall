import { afterAll, it, expect } from 'vitest';
import { Vector3 } from 'three';
import { disposeShared } from '../src/three/resources';
import { buildUnitModel } from '../src/three/units/models';

afterAll(() => disposeShared());
const idle = { time: 0, dt: 0, cast: 0, strike: 0, windingUp: false, bloodied: false };

it('charges the Wisp bolt, clears it after launch and closes the eye during a blink', () => {
  const a = buildUnitModel('wisp');
  const b = buildUnitModel('wisp');
  const bolt = a.root.getObjectByName('weapon')!;
  const eye = a.root.getObjectByName('iris')!;
  a.pose!({ ...idle, cast: 0.9, shotProgress: 0.35 });
  expect(bolt.visible).toBe(true);
  expect(bolt.getWorldPosition(new Vector3()).distanceTo(a.anchors.hand.getWorldPosition(new Vector3()))).toBeLessThan(0.001);
  expect(b.root.getObjectByName('weapon')!.visible).toBe(false);
  a.pose!({ ...idle, cast: 1, shotProgress: 0.46 });
  expect(bolt.visible).toBe(false);
  a.pose!({ ...idle, blink: 1 });
  expect(eye.scale.y).toBeLessThan(0.2);
  a.pose!(idle);
  expect(eye.scale.y).toBe(1);
  a.dispose();
  b.dispose();
});

it.each(['brute', 'shieldbearer'])('%s winds up, extends forward and returns to rest independently', (id) => {
  const model = buildUnitModel(id);
  const other = buildUnitModel(id);
  const hand = () => model.anchors.hand.getWorldPosition(new Vector3());
  const rest = hand();
  model.pose!({ ...idle, cast: 1 });
  const windup = hand();
  if (id === 'brute') expect(windup.y).toBeGreaterThan(rest.y + 0.4);
  else expect(windup.z).toBeLessThan(rest.z - 0.04);
  model.pose!({ ...idle, cast: 0.48, strike: 1 });
  expect(hand().z).toBeGreaterThan(rest.z + 0.15);
  expect(other.anchors.hand.getWorldPosition(new Vector3()).distanceTo(rest)).toBeLessThan(0.00001);
  model.pose!(idle);
  expect(hand().distanceTo(rest)).toBeLessThan(0.00001);
  model.dispose();
  other.dispose();
});
