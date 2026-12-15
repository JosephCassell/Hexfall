import { afterAll, expect, it } from 'vitest';
import { Box3, Vector3 } from 'three';
import { disposeShared } from '../src/three/resources';
import { buildUnitModel } from '../src/three/units/models';

afterAll(() => disposeShared());
const idle = { time: 0, dt: 0, cast: 0, strike: 0, windingUp: false, bloodied: false };

it('raises the arbalest and hides the quarrel at projectile release', () => {
  const m = buildUnitModel('siege_arbalest');
  const bolt = m.root.getObjectByName('quarrel')!;
  const hand = () => m.anchors.hand.getWorldPosition(new Vector3());
  const rest = hand();
  m.pose!({ ...idle, shotProgress: 0.34 });
  expect(bolt.visible).toBe(true);
  expect(hand().y).toBeGreaterThan(rest.y + 0.2);
  m.pose!({ ...idle, shotProgress: 0.35 });
  expect(bolt.visible).toBe(false);
  m.pose!(idle);
  expect(bolt.visible).toBe(true);
  expect(hand().distanceTo(rest)).toBeLessThan(0.00001);
  m.dispose();
});

it.each([
  ['lantern_wraith', 'e_soul_glare', 'glare', 'soulBolt'],
  ['lantern_wraith', 'e_wraith_bolt', 'soulBolt', 'glare'],
  ['void_vanguard', 'e_void_cleave', 'rift', 'ward'],
  ['void_vanguard', 'e_abyssal_bulwark', 'ward', 'rift'],
])('keeps %s effects local during %s', (id, abilityId, active, inactive) => {
  const m = buildUnitModel(id);
  const other = buildUnitModel(id);
  const effect = m.root.getObjectByName(active)!;
  m.pose!({ ...idle, abilityId, cast: 1 });
  expect(effect.visible).toBe(true);
  expect(m.root.getObjectByName(inactive)!.visible).toBe(false);
  expect(other.root.getObjectByName(active)!.visible).toBe(false);
  m.pose!(idle);
  expect(effect.visible).toBe(false);
  m.dispose();
  other.dispose();
});

it('braces the Vanguard shield without sinking through the tile', () => {
  const m = buildUnitModel('void_vanguard');
  const shield = m.root.getObjectByName('bulwark')!;
  const rest = shield.position.clone();
  m.pose!({ ...idle, abilityId: 'e_abyssal_bulwark', cast: 1 });
  expect(shield.position.x).toBeLessThan(rest.x - 0.1);
  expect(new Box3().setFromObject(m.root, true).min.y).toBeCloseTo(0, 2);
  m.pose!({ ...idle, shielded: true });
  expect(m.root.getObjectByName('ward')!.visible).toBe(true);
  m.pose!({ ...idle, shielded: false });
  expect(shield.position.distanceTo(rest)).toBeLessThan(0.00001);
  m.dispose();
});
