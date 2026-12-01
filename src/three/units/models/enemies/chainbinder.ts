/** Chainbinder: sinister warlock with tattered robes and a spectral hook staff. */

import * as THREE from 'three';
import { anchor, ANCHOR_HAND, ANCHOR_HEAD, geo, glow, group, mat, metal, mirrored, node, part, type ModelSpec } from '../kit';
import { eyes, limb } from './common';

export function chainbinder(color: string): ModelSpec {
  const root = new THREE.Group();
  const robe = mat('#1e1b4b', { roughness: 0.85 });
  const trim = mat(color, { roughness: 0.5 });
  const iron = metal('#475569');
  const spectral = glow('#a855f7', 2.8);

  // Flowing robe base.
  part(root, geo.lathe([[0.24, 0], [0.2, 0.35], [0.14, 0.72], [0.12, 0.94]], 10), robe);
  part(root, geo.torus(0.14, 0.025, 6, 12), trim, [0, 0.62, 0], [Math.PI / 2, 0, 0]);
  // Jagged collar & shoulders.
  mirrored((s) => part(root, geo.cone(0.07, 0.18, 5), trim, [s * 0.18, 0.95, 0], [0, 0, s * -0.4]));
  // Hooded head.
  part(root, geo.cone(0.14, 0.28, 8), robe, [0, 1.12, 0]);
  part(root, geo.sphere(0.09, 8, 6), mat('#0f172a', { roughness: 0.9 }), [0, 1.05, 0.03]);
  eyes(root, [0, 1.06, 0.11], '#c084fc', 0.035, 0.015);
  // Left arm.
  limb(root, [0.18, 0.88, 0], [-0.45, 0, 0.2], 0.34, 0.03, '#1e1b4b');
  // Right arm + hook-chain staff.
  const arm = node(root, 'weapon', [-0.18, 0.88, 0], [-0.45, 0, -0.15]);
  part(arm, geo.cyl(0.03, 0.025, 0.34, 6), robe, [0, -0.17, 0]);
  const grip = group(arm, [0, -0.36, 0.03], [0.95, 0, 0]);
  part(grip, geo.cyl(0.018, 0.018, 0.95, 6), iron, [0, 0.28, 0]);
  part(grip, geo.torus(0.08, 0.018, 6, 10), spectral, [0, 0.82, 0]);
  part(grip, geo.cone(0.04, 0.14, 4), iron, [0, 0.92, 0.06], [0.7, 0, 0]);
  anchor(arm, ANCHOR_HAND, [0, -0.36, 0.04]);
  anchor(root, ANCHOR_HEAD, [0, 1.26, 0]);
  return { root, height: 1.26, radius: 0.32 };
}
