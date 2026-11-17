import { axialToPixel, HEX_DIRECTIONS, type Hex, type Point } from '../engine/hex';
import type { ProjectileKind, VfxKind } from '../engine/types';

export const HEX_SIZE = 44;

export function toPixel(h: Hex): Point {
  return axialToPixel(h, HEX_SIZE);
}

/** Screen angle in degrees (0 = east, clockwise because SVG y points down) of a facing direction. */
export function facingAngle(dir: number): number {
  const p = axialToPixel(HEX_DIRECTIONS[((dir % 6) + 6) % 6], 1);
  return (Math.atan2(p.y, p.x) * 180) / Math.PI;
}

export const VFX_COLORS: Record<VfxKind, string> = {
  slash: '#f8fafc',
  smash: '#fbbf24',
  pulse: '#a5b4fc',
  fire: '#fb923c',
  frost: '#67e8f9',
  holy: '#fde68a',
  shadow: '#a78bfa',
  arcane: '#c084fc',
  heal: '#4ade80',
  poison: '#a3e635',
  void: '#d946ef',
  lightning: '#93c5fd',
  none: '#ffffff',
};

export const PROJECTILE_COLORS: Record<ProjectileKind, string> = {
  arrow: '#e2e8f0',
  fireball: '#fb923c',
  frost: '#67e8f9',
  lightning: '#bfdbfe',
  holy: '#fde68a',
  dagger: '#cbd5e1',
  shadow: '#a78bfa',
  void: '#d946ef',
  bone: '#e7e5e4',
  hook: '#94a3b8',
};
