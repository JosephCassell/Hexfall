/** Shambling Zombie: lopsided rotting body, torn shirt, arms stretched forward, head lolling to one side. */

import * as THREE from 'three';
import { anchor, ANCHOR_HAND, ANCHOR_HEAD, geo, group, mat, mirrored, node, PAL, part, type ModelSpec } from '../kit';
import { eyes, ribcage } from './common';

export function zombie(color: string): ModelSpec {
  const root = new THREE.Group();
  const flesh = mat(color, { roughness: 0.95, flat: true });
  const shirt = mat('#5b4a3a', { roughness: 1, doubleSide: true });
  const pants = mat('#2f3340', { roughness: 1 });

  mirrored((s) => {
    part(root, geo.box(0.09, 0.05, 0.16), flesh, [s * 0.1, 0.025, 0.03]);
    part(root, geo.cyl(0.055, 0.05, 0.36, 6), pants, [s * 0.1, 0.21, 0], [s * 0.06, 0, 0]);
  });
  const torso = group(root, [0, 0.4, 0], [0.25, 0, -0.12]);
  part(torso, geo.lathe([[0.1, 0], [0.17, 0.08], [0.18, 0.28], [0.14, 0.4], [0, 0.42]], 9), shirt, [0, 0, 0], [0, 0, 0], [1, 1, 0.8]);
  ribcage(torso, [0.06, 0.16, 0.06], 0.08, 2, PAL.oldBone);
  // Head lolling sideways, jaw slack.
  part(torso, geo.sphere(0.12, 12, 9), flesh, [0.06, 0.54, 0.04], [0, 0, -0.45], [0.95, 1.05, 1]);
  part(torso, geo.box(0.11, 0.04, 0.09), flesh, [0.08, 0.44, 0.1], [0.4, 0, -0.3]);
  eyes(torso, [0.07, 0.56, 0.15], '#d9f99d', 0.042, 0.017);
  // Arms reaching forward; the right is the "weapon".
  part(torso, geo.cyl(0.042, 0.034, 0.42, 6), flesh, [0.19, 0.3, 0.18], [-1.4, 0, 0.05]);
  part(torso, geo.sphere(0.045, 6, 5), flesh, [0.19, 0.29, 0.4]);
  const arm = node(root, 'weapon', [-0.19, 0.72, 0.06], [-1.25, 0, -0.08]);
  part(arm, geo.cyl(0.042, 0.034, 0.44, 6), flesh, [0, -0.22, 0]);
  part(arm, geo.sphere(0.045, 6, 5), flesh, [0, -0.46, 0]);
  anchor(arm, ANCHOR_HAND, [0, -0.48, 0]);
  anchor(root, ANCHOR_HEAD, [0, 1.02, 0]);
  return { root, height: 1.02, radius: 0.3 };
}
