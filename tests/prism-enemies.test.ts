import { afterAll, expect, it } from 'vitest';
import { Box3, Vector3 } from 'three';
import { disposeShared } from '../src/three/resources';
import { buildUnitModel } from '../src/three/units/models';

afterAll(() => disposeShared());
const idle = { time: 0, dt: 0, cast: 0, strike: 0, windingUp: false, bloodied: false };

it.each([
  ['shattered_cantor', 'e_void_benediction', 'blessing', 'chord'],
  ['shattered_cantor', 'e_cantor_chord', 'chord', 'blessing'],
  ['mirror_sentinel', 'e_prism_beam', 'focus', 'flicker'],
])('keeps %s effects separate during %s', (id, abilityId, active, inactive) => {
  const m = buildUnitModel(id);
  const other = buildUnitModel(id);
  const effect = m.root.getObjectByName(active)!;
  m.pose!({ ...idle, cast: 1, abilityId });
  expect(effect.visible).toBe(true);
  expect(m.root.getObjectByName(inactive)!.visible).toBe(false);
  expect(other.root.getObjectByName(active)!.visible).toBe(false);
  m.pose!(idle);
  expect(effect.visible).toBe(false);
  m.dispose();
  other.dispose();
});

it('splits the mirror fans during a blink without firing the lens', () => {
  const m = buildUnitModel('mirror_sentinel');
  const fan = m.root.getObjectByName('fan1')!;
  const rest = fan.position.x;
  m.pose!({ ...idle, blink: 1 });
  expect(fan.position.x).toBeGreaterThan(rest + 0.1);
  expect(m.root.getObjectByName('flicker')!.visible).toBe(true);
  expect(m.root.getObjectByName('focus')!.visible).toBe(false);
  m.pose!(idle);
  expect(fan.position.x).toBeCloseTo(rest);
  expect(m.root.getObjectByName('flicker')!.visible).toBe(false);
  m.dispose();
});

it('raises all four fists for Tremor, then reaches forward with one for Smash', () => {
  const m = buildUnitModel('riftbreaker_hulk');
  const ring = m.root.getObjectByName('tremor')!;
  const hand = () => m.anchors.hand.getWorldPosition(new Vector3());
  const rest = hand();
  const arms = ['weapon', 'hammer', 'lower1', 'lower-1'].map((name) => m.root.getObjectByName(name)!);
  const angles = arms.map((arm) => arm.rotation.x);
  m.pose!({ ...idle, abilityId: 'e_rift_quake', cast: 1 });
  expect(ring.visible).toBe(true);
  arms.forEach((arm, i) => expect(arm.rotation.x).toBeLessThan(angles[i] - 0.5));
  m.pose!({ ...idle, abilityId: 'e_tectonic_hurl', cast: 0.48, strike: 1 });
  expect(ring.visible).toBe(false);
  expect(hand().z).toBeGreaterThan(rest.z + 0.15);
  expect(new Box3().setFromObject(m.root, true).min.y).toBeCloseTo(0, 2);
  m.pose!(idle);
  expect(hand().distanceTo(rest)).toBeLessThan(0.00001);
  m.dispose();
});
