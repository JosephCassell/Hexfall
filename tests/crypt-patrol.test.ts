import { afterAll, expect, it } from 'vitest';
import { Box3, Vector3 } from 'three';
import { disposeShared } from '../src/three/resources';
import { buildUnitModel } from '../src/three/units/models';

afterAll(() => disposeShared());

const idle = { time: 0, dt: 0, cast: 0, strike: 0, windingUp: false, bloodied: false };

it.each([
  ['hex_caster', { cast: 0.9, shotProgress: 0.35 }],
  ['blight_hound', { cast: 0.48, strike: 1 }],
  ['bone_pikeman', { cast: 0.48, strike: 1 }],
] as const)('%s extends its attack independently and returns to rest', (id, attack) => {
  const model = buildUnitModel(id);
  const other = buildUnitModel(id);
  const hand = () => model.anchors.hand.getWorldPosition(new Vector3());
  const rest = hand();
  model.pose!({ ...idle, ...attack });
  expect(hand().z).toBeGreaterThan(rest.z + 0.07);
  expect(other.anchors.hand.getWorldPosition(new Vector3()).distanceTo(rest)).toBeLessThan(0.00001);
  model.pose!(idle);
  expect(hand().distanceTo(rest)).toBeLessThan(0.00001);
  model.dispose();
  other.dispose();
});

it('keeps the hound paws above the floor through a stride and snaps its jaw closed at impact', () => {
  const hound = buildUnitModel('blight_hound');
  for (let i = 0; i < 24; i++) {
    hound.pose!({ ...idle, time: (i * Math.PI) / 168, step: 1 });
    expect(new Box3().setFromObject(hound.root, true).min.y).toBeGreaterThan(-0.005);
  }
  const jaw = hound.root.getObjectByName('jaws')!;
  hound.pose!({ ...idle, cast: 1 });
  const opened = jaw.rotation.x;
  hound.pose!({ ...idle, cast: 0.48, strike: 1 });
  expect(jaw.rotation.x).toBeLessThan(opened - 0.55);
  hound.dispose();
});

it('lowers the pike for a forward thrust while the guard stays planted', () => {
  const model = buildUnitModel('bone_pikeman');
  const tip = () => model.root.getObjectByName('sarissa')!.localToWorld(new Vector3(0, 1.296, 0));
  const rest = tip();
  model.pose!({ ...idle, cast: 0.48, strike: 1 });
  expect(tip().z).toBeGreaterThan(rest.z + 0.5);
  expect(tip().y).toBeLessThan(rest.y - 0.6);
  expect(new Box3().setFromObject(model.root, true).min.y).toBeCloseTo(0, 2);
  model.dispose();
});
