/** Pure easing/animation curves for unit motion (all take normalised time t in [0, 1]). */

import type { UnitMotion } from '../../store/gameStore';

export const clamp01 = (t: number) => (t < 0 ? 0 : t > 1 ? 1 : t);
export const easeOutCubic = (t: number) => 1 - (1 - clamp01(t)) ** 3;
export const easeInOutSine = (t: number) => -(Math.cos(Math.PI * clamp01(t)) - 1) / 2;
export const easeOutBack = (t: number) => {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  const x = clamp01(t) - 1;
  return 1 + c3 * x ** 3 + c1 * x ** 2;
};

/** 0 → 1 → 0 arc (footstep hop, swing, pulse). */
export const arc = (t: number) => Math.sin(Math.PI * clamp01(t));

/** Lunge: snap forward to full reach by 30% of the way, then ease back. */
export const lunge = (t: number) => {
  const x = clamp01(t);
  return x < 0.3 ? easeOutCubic(x / 0.3) : 1 - easeInOutSine((x - 0.3) / 0.7);
};

/** Decaying shake in [-1, 1] for hit recoil. */
export const shake = (t: number, freq = 46) => Math.sin(clamp01(t) * freq) * (1 - clamp01(t));

/** Base seconds per hex at 1× speed (matches playback's MOVE_STEP / PUSH delays). */
export const STEP_SECONDS: Record<UnitMotion, number> = { walk: 0.17, push: 0.13, teleport: 0 };

/** Seconds to cover `hexes` hexes (multi-hex jumps such as undo/deploy are capped so they stay snappy). */
export function moveSeconds(kind: UnitMotion, hexes: number, speed: number): number {
  return (STEP_SECONDS[kind] * Math.min(3, Math.max(1, hexes))) / Math.max(1, speed);
}

/** Timed one-shot effect: progress in [0, 1], or null when idle / finished. */
export function progress(now: number, start: number | null, duration: number): number | null {
  if (start === null || duration <= 0) return null;
  const t = (now - start) / duration;
  return t >= 0 && t < 1 ? t : null;
}
