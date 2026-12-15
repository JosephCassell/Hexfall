import { afterAll, expect, it } from 'vitest';
import { archerMoveHint } from '../src/components/combat/ArcherStatus';
import { hex } from '../src/engine/hex';
import { disposeShared } from '../src/three/resources';
import { buildUnitModel } from '../src/three/units/models';
import { makeUnit } from './helpers';

afterAll(() => disposeShared());

it('previews movement cost separately from Steady protection', () => {
  const unit = makeUnit('a', 'archer', hex(0, 0), { prep: 1, steady: true, passives: [{ kind: 'steadyMove' }] });
  expect(archerMoveHint(unit)).toBe('Your next move costs 1 Prep (0 AP). You keep Steady.');
  unit.steadyMoveUsed = true;
  unit.prep = 0;
  expect(archerMoveHint(unit)).toBe('Your next move costs 1 AP. You lose Steady.');
  unit.steady = false;
  unit.freeMoves = 1;
  expect(archerMoveHint(unit)).toBe('Your next move costs 0 AP. You remain unsteady.');
});

it('releases and resets the arrow and holds the last settled Archer indicators during playback', () => {
  const a = buildUnitModel('archer');
  const b = buildUnitModel('archer');
  const joint = (name: string) => a.root.getObjectByName(name)!;
  const idle = { time: 0, dt: 0, cast: 0, strike: 0, bloodied: false, windingUp: false };
  const rest = joint('weapon').position.clone();
  a.pose!({ ...idle, archer: { prepared: false, steady: true } });
  a.pose!({ ...idle, cast: .9, shotProgress: .34 });
  expect(joint('weapon').position.y).toBeGreaterThan(rest.y + .15);
  expect(joint('shaft').visible).toBe(true);
  a.pose!({ ...idle, cast: 1, shotProgress: .45 });
  expect(joint('shaft').visible).toBe(false);
  expect(joint('prep').visible).toBe(false);
  expect(joint('steady').visible).toBe(true);
  expect(b.root.getObjectByName('shaft')!.visible).toBe(true);
  expect(b.root.getObjectByName('prep')!.visible).toBe(true);
  a.pose!({ ...idle, archer: { prepared: true, steady: false } });
  expect(joint('shaft').visible).toBe(true);
  expect(joint('weapon').position.equals(rest)).toBe(true);
  expect(joint('prep').visible).toBe(true);
  expect(joint('steady').visible).toBe(false);
  a.dispose();
  b.dispose();
});
