/** Null Wight: swift mummified horror bound in leaden antimagic talismans with a runic glaive. */

import * as THREE from 'three';
import { anchor, ANCHOR_HAND, ANCHOR_HEAD, geo, glow, group, mat, metal, mirrored, node, part, type ModelSpec } from '../kit';
import { skull, spine } from './common';

export function nullWight(color: string): ModelSpec {
  const root = new THREE.Group();
  const cloth = mat('#1e293b', { roughness: 0.9, doubleSide: true });
  const band = mat(color, { roughness: 0.6 });
  const seal = glow('#38bdf8', 2.2);
  const iron = metal('#64748b');

  mirrored((s) => {
    part(root, geo.box(0.07, 0.03, 0.14), cloth, [s * 0.08, 0.015, 0.03]);
    part(root, geo.cyl(0.04, 0.032, 0.42, 6), cloth, [s * 0.08, 0.22, 0]);
    part(root, geo.torus(0.042, 0.008, Math.PI * 2, 8, 4), band, [s * 0.08, 0.28, 0], [Math.PI / 2, 0, 0]);
  });
  part(root, geo.lathe([[0.05, 0.38], [0.14, 0.44], [0.12, 0.52]], 9), cloth);
  spine(root, [0, 0.5, -0.02], 4, 0.06, '#334155', 0.025);
  // Torso wrapped in talisman strips.
  part(root, geo.lathe([[0.08, 0.52], [0.15, 0.62], [0.13, 0.82], [0.07, 0.88]], 10), cloth);
  part(root, geo.slab([[-0.04, 0], [0.04, 0], [0.06, -0.28], [-0.06, -0.28]], 0.015), band, [0, 0.82, 0.14], [0.2, 0, 0]);
  part(root, geo.octa(0.025), seal, [0, 0.72, 0.16]);
  part(root, geo.cape(0.32, 0.45, 0.08, 1.25, 0.04), cloth, [0, 0.88, -0.12]);
  // Cowled skull with glowing antimagic eyes.
  skull(root, [0, 0.98, 0.02], 0.1, '#64748b', '#38bdf8');
  part(root, geo.dome(0.13, 10, 6), cloth, [0, 1.0, -0.01], [-0.2, 0, 0]);
  // Left arm reaching.
  const left = group(root, [0.18, 0.82, 0], [-0.7, 0, 0.2]);
  part(left, geo.cyl(0.03, 0.024, 0.38, 6), cloth, [0, -0.19, 0]);
  part(left, geo.sphere(0.032, 6, 5), iron, [0, -0.38, 0]);
  // Right arm swinging the null glaive (weapon node).
  const arm = node(root, 'weapon', [-0.18, 0.82, 0], [-0.45, 0, -0.15]);
  part(arm, geo.cyl(0.03, 0.024, 0.38, 6), cloth, [0, -0.19, 0]);
  // Antimagic glaive: long pole and curved blade with glowing seal.
  // Gripped at the hand a third of the way up the haft, blade tilted forward (arm -0.45 + 0.75).
  const grip = group(arm, [0, -0.38, 0.02], [0.75, 0, 0]);
  part(grip, geo.cyl(0.014, 0.014, 1.15, 6), mat('#0f172a'), [0, 0.225, 0]);
  part(grip, geo.slab([[-0.03, 0], [0.03, 0], [0.06, 0.34], [0, 0.42], [-0.04, 0.28]], 0.012, 0.004), iron, [0, 0.78, 0.01]);
  part(grip, geo.box(0.015, 0.14, 0.015), seal, [0, 0.92, 0.02]);
  anchor(arm, ANCHOR_HAND, [0, -0.38, 0.08]);
  anchor(root, ANCHOR_HEAD, [0, 1.14, 0]);
  return { root, height: 1.14, radius: 0.32 };
}
