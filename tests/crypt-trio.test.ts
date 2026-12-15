import { afterAll, expect, it } from 'vitest';
import { Box3, Vector3 } from 'three';
import { disposeShared } from '../src/three/resources';
import { buildUnitModel } from '../src/three/units/models';

afterAll(() => disposeShared());
const idle = { time: 0, dt: 0, cast: 0, strike: 0, windingUp: false, bloodied: false };

it.each([
  ['cyclops', 'e_cyclops_gaze', 'gaze'],
  ['drowned_templar', 'e_tide_cleave', 'rime'],
  ['sanguine_priest', 'e_blood_mend', 'benediction'],
  ['sanguine_priest', 'e_crimson_bolt', 'bolt'],
])('%s shows %s only on the active caster', (id, abilityId, name) => {
  const caster = buildUnitModel(id);
  const other = buildUnitModel(id);
  const effect = caster.root.getObjectByName(name)!;
  expect(effect.visible).toBe(false);
  caster.pose!({ ...idle, abilityId, cast: 1 });
  expect(effect.visible).toBe(true);
  expect(other.root.getObjectByName(name)!.visible).toBe(false);
  if (id === 'sanguine_priest') {
    expect(caster.root.getObjectByName(name === 'bolt' ? 'benediction' : 'bolt')!.visible).toBe(false);
  }
  caster.pose!(idle);
  expect(effect.visible).toBe(false);
  caster.dispose();
  other.dispose();
});

it('lifts the Cyclops foot for Tremor Stomp and plants it at impact', () => {
  const m = buildUnitModel('cyclops');
  const foot = m.root.getObjectByName('foot1')!;
  const rest = foot.position.y;
  const stomp = { ...idle, abilityId: 'e_tremor_stomp', cast: 1 };
  m.pose!(stomp);
  expect(foot.position.y).toBeGreaterThan(rest + 0.2);
  expect(m.root.getObjectByName('gaze')!.visible).toBe(false);
  m.pose!({ ...stomp, strike: 1 });
  expect(foot.position.y).toBeCloseTo(rest);
  m.dispose();
});

it.each([
  ['cyclops', 'e_club_sweep'],
  ['drowned_templar', 'e_tide_cleave'],
  ['sanguine_priest', 'e_crimson_bolt'],
])('%s advances the attack anchor for %s and recovers', (id, abilityId) => {
  const m = buildUnitModel(id);
  const hand = () => m.anchors.hand.getWorldPosition(new Vector3());
  const rest = hand();
  m.pose!({ ...idle, cast: 0.6, strike: 1, abilityId });
  expect(hand().z).toBeGreaterThan(rest.z + 0.1);
  expect(new Box3().setFromObject(m.root, true).min.y).toBeCloseTo(0, 2);
  m.pose!(idle);
  expect(hand().distanceTo(rest)).toBeLessThan(0.00001);
  m.dispose();
});
