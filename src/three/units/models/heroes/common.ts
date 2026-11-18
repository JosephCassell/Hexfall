/** Body parts shared by the hero models. Facing +z; the right side is -x. */

import type * as THREE from 'three';
import { geo, group, mat, mirrored, PAL, part, type Vec3 } from '../kit';

/** Head with eyes, brows and nose; returns nothing (merged later). */
export function face(p: THREE.Object3D, pos: Vec3, opts: { r?: number; skin?: string; eyes?: string; brow?: string } = {}): void {
  const r = opts.r ?? 0.115;
  const skin = mat(opts.skin ?? PAL.skin, { roughness: 0.65 });
  part(p, geo.sphere(r, 16, 12), skin, pos, [0, 0, 0], [0.95, 1.05, 1]);
  part(p, geo.cone(r * 0.16, r * 0.4, 6), skin, [pos[0], pos[1] - r * 0.1, pos[2] + r * 0.98], [Math.PI / 2, 0, 0]);
  mirrored((s) => {
    part(p, geo.sphere(r * 0.13, 8, 6), mat(opts.eyes ?? '#1f2937', { roughness: 0.2 }), [pos[0] + s * r * 0.36, pos[1] + r * 0.12, pos[2] + r * 0.86]);
    part(p, geo.box(r * 0.38, r * 0.09, r * 0.1), mat(opts.brow ?? '#4a3426'), [pos[0] + s * r * 0.36, pos[1] + r * 0.33, pos[2] + r * 0.87], [0, 0, s * 0.15]);
  });
}

/** Boot (foot + shaft) on each side. */
export function boots(p: THREE.Object3D, color: string, spread: number, height = 0.2): void {
  const m = mat(color, { roughness: 0.75 });
  mirrored((s) => {
    part(p, geo.box(0.11, 0.07, 0.2), m, [s * spread, 0.035, 0.03]);
    part(p, geo.cyl(0.07, 0.065, height, 10), m, [s * spread, height / 2 + 0.03, 0]);
  });
}

/** Upper legs/hips between boots and torso. */
export function legs(p: THREE.Object3D, color: string, spread: number, from: number, to: number): void {
  const m = mat(color, { roughness: 0.85 });
  mirrored((s) => part(p, geo.cyl(0.075, 0.068, to - from, 10), m, [s * spread, (from + to) / 2, 0]));
}

/**
 * An arm hanging from `shoulder`. `rot[0]` swings it forward (positive = toward +z), `rot[2]` raises it
 * sideways. Sleeve + forearm + hand.
 */
export function arm(p: THREE.Object3D, shoulder: Vec3, rot: Vec3, sleeve: string, forearm: string, skin: string = PAL.skin, len = 0.42): void {
  // A limb hanging along -y swings forward under a *negative* x rotation.
  const pivot = group(p, shoulder, [-rot[0], rot[1], rot[2]]);
  part(pivot, geo.cyl(0.06, 0.055, len * 0.5, 8), mat(sleeve, { roughness: 0.8 }), [0, -len * 0.25, 0]);
  part(pivot, geo.cyl(0.055, 0.048, len * 0.45, 8), mat(forearm, { roughness: 0.7 }), [0, -len * 0.72, 0]);
  part(pivot, geo.sphere(0.05, 8, 6), mat(skin), [0, -len, 0]);
}
