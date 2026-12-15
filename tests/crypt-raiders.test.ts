import { afterAll, expect, it } from 'vitest';
import { Vector3 } from 'three';
import { disposeShared } from '../src/three/resources';
import { buildUnitModel } from '../src/three/units/models';

afterAll(() => disposeShared());

const idle = { time: 0, dt: 0, cast: 0, strike: 0, windingUp: false, bloodied: false };

it.each([
  ['loot_carrier', 'lantern', { time: 0.08, step: 1 }],
  ['bloater', 'jaw', { cast: 1 }],
  ['skeleton_archer', 'draw', { shotProgress: 0.33 }],
] as const)('%s animates independently and returns to rest', (id, name, action) => {
  const a = buildUnitModel(id);
  const b = buildUnitModel(id);
  const transform = (unit: typeof a) => {
    const joint = unit.root.getObjectByName(name)!;
    joint.updateWorldMatrix(true, false);
    return joint.matrixWorld.clone();
  };
  const rest = transform(a);
  a.pose!({ ...idle, ...action });
  expect(transform(a).equals(rest)).toBe(false);
  expect(transform(b).equals(rest)).toBe(true);
  a.pose!(idle);
  expect(transform(a).equals(rest)).toBe(true);
  a.dispose();
  b.dispose();
});

it('raises the Cinder Bloat fist before swinging forward', () => {
  const model = buildUnitModel('bloater');
  const hand = () => model.anchors.hand.getWorldPosition(new Vector3());
  const rest = hand();
  model.pose!({ ...idle, cast: 1 });
  expect(hand().y).toBeGreaterThan(rest.y + 0.45);
  model.pose!({ ...idle, cast: 0.48, strike: 1 });
  expect(hand().z).toBeGreaterThan(rest.z + 0.22);
  model.dispose();
});

it('hands the shot off to the projectile at release and reloads at idle', () => {
  const model = buildUnitModel('skeleton_archer');
  const arrow = model.root.getObjectByName('spiritArrow')!;
  const draw = model.root.getObjectByName('draw')!;
  model.pose!({ ...idle, shotProgress: 0.34 });
  const fullDraw = draw.position.z;
  expect(arrow.visible).toBe(true);
  model.pose!({ ...idle, shotProgress: 0.35 });
  expect(arrow.visible).toBe(false);
  model.pose!({ ...idle, shotProgress: 0.45 });
  expect(draw.position.z).toBeGreaterThan(fullDraw + 0.15);
  model.pose!(idle);
  expect(arrow.visible).toBe(true);
  model.dispose();
});
