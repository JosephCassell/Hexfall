/** Shared visual constants and the single hex → 3D-world mapping used by the board. */

import { axialToPixel, HEX_DIRECTIONS, type Hex } from '../engine/hex';
import type { EdgeKind, ProjectileKind, Terrain, VfxKind } from '../engine/types';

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

// ------------------------------------------------------------------ 3D world mapping
// The 3D board lives on a y-up plane: engine (q, r) -> axialToPixel(h, 1) -> world (x, z).
// One world unit is one hex circumradius. These helpers are the only hex -> world mapping.

/** World units per hex circumradius. */
export const TILE = 1;

export interface WorldXZ {
  x: number;
  z: number;
}

export function hexToWorld(h: Hex): WorldXZ {
  const p = axialToPixel(h, TILE);
  return { x: p.x, z: p.y };
}

/** Rotation about +y (radians) that turns a model's local +z toward facing direction `dir` (0–5). */
export function facingYaw(dir: number): number {
  const p = axialToPixel(HEX_DIRECTIONS[((dir % 6) + 6) % 6], 1);
  return Math.atan2(p.x, p.y);
}

/** Small deterministic per-hex value in [0, 1) for visual variety (never gameplay). */
export function hexNoise(h: Hex): number {
  let n = Math.imul(h.q | 0, 374761393) ^ Math.imul(h.r | 0, 668265263);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}

/** Height of the walkable top of a floor tile. */
export const FLOOR_Y = 0;
/** Lava sits recessed below the floor; overlays and units rest at this height on it. */
export const LAVA_Y = -0.12;

/** World y of a tile's top surface, where units stand and overlay decals are drawn. Pits use their rim. */
export function tileTopY(terrain: Terrain, h: Hex): number {
  if (terrain === 'lava') return LAVA_Y;
  if (terrain === 'pit') return FLOOR_Y;
  return FLOOR_Y + hexNoise(h) * 0.07;
}

export const EDGE_WALL_HEIGHT = 0.75;

/** Base y of a masonry edge wall block (slightly varied per hex). */
export function edgeWallBaseY(h: Hex): number {
  return -0.05 - hexNoise(h) * 0.12;
}

/** World y of an edge hex's top surface (top of wall block, or rim of chasm). */
export function edgeTopY(kind: EdgeKind, h: Hex): number {
  return kind === 'wall' ? edgeWallBaseY(h) + EDGE_WALL_HEIGHT : FLOOR_Y;
}
