import { afterAll, expect, it } from 'vitest';
import { Vector3 } from 'three';
import { disposeShared } from '../src/three/resources';
import { buildUnitModel } from '../src/three/units/models';

afterAll(() => disposeShared());
const idle = { time: 0, dt: 0, cast: 0, strike: 0, windingUp: false, bloodied: false };

it.each([
  ['rift_stalker', 'e_rift_bolt', 'rift'],
  ['abyssal_evoker', 'e_singularity_pull', 'gravity'],
  ['abyssal_evoker', 'e_abyssal_bolt', 'abyssalBolt'],
])('isolates %s effects during %s and clears them at rest', (id, abilityId, name) => {
  const m = buildUnitModel(id);
  const other = buildUnitModel(id);
  const effect = m.root.getObjectByName(name)!;
  m.pose!({ ...idle, abilityId, cast: 1 });
  expect(effect.visible).toBe(true);
  expect(other.root.getObjectByName(name)!.visible).toBe(false);
  if (id === 'abyssal_evoker') {
    expect(m.root.getObjectByName(name === 'gravity' ? 'abyssalBolt' : 'gravity')!.visible).toBe(false);
  }
  m.pose!(idle);
  expect(effect.visible).toBe(false);
  m.dispose();
  other.dispose();
});

it('reaches forward for Stalker Fang without opening a rift', () => {
  const m = buildUnitModel('rift_stalker');
  const hand = () => m.anchors.hand.getWorldPosition(new Vector3());
  const rest = hand();
  m.pose!({ ...idle, abilityId: 'e_stalker_fang', cast: 0.48, strike: 1 });
  expect(m.root.getObjectByName('rift')!.visible).toBe(false);
  expect(hand().z).toBeGreaterThan(rest.z + 0.1);
  m.pose!(idle);
  expect(hand().distanceTo(rest)).toBeLessThan(0.00001);
  m.dispose();
});

it('keeps the Marksman string attached through draw, release and recovery', () => {
  const m = buildUnitModel('starshard_archer');
  const arrow = m.root.getObjectByName('starlight')!;
  const draw = m.root.getObjectByName('draw')!;
  for (const shotProgress of [0, 0.34, 0.35, 0.43, 0.7, 1]) {
    m.pose!({ ...idle, shotProgress });
    expect(arrow.visible).toBe(shotProgress < 0.35);
    for (const s of [-1, 1]) {
      const cord = m.root.getObjectByName('cord' + s)!;
      expect(cord.position.distanceTo(draw.position)).toBeLessThan(0.00001);
      cord.updateMatrix();
      const tip = new Vector3(0, 1, 0).applyMatrix4(cord.matrix);
      expect(tip.distanceTo(new Vector3(0, s * 0.481, -0.189))).toBeLessThan(0.00001);
    }
  }
  m.pose!(idle);
  expect(arrow.visible).toBe(true);
  m.dispose();
});
