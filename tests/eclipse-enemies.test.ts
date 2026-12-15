import { afterAll, expect, it } from 'vitest';
import { Box3, Vector3 } from 'three';
import { disposeShared } from '../src/three/resources';
import { buildUnitModel } from '../src/three/units/models';

afterAll(() => disposeShared());
const idle = { time: 0, dt: 0, cast: 0, strike: 0, windingUp: false, bloodied: false };

it('separates the Nullifier Ray charge from a punch and keeps the core behind the chassis', () => {
  const m = buildUnitModel('null_automaton');
  const core = m.root.getObjectByName('exposedCore')!;
  const ray = m.root.getObjectByName('nullifier')!;
  const hand = () => m.anchors.hand.getWorldPosition(new Vector3());
  const rest = hand();
  m.pose!({ ...idle, abilityId: 'e_null_beam', cast: 1 });
  expect(ray.visible).toBe(true);
  expect(hand().distanceTo(rest)).toBeLessThan(0.00001);
  m.pose!({ ...idle, abilityId: 'e_automaton_fist', cast: 0.48, strike: 1 });
  expect(ray.visible).toBe(false);
  expect(hand().z).toBeGreaterThan(rest.z + 0.1);
  expect(core.getWorldPosition(new Vector3()).z).toBeLessThan(-0.2);
  m.dispose();
});

it('keeps one diagonal pair planted on each walking beat', () => {
  const m = buildUnitModel('null_automaton');
  for (const time of [0.2, 0.6]) {
    m.pose!({ ...idle, time, step: 1 });
    const feet = [-1, 1].map((s) => m.root.getObjectByName('axle' + s)!.position.y);
    expect(Math.min(...feet)).toBeCloseTo(0);
    expect(Math.max(...feet)).toBeGreaterThan(0.09);
  }
  m.dispose();
});

it('keeps Bloodshield local and clears it when the shield is lost', () => {
  const a = buildUnitModel('essence_devourer');
  const b = buildUnitModel('essence_devourer');
  a.pose!({ ...idle, shielded: true });
  expect(a.root.getObjectByName('ward')!.visible).toBe(true);
  expect(b.root.getObjectByName('ward')!.visible).toBe(false);
  a.pose!({ ...idle, shielded: false });
  expect(a.root.getObjectByName('ward')!.visible).toBe(false);
  a.dispose();
  b.dispose();
});

it('opens the Devourer jaws and lunges without touching the floor', () => {
  const m = buildUnitModel('essence_devourer');
  const hand = () => m.anchors.hand.getWorldPosition(new Vector3());
  const rest = hand();
  m.pose!({ ...idle, cast: 1 });
  expect(m.root.getObjectByName('weapon')!.scale.x).toBeGreaterThan(1.2);
  m.pose!({ ...idle, strike: 1 });
  expect(hand().z).toBeGreaterThan(rest.z + 0.15);
  expect(new Box3().setFromObject(m.root, true).min.y).toBeGreaterThan(0.1);
  m.dispose();
});

it('ignites both blades for Eclipse Slash and restores their idle pose', () => {
  const m = buildUnitModel('eclipsed_zealot');
  const blades = [-1, 1].map((s) => m.root.getObjectByName('blaze' + s)!);
  const hand = () => m.anchors.hand.getWorldPosition(new Vector3());
  const rest = hand();
  m.pose!({ ...idle, abilityId: 'e_zealot_frenzy', strike: 1 });
  expect(blades.every((blade) => blade.visible)).toBe(true);
  expect(hand().distanceTo(rest)).toBeGreaterThan(0.15);
  m.pose!(idle);
  expect(blades.some((blade) => blade.visible)).toBe(false);
  expect(hand().distanceTo(rest)).toBeLessThan(0.00001);
  m.dispose();
});
