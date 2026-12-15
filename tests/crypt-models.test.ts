import { afterAll, expect, it } from 'vitest';
import { Box3, Vector3 } from 'three';
import { disposeShared } from '../src/three/resources';
import { buildUnitModel } from '../src/three/units/models';

afterAll(() => disposeShared());

const idle = { time: 0, dt: 0, cast: 0, strike: 0, windingUp: false, bloodied: false };

it('winds up the Thrall claw, sweeps forward and returns to rest without moving another summon', () => {
  const a = buildUnitModel('thrall');
  const b = buildUnitModel('thrall');
  const hand = () => a.anchors.hand.getWorldPosition(new Vector3());
  const rest = hand();
  a.pose!({ ...idle, cast: 1 });
  const raised = hand();
  expect(raised.y).toBeGreaterThan(rest.y + 0.2);
  a.pose!({ ...idle, cast: 0.48, strike: 1 });
  expect(hand().z).toBeGreaterThan(rest.z + 0.15);
  expect(hand().x).toBeGreaterThan(raised.x + 0.2);
  expect(b.anchors.hand.getWorldPosition(new Vector3()).distanceTo(rest)).toBeLessThan(0.00001);
  a.pose!(idle);
  expect(hand().distanceTo(rest)).toBeLessThan(0.00001);
  a.dispose();
  b.dispose();
});

it.each([
  ['phylactery', 'escape', 'seal'],
  ['cursed_totem', 'blight', 'trophy1'],
])('%s casts from a fixed plinth and clears the effect after playback', (id, effect, joint) => {
  const a = buildUnitModel(id);
  const b = buildUnitModel(id);
  const light = a.root.getObjectByName(effect)!;
  const moving = a.root.getObjectByName(joint)!;
  const floor = () => new Box3().setFromObject(a.root, true).min.y;
  a.pose!(idle);
  moving.updateWorldMatrix(true, false);
  const rest = moving.matrixWorld.clone();
  expect(light.visible).toBe(false);
  expect(floor()).toBeCloseTo(0, 2);
  a.pose!({ ...idle, cast: 1 });
  expect(floor()).toBeCloseTo(0, 2);
  expect(moving.matrixWorld.equals(rest)).toBe(false);
  expect(light.visible).toBe(true);
  expect(b.root.getObjectByName(effect)!.visible).toBe(false);
  a.pose!(idle);
  moving.updateWorldMatrix(true, false);
  expect(moving.matrixWorld.equals(rest)).toBe(true);
  expect(light.visible).toBe(false);
  a.dispose();
  b.dispose();
});
