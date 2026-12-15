import { afterAll, expect, it } from 'vitest';
import { Box3, Vector3 } from 'three';
import { disposeShared } from '../src/three/resources';
import { buildUnitModel } from '../src/three/units/models';

afterAll(() => disposeShared());

const idle = { time: 0, dt: 0, cast: 0, strike: 0, windingUp: false, bloodied: false };

it.each(['zombie', 'ghoul'])('%s moves and strikes independently, then returns to rest', (id) => {
  const a = buildUnitModel(id);
  const b = buildUnitModel(id);
  const hand = () => a.anchors.hand.getWorldPosition(new Vector3());
  const rest = hand();
  const jaw = a.root.getObjectByName(id === 'zombie' ? 'jaw' : 'mandible')!;
  const closed = jaw.rotation.x;
  a.pose!({ ...idle, cast: 1 });
  expect(jaw.rotation.x).toBeGreaterThan(closed + 0.2);
  const windup = jaw.rotation.x;
  a.pose!({ ...idle, cast: 0.48, strike: 1 });
  expect(hand().z).toBeGreaterThan(rest.z + 0.06);
  if (id === 'zombie') expect(jaw.rotation.x).toBeLessThan(windup - 0.4);
  else expect(hand().x).toBeGreaterThan(rest.x + 0.25);
  expect(b.anchors.hand.getWorldPosition(new Vector3()).distanceTo(rest)).toBeLessThan(0.00001);
  a.pose!({ ...idle, time: 0.13, step: 1 });
  expect(hand().distanceTo(rest)).toBeGreaterThan(0.02);
  a.pose!(idle);
  expect(hand().distanceTo(rest)).toBeLessThan(0.00001);
  expect(jaw.rotation.x).toBeCloseTo(closed);
  a.dispose();
  b.dispose();
});

it('keeps the Ghoul above the tile through the wind-up, swipe and alternating steps', () => {
  const m = buildUnitModel('ghoul');
  for (const motion of [{ cast: 1 }, { cast: 0.96, strike: 1 }, { step: 1, time: 0.13 }, { step: 1, time: 0.39 }]) {
    const pose = { ...idle, ...motion };
    m.pose!(pose);
    // Include the cast lean applied to the model's parent in Unit3D.
    m.root.rotation.x = 0.16 * pose.cast;
    m.root.updateMatrixWorld(true);
    const bounds = new Box3().setFromObject(m.root, true);
    expect(bounds.min.y).toBeGreaterThan(-0.012);
    expect(bounds.min.y).toBeLessThan(0.03);
  }
  m.dispose();
});
