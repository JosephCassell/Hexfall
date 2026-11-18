/** Vampire: tall pale noble, high-collared crimson-lined cloak, slicked hair, clawed hand raised. */

import * as THREE from 'three';
import { anchor, ANCHOR_HAND, ANCHOR_HEAD, geo, mat, mirrored, node, PAL, part, type ModelSpec } from '../kit';
import { eyes } from './common';

export function vampire(color: string): ModelSpec {
  const root = new THREE.Group();
  const skin = mat('#e7e1ea', { roughness: 0.5 });
  const coat = mat('#18131c', { roughness: 0.6 });
  const lining = mat(color, { roughness: 0.55, doubleSide: true });
  const cloak = mat('#0f0b12', { roughness: 0.7, doubleSide: true });

  mirrored((s) => {
    part(root, geo.box(0.08, 0.05, 0.17), coat, [s * 0.085, 0.025, 0.03]);
    part(root, geo.cyl(0.05, 0.045, 0.5, 8), coat, [s * 0.085, 0.29, 0]);
  });
  part(root, geo.lathe([[0.1, 0.52], [0.16, 0.6], [0.18, 0.86], [0.2, 1.02], [0.08, 1.08]], 12), coat);
  part(root, geo.box(0.05, 0.3, 0.02), lining, [0, 0.82, 0.17]);
  // Cloak with a tall flared collar.
  part(root, geo.cape(0.56, 0.95, 0.14, 1.5, 0.06), cloak, [0, 1.04, -0.15]);
  part(root, geo.cape(0.5, 0.88, 0.12, 1.45, 0), lining, [0, 1.02, -0.13]);
  mirrored((s) => part(root, geo.slab([[0, 0], [0.16, 0.02], [0.2, 0.22], [0.04, 0.12]], 0.01), lining, [s * 0.06, 1.04, -0.06], [0.3, s * -0.6, 0], [s, 1, 1]));
  // Head: sharp features, widow's peak.
  part(root, geo.sphere(0.105, 14, 10), skin, [0, 1.2, 0.01], [0, 0, 0], [0.88, 1.08, 1]);
  part(root, geo.dome(0.11, 12, 6), mat('#111014'), [0, 1.23, -0.01], [-0.25, 0, 0]);
  mirrored((s) => part(root, geo.cone(0.02, 0.07, 4), skin, [s * 0.1, 1.24, -0.01], [0, 0, s * -1.2]));
  eyes(root, [0, 1.21, 0.1], color, 0.037, 0.016);
  mirrored((s) => part(root, geo.cone(0.006, 0.03, 3), mat(PAL.white), [s * 0.016, 1.13, 0.095], [Math.PI, 0, 0]));
  // Left arm at its side, right clawed hand raised to strike.
  part(root, geo.cyl(0.04, 0.034, 0.5, 8), coat, [0.21, 0.8, 0.02], [0, 0, 0.12]);
  const arm = node(root, 'weapon', [-0.21, 1.02, 0.02], [-1.0, 0, -0.2]);
  part(arm, geo.cyl(0.04, 0.034, 0.44, 8), coat, [0, -0.22, 0]);
  part(arm, geo.sphere(0.04, 8, 6), skin, [0, -0.46, 0]);
  for (let i = -1; i <= 1; i++) part(arm, geo.cone(0.009, 0.08, 4), skin, [i * 0.018, -0.52, 0.01], [Math.PI, 0, 0]);
  anchor(arm, ANCHOR_HAND, [0, -0.5, 0]);
  anchor(root, ANCHOR_HEAD, [0, 1.34, 0]);
  return { root, height: 1.34, radius: 0.3 };
}
