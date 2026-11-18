/** Undead body parts shared by enemy models. Facing +z; the right side is -x. */

import type * as THREE from 'three';
import { geo, glow, group, mat, mirrored, part, type Vec3 } from '../kit';

export function eyes(p: THREE.Object3D, pos: Vec3, color: string, spread = 0.045, r = 0.022): void {
  mirrored((s) => part(p, geo.sphere(r, 8, 6), glow(color, 3.2), [pos[0] + s * spread, pos[1], pos[2]]));
}

/** Skull: cranium, cheekbones, dark sockets with glowing eyes, separate jaw. */
export function skull(p: THREE.Object3D, pos: Vec3, r: number, boneColor: string, eyeColor: string): void {
  const bone = mat(boneColor, { roughness: 0.6 });
  const [x, y, z] = pos;
  part(p, geo.sphere(r, 14, 10), bone, [x, y, z], [0, 0, 0], [0.92, 1, 1.05]);
  part(p, geo.box(r * 1.3, r * 0.45, r * 0.9), bone, [x, y - r * 0.62, z + r * 0.25]);
  part(p, geo.box(r * 1.1, r * 0.18, r * 0.75), bone, [x, y - r * 0.98, z + r * 0.3], [0.15, 0, 0]);
  mirrored((s) => part(p, geo.sphere(r * 0.26, 8, 6), mat('#050308'), [x + s * r * 0.38, y - r * 0.08, z + r * 0.8]));
  eyes(p, [x, y - r * 0.08, z + r * 0.92], eyeColor, r * 0.38, r * 0.12);
  part(p, geo.cone(r * 0.12, r * 0.22, 3), mat('#050308'), [x, y - r * 0.4, z + r * 0.97], [-Math.PI / 2, 0, 0]);
}

/** Ribcage of stacked, shrinking ribs with a sternum. */
export function ribcage(p: THREE.Object3D, pos: Vec3, r: number, n: number, boneColor: string): void {
  const bone = mat(boneColor, { roughness: 0.6 });
  for (let i = 0; i < n; i++) {
    const rr = r * (1 - Math.abs(i - n * 0.4) * 0.12);
    part(p, geo.torus(rr, r * 0.09, Math.PI * 1.55, 14, 5), bone, [pos[0], pos[1] + i * r * 0.55, pos[2]], [Math.PI / 2, 0, Math.PI * 0.72], [1, 0.8, 1]);
  }
  part(p, geo.box(r * 0.18, r * 0.55 * n, r * 0.15), bone, [pos[0], pos[1] + r * 0.27 * (n - 1), pos[2] + r * 0.78]);
}

/** Vertebrae from `from` upward. */
export function spine(p: THREE.Object3D, from: Vec3, count: number, step: number, boneColor: string, r = 0.035): void {
  const bone = mat(boneColor, { roughness: 0.6 });
  for (let i = 0; i < count; i++) part(p, geo.cyl(r, r * 1.1, step * 0.7, 6), bone, [from[0], from[1] + i * step, from[2]]);
}

/** A bony limb: two segments with a knob joint. */
export function limb(p: THREE.Object3D, from: Vec3, rot: Vec3, len: number, r: number, boneColor: string): THREE.Object3D {
  const bone = mat(boneColor, { roughness: 0.6 });
  const g = group(p, from, rot);
  part(g, geo.cyl(r, r * 0.85, len * 0.5, 6), bone, [0, -len * 0.25, 0]);
  part(g, geo.sphere(r * 1.25, 6, 5), bone, [0, -len * 0.5, 0]);
  part(g, geo.cyl(r * 0.85, r * 0.7, len * 0.5, 6), bone, [0, -len * 0.75, 0]);
  return g;
}
