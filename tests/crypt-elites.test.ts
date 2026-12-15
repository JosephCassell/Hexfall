import { afterAll, expect, it } from 'vitest';
import { Box3, Vector3 } from 'three';
import { disposeShared } from '../src/three/resources';
import { buildUnitModel } from '../src/three/units/models';

afterAll(() => disposeShared());
const idle = { time: 0, dt: 0, cast: 0, strike: 0, windingUp: false, bloodied: false };

it('keeps the last settled Empower effect during playback on the correct Slayer', () => {
  const a = buildUnitModel('spellbane'),
    b = buildUnitModel('spellbane');
  const aura = a.root.getObjectByName('purge')!;
  expect(aura.visible).toBe(false);
  a.pose!({ ...idle, empowered: true });
  a.pose!({ ...idle, cast: 1 });
  expect(aura.visible).toBe(true);
  expect(b.root.getObjectByName('purge')!.visible).toBe(false);
  a.pose!({ ...idle, empowered: false });
  expect(aura.visible).toBe(false);
  a.dispose();
  b.dispose();
});

it('separates Banshee Wail from Chilling Touch and clears both at rest', () => {
  const m = buildUnitModel('banshee');
  const effects = () => ['echo', 'chill'].map((name) => m.root.getObjectByName(name)!.visible);
  const jaw = m.root.getObjectByName('shriek')!;
  const rest = jaw.scale.y;
  m.pose!({ ...idle, abilityId: 'e_banshee_wail', cast: 1 });
  expect(effects()).toEqual([true, false]);
  expect(jaw.scale.y).toBeGreaterThan(rest + 0.4);
  m.pose!({ ...idle, abilityId: 'e_banshee_touch', cast: 0.48, strike: 1 });
  expect(effects()).toEqual([false, true]);
  m.pose!(idle);
  expect(effects()).toEqual([false, false]);
  expect(jaw.scale.y).toBe(rest);
  m.dispose();
});

it.each(['golem', 'spellbane'])('%s winds up and strikes forward without leaving the ground', (id) => {
  const m = buildUnitModel(id);
  const hand = () => m.anchors.hand.getWorldPosition(new Vector3());
  const floor = () => new Box3().setFromObject(m.root, true).min.y;
  const rest = hand();
  m.pose!({ ...idle, cast: 1 });
  expect(hand().y).toBeGreaterThan(rest.y + 0.21);
  expect(floor()).toBeCloseTo(0, 2);
  m.pose!({ ...idle, cast: 0.48, strike: 1 });
  expect(hand().z).toBeGreaterThan(rest.z + 0.15);
  expect(floor()).toBeCloseTo(0, 2);
  m.pose!(idle);
  expect(hand().distanceTo(rest)).toBeLessThan(0.00001);
  m.dispose();
});

it('keeps the golem core behind its carapace throughout the slam', () => {
  const m = buildUnitModel('golem');
  const core = m.root.getObjectByName('exposedCore')!;
  for (const strike of [0, 0.5, 1]) {
    m.pose!({ ...idle, cast: 0.6, strike });
    expect(core.getWorldPosition(new Vector3()).z).toBeLessThan(-0.2);
  }
  m.dispose();
});
