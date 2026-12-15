import { afterAll, expect, it } from 'vitest';
import { Vector3 } from 'three';
import { zealPreview } from '../src/components/combat/ClericZeal';
import { getAbility } from '../src/engine/data/abilities';
import { hex } from '../src/engine/hex';
import { disposeShared } from '../src/three/resources';
import { buildUnitModel } from '../src/three/units/models';
import { makeUnit } from './helpers';

afterAll(() => disposeShared());

it('reserves the required point for Mend and caps extra infusion at the remaining Zeal', () => {
  const c = makeUnit('c', 'cleric', hex(0, 0), { zeal: 5 });
  const mend = getAbility('c_mend');
  expect(zealPreview(c, mend, 0)).toMatchObject({ cost: 1, left: 4, heal: 0 });
  expect(zealPreview(c, mend, 2)).toMatchObject({ cost: 3, left: 2, heal: 4 });
  expect(zealPreview(c, mend, 9)).toMatchObject({ cost: 5, left: 0, heal: 8 });
  expect(zealPreview(c, getAbility('c_dawns_judgement'), 0)).toMatchObject({ cost: 5, left: 0 });
});

it('shows only available on-hit gains and includes bonus damage from gear', () => {
  const c = makeUnit('c', 'cleric', hex(0, 0), {
    zeal: 8, maxZeal: 8, passives: [{ kind: 'smiteZealBonus', amount: 1 }],
  });
  const smite = getAbility('c_smite');
  expect(zealPreview(c, smite, 0).gain).toBe(0);
  expect(zealPreview(c, smite, 8)).toMatchObject({ cost: 8, damage: 24, gain: 0 });
  c.zeal = 4;
  expect(zealPreview(c, smite, 0).gain).toBe(1);
  expect(zealPreview(c, smite, 2)).toMatchObject({ damage: 6, gain: 0 });
  expect(zealPreview(c, getAbility('c_zealous_strike'), 2)).toMatchObject({ damage: 6, gain: 1 });
});

it('animates casting and striking independently while retaining settled Zeal through playback', () => {
  const a = buildUnitModel('cleric');
  const b = buildUnitModel('cleric');
  const joint = (name: string) => a.root.getObjectByName(name)!;
  const idle = { time: 0, dt: 0, cast: 0, strike: 0, windingUp: false, bloodied: false };
  const position = () => a.anchors.hand.getWorldPosition(new Vector3());
  const rest = position();
  a.pose!({ ...idle, zeal: 1 });
  const charged = joint('radiance').scale.x;
  expect(joint('radiance').visible).toBe(true);
  expect(b.root.getObjectByName('radiance')!.visible).toBe(false);
  a.pose!({ ...idle, cast: 1 });
  expect(joint('prayer').visible).toBe(true);
  expect(b.root.getObjectByName('prayer')!.visible).toBe(false);
  a.pose!({ ...idle, strike: 1 });
  expect(position().z).toBeGreaterThan(rest.z + .2);
  a.pose!(idle);
  expect(position().distanceTo(rest)).toBeLessThan(.00001);
  expect(joint('prayer').visible).toBe(false);
  expect(joint('radiance').scale.x).toBe(charged);
  a.pose!({ ...idle, zeal: 0 });
  expect(joint('radiance').visible).toBe(false);
  a.dispose();
  b.dispose();
});
