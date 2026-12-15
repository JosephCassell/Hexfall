import { afterAll, expect, it } from 'vitest';
import { Vector3 } from 'three';
import { disposeShared } from '../src/three/resources';
import { buildUnitModel } from '../src/three/units/models';

afterAll(() => disposeShared());

const idle = { time: 0, dt: 0, cast: 0, strike: 0, windingUp: false, bloodied: false };

it.each(['ash_initiate', 'vampire', 'shade'])('%s moves its attack anchor independently and recovers', (id) => {
  const a = buildUnitModel(id),
    b = buildUnitModel(id);
  const hand = () => a.anchors.hand.getWorldPosition(new Vector3());
  const rest = hand();
  a.pose!({ ...idle, cast: 1 });
  const windup = hand();
  expect(windup.distanceTo(rest)).toBeGreaterThan(0.1);
  a.pose!({ ...idle, cast: 0.48, strike: 1 });
  if (id !== 'ash_initiate') expect(hand().z).toBeGreaterThan(rest.z + 0.12);
  expect(b.anchors.hand.getWorldPosition(new Vector3()).distanceTo(rest)).toBeLessThan(0.00001);
  a.pose!(idle);
  expect(hand().distanceTo(rest)).toBeLessThan(0.00001);
  a.dispose();
  b.dispose();
});

it('launches the palm flame at release while the brazier remains lit', () => {
  const unit = buildUnitModel('ash_initiate');
  const ember = unit.root.getObjectByName('cinder')!;
  unit.pose!({ ...idle, cast: 0.89, shotProgress: 0.35 });
  expect(ember.scale.y).toBeGreaterThan(1.5);
  unit.pose!({ ...idle, cast: 1, shotProgress: 0.48 });
  expect(ember.scale.y).toBeLessThan(0.02);
  expect(unit.root.getObjectByName('pyre')!.scale.y).toBeGreaterThan(1);
  unit.pose!(idle);
  expect(ember.scale.y).toBe(1);
  unit.dispose();
});

it('displays the bloodshield only while the vampire has shield', () => {
  const unit = buildUnitModel('vampire');
  const shield = unit.root.getObjectByName('bloodshield')!;
  expect(shield.visible).toBe(false);
  unit.pose!({ ...idle, shielded: true });
  expect(shield.visible).toBe(true);
  unit.pose!({ ...idle, shielded: false });
  expect(shield.visible).toBe(false);
  unit.dispose();
});

it('keeps the last settled veil during playback and restores it when resistance returns', () => {
  const unit = buildUnitModel('shade');
  const veil = unit.root.getObjectByName('shadowVeil')!;
  expect(veil.visible).toBe(true);
  unit.pose!({ ...idle, veilPierced: true });
  unit.pose!({ ...idle, cast: 1, veilPierced: undefined });
  expect(veil.visible).toBe(false);
  unit.pose!({ ...idle, veilPierced: false });
  expect(veil.visible).toBe(true);
  unit.dispose();
});
