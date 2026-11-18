import { describe, expect, it } from 'vitest';
import { arc, easeInOutSine, easeOutBack, easeOutCubic, lunge, moveSeconds, progress, shake } from '../src/three/units/motion';

describe('motion curves', () => {
  it('eases start at 0 and end at 1', () => {
    for (const f of [easeOutCubic, easeInOutSine, easeOutBack]) {
      expect(f(0)).toBeCloseTo(0, 9);
      expect(f(1)).toBeCloseTo(1, 9);
    }
    expect(easeOutCubic(-1)).toBe(0);
    expect(easeOutCubic(2)).toBe(1);
  });

  it('arcs and lunges return to rest', () => {
    expect(arc(0)).toBeCloseTo(0, 9);
    expect(arc(0.5)).toBeCloseTo(1, 9);
    expect(arc(1)).toBeCloseTo(0, 9);
    expect(lunge(0)).toBeCloseTo(0, 9);
    expect(lunge(0.3)).toBeCloseTo(1, 9);
    expect(lunge(1)).toBeCloseTo(0, 9);
    expect(Math.abs(shake(1))).toBeCloseTo(0, 9);
  });

  it('scales move durations with playback speed and distance', () => {
    expect(moveSeconds('walk', 1, 1)).toBeCloseTo(0.17, 9);
    expect(moveSeconds('walk', 1, 2)).toBeCloseTo(0.085, 9);
    expect(moveSeconds('push', 1, 1)).toBeCloseTo(0.13, 9);
    expect(moveSeconds('walk', 10, 1)).toBeCloseTo(0.51, 9);
    expect(moveSeconds('teleport', 3, 1)).toBe(0);
  });

  it('reports progress only while an effect is running', () => {
    expect(progress(1, null, 1)).toBeNull();
    expect(progress(1, 1, 0)).toBeNull();
    expect(progress(1.5, 1, 1)).toBeCloseTo(0.5, 9);
    expect(progress(2.5, 1, 1)).toBeNull();
    expect(progress(0.5, 1, 1)).toBeNull();
  });
});
