/** Skeleton Archer: bare bones, tattered hood, ribcage and spine, bone bow (left) and a quiver. */

import * as THREE from 'three';
import { anchor, ANCHOR_HAND, ANCHOR_HEAD, geo, mat, mirrored, node, PAL, part, type ModelSpec } from '../kit';
import { limb, ribcage, skull, spine } from './common';

export function skeletonArcher(color: string): ModelSpec {
  const root = new THREE.Group();
  const bone = mat(color, { roughness: 0.6 });
  const rag = mat('#3f3a33', { roughness: 1, doubleSide: true });

  mirrored((s) => {
    part(root, geo.box(0.07, 0.03, 0.14), bone, [s * 0.08, 0.015, 0.03]);
    limb(root, [s * 0.08, 0.42, 0], [0, 0, 0], 0.4, 0.028, color);
  });
  part(root, geo.lathe([[0.04, 0.4], [0.11, 0.44], [0.08, 0.5]], 10), bone);
  spine(root, [0, 0.5, -0.03], 4, 0.06, color, 0.025);
  ribcage(root, [0, 0.58, 0], 0.12, 4, color);
  mirrored((s) => part(root, geo.sphere(0.04, 6, 5), bone, [s * 0.15, 0.82, 0]));
  part(root, geo.box(0.32, 0.03, 0.04), bone, [0, 0.83, -0.02]);
  skull(root, [0, 0.97, 0.01], 0.11, color, '#38bdf8');
  part(root, geo.dome(0.14, 12, 8), rag, [0, 0.98, -0.03], [-0.4, 0, 0], [1, 1.1, 1.1]);
  part(root, geo.cape(0.3, 0.42, 0.1, 1.2, 0.05), rag, [0, 0.86, -0.12]);
  limb(root, [0.16, 0.8, 0], [-1.3, 0, 0.3], 0.38, 0.022, color);
  limb(root, [-0.16, 0.8, 0], [-1.0, 0, -0.4], 0.34, 0.022, color);
  // Quiver.
  part(root, geo.cyl(0.05, 0.045, 0.34, 8), mat('#3f2a1d'), [-0.08, 0.7, -0.16], [0.3, 0, -0.2]);
  for (let i = 0; i < 3; i++) part(root, geo.cone(0.016, 0.06, 3), mat('#7f1d1d'), [-0.12 + i * 0.025, 0.88, -0.2], [0.3, 0, -0.2]);
  // Bone bow.
  const bow = node(root, 'weapon', [0.3, 0.7, 0.3], [0, -0.2, -0.1]);
  part(bow, geo.tube([[0, -0.4, 0.03], [0, -0.25, -0.05], [0, 0, 0.02], [0, 0.25, -0.05], [0, 0.4, 0.03]], 0.017, 24, 5), mat(PAL.oldBone, { roughness: 0.55 }));
  part(bow, geo.cyl(0.003, 0.003, 0.8, 3), mat('#a8a29e'), [0, 0, 0.035]);
  anchor(bow, ANCHOR_HAND, [0, 0, 0.08]);
  anchor(root, ANCHOR_HEAD, [0, 1.12, 0]);
  return { root, height: 1.12, radius: 0.3 };
}
