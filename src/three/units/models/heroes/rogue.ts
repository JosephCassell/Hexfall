/** Rogue: crouched, hooded and masked, leather harness, ragged cape, a dagger in each hand. */

import * as THREE from 'three';
import { anchor, ANCHOR_HAND, ANCHOR_HEAD, geo, glow, group, mat, metal, mirrored, node, PAL, part, type ModelSpec } from '../kit';

function dagger(p: THREE.Object3D, accent: string): void {
  part(p, geo.slab([[-0.024, 0], [0.024, 0], [0.018, 0.2], [0, 0.27], [-0.008, 0.2]], 0.01, 0.003), metal('#d7dde6'), [0, 0.04, 0]);
  part(p, geo.box(0.1, 0.022, 0.03), mat(accent, { metalness: 0.5 }), [0, 0.035, 0]);
  part(p, geo.cyl(0.016, 0.016, 0.08, 6), mat(PAL.darkLeather), [0, -0.01, 0]);
}

export function rogue(color: string, accent: string): ModelSpec {
  const root = new THREE.Group();
  const leather = mat('#2a2018', { roughness: 0.75 });
  const cloth = mat('#161a22', { roughness: 0.95, doubleSide: true });
  const team = mat(color, { roughness: 0.8 });

  // Bent legs in soft boots.
  mirrored((s) => {
    part(root, geo.box(0.1, 0.06, 0.19), leather, [s * 0.12, 0.03, 0.04]);
    part(root, geo.cyl(0.06, 0.055, 0.22, 8), leather, [s * 0.12, 0.14, -0.02], [-0.35, 0, 0]);
    part(root, geo.cyl(0.07, 0.062, 0.2, 8), mat('#1f2430'), [s * 0.11, 0.33, 0.03], [0.55, 0, 0]);
  });
  // Torso leans forward.
  const body = group(root, [0, 0.4, 0], [0.22, 0, 0]);
  part(body, geo.lathe([[0, 0], [0.15, 0], [0.18, 0.12], [0.17, 0.3], [0.12, 0.4], [0, 0.41]], 14), leather, [0, 0, 0], [0, 0, 0], [1, 1, 0.82]);
  part(body, geo.torus(0.165, 0.02, Math.PI * 2, 16), mat(PAL.darkLeather), [0, 0.05, 0], [Math.PI / 2, 0, 0], [1, 0.82, 1]);
  part(body, geo.box(0.03, 0.4, 0.02), mat(PAL.darkLeather), [0, 0.22, 0.14], [0, 0, 0.6]);
  part(body, geo.box(0.07, 0.07, 0.05), mat(PAL.leather), [0.13, 0.04, 0.09]);
  part(body, geo.box(0.07, 0.07, 0.05), mat(PAL.leather), [-0.15, 0.04, 0.06]);
  // Scarf with a trailing tail, hood, mask and sharp eyes.
  part(body, geo.torus(0.11, 0.04, Math.PI * 2, 16), team, [0, 0.4, 0], [Math.PI / 2, 0, 0]);
  part(body, geo.box(0.07, 0.26, 0.02), team, [0.05, 0.3, -0.14], [0.35, 0, 0.15]);
  part(body, geo.sphere(0.11, 14, 10), mat(PAL.skin), [0, 0.52, 0.02]);
  part(body, geo.box(0.2, 0.08, 0.1), mat('#111318'), [0, 0.48, 0.08]);
  mirrored((s) => part(body, geo.sphere(0.014, 6, 4), glow(accent, 1.6), [s * 0.04, 0.545, 0.12]));
  part(body, geo.dome(0.15, 16, 10), cloth, [0, 0.52, -0.03], [-0.4, 0, 0], [1, 1.2, 1.1]);
  part(body, geo.cone(0.08, 0.2, 8), cloth, [0, 0.62, -0.15], [-1.3, 0, 0]);
  part(body, geo.cape(0.4, 0.62, 0.22, 1.35, 0.05), mat('#4c0519', { roughness: 0.9, doubleSide: true }), [0, 0.42, -0.14], [-0.1, 0, 0]);
  // Arms reaching forward.
  mirrored((s) => {
    part(body, geo.cyl(0.05, 0.045, 0.3, 8), mat('#1f2430'), [s * 0.19, 0.25, 0.08], [-1.1, 0, s * 0.2]);
    part(body, geo.sphere(0.045, 8, 6), mat(PAL.darkLeather), [s * 0.22, 0.17, 0.22]);
  });

  // Daggers: right hand forward grip (the "weapon" node), left reverse grip.
  const main = node(root, 'weapon', [-0.24, 0.55, 0.34], [1.25, 0, 0]);
  dagger(main, accent);
  anchor(main, ANCHOR_HAND, [0, 0.2, 0]);
  const off = group(root, [0.24, 0.5, 0.3], [-1.6, 0, 0]);
  dagger(off, accent);

  anchor(root, ANCHOR_HEAD, [0, 1.05, 0]);
  return { root, height: 1.05, radius: 0.33 };
}
