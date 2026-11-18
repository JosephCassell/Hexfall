/** Cinder Bloat: a grotesquely swollen corpse, glowing ember boils and cracks, stubby legs and one heavy fist. */

import * as THREE from 'three';
import { anchor, ANCHOR_HAND, ANCHOR_HEAD, geo, glow, idle, mat, mirrored, node, part, type ModelSpec } from '../kit';
import { eyes } from './common';

export function bloater(color: string): ModelSpec {
  const root = new THREE.Group();
  const flesh = mat(color, { roughness: 0.85, flat: true });
  const dark = mat('#4d4a1c', { roughness: 0.9, flat: true });
  const ember = glow('#fb923c', 2.6);

  mirrored((s) => {
    part(root, geo.box(0.12, 0.06, 0.18), dark, [s * 0.15, 0.03, 0.03]);
    part(root, geo.cyl(0.08, 0.07, 0.22, 7), flesh, [s * 0.15, 0.15, 0]);
  });
  // Swollen gut that gently heaves.
  const gut = idle(node(root, 'gut', [0, 0.5, 0.02]), { bob: 0.015, bobSpeed: 1.6 });
  part(gut, geo.sphere(0.34, 16, 12), flesh, [0, 0, 0], [0, 0, 0], [1, 0.95, 0.92]);
  const boils: [number, number, number][] = [
    [0.14, 0.12, 0.27],
    [-0.18, 0.02, 0.26],
    [0.05, -0.14, 0.3],
    [0.26, -0.04, 0.12],
    [-0.24, 0.16, 0.1],
    [-0.04, 0.22, 0.22],
  ];
  for (const [x, y, z] of boils) part(gut, geo.sphere(0.045, 8, 6), ember, [x, y, z]);
  part(gut, geo.torus(0.33, 0.012, Math.PI * 0.8, 16, 4), ember, [0, 0.02, 0.02], [0.2, 0, 0.6]);
  // Small head sunk into the shoulders.
  part(root, geo.sphere(0.11, 12, 9), flesh, [0, 0.9, 0.06], [0, 0, 0], [1, 0.9, 1]);
  part(root, geo.box(0.1, 0.035, 0.05), mat('#2a0f05'), [0, 0.86, 0.15]);
  eyes(root, [0, 0.92, 0.15], '#fde047', 0.04, 0.017);
  // Arms: the left a stub, the right a heavy club fist.
  part(root, geo.cyl(0.06, 0.05, 0.26, 7), flesh, [0.36, 0.6, 0.06], [0, 0, 0.5]);
  const arm = node(root, 'weapon', [-0.34, 0.74, 0.04], [-0.3, 0, -0.35]);
  part(arm, geo.cyl(0.065, 0.055, 0.34, 7), flesh, [0, -0.17, 0]);
  part(arm, geo.sphere(0.1, 10, 8), dark, [0, -0.38, 0]);
  anchor(arm, ANCHOR_HAND, [0, -0.42, 0]);
  anchor(root, ANCHOR_HEAD, [0, 1.02, 0]);
  return { root, height: 1.02, radius: 0.4 };
}
