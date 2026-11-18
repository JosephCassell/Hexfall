/** Bone Brute: a hulking ossified giant with plated shoulders, horned skull and a spiked bone club. */

import * as THREE from 'three';
import { anchor, ANCHOR_HAND, ANCHOR_HEAD, geo, group, mat, mirrored, node, PAL, part, type ModelSpec } from '../kit';
import { ribcage, skull } from './common';

export function brute(color: string): ModelSpec {
  const root = new THREE.Group();
  const bone = mat(color, { roughness: 0.7, flat: true });
  const plate = mat('#a8a29e', { roughness: 0.6, flat: true });
  const sinew = mat('#57272a', { roughness: 0.9 });

  mirrored((s) => {
    part(root, geo.box(0.16, 0.07, 0.24), bone, [s * 0.17, 0.035, 0.04]);
    part(root, geo.cyl(0.1, 0.085, 0.42, 7), bone, [s * 0.17, 0.25, 0]);
    part(root, geo.sphere(0.09, 7, 5), plate, [s * 0.17, 0.33, 0.07]);
  });
  part(root, geo.lathe([[0.1, 0.42], [0.26, 0.46], [0.22, 0.56]], 9), sinew);
  // Massive chest: fused ribs over a sinew core.
  part(root, geo.sphere(0.36, 10, 8), sinew, [0, 0.78, -0.02], [0, 0, 0], [1.05, 0.95, 0.8]);
  ribcage(root, [0, 0.6, 0.02], 0.32, 4, color);
  for (let i = 0; i < 4; i++) part(root, geo.cone(0.05, 0.2, 5), bone, [0, 0.72 + i * 0.1, -0.3], [-1.3, 0, 0]);
  // Shoulder plates with spikes.
  mirrored((s) => {
    part(root, geo.dome(0.19, 9, 6), plate, [s * 0.4, 0.98, 0], [0, 0, s * -0.4]);
    for (let i = 0; i < 3; i++) part(root, geo.cone(0.035, 0.16, 5), bone, [s * (0.38 + i * 0.05), 1.12 - i * 0.03, -0.06 + i * 0.05], [0, 0, s * -0.5]);
  });
  // Small horned skull sunk between the shoulders.
  skull(root, [0, 1.12, 0.14], 0.12, color, '#f97316');
  mirrored((s) => part(root, geo.tube([[s * 0.08, 1.18, 0.12], [s * 0.18, 1.26, 0.1], [s * 0.2, 1.36, 0.04]], 0.022, 10, 5), plate));
  // Left fist, right arm swinging the club.
  const left = group(root, [0.48, 0.92, 0.04], [-0.25, 0, 0.25]);
  part(left, geo.cyl(0.11, 0.09, 0.5, 7), bone, [0, -0.25, 0]);
  part(left, geo.sphere(0.13, 7, 5), plate, [0, -0.55, 0.03]);
  const arm = node(root, 'weapon', [-0.48, 0.92, 0.04], [-0.7, 0, -0.2]);
  part(arm, geo.cyl(0.11, 0.09, 0.5, 7), bone, [0, -0.25, 0]);
  part(arm, geo.sphere(0.12, 7, 5), plate, [0, -0.52, 0]);
  part(arm, geo.cyl(0.05, 0.11, 0.7, 7), mat(PAL.oldBone, { flat: true }), [0, -0.78, 0.08], [0.2, 0, 0]);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    part(arm, geo.cone(0.03, 0.12, 4), plate, [Math.sin(a) * 0.1, -0.98, 0.12 + Math.cos(a) * 0.1], [Math.PI / 2 + Math.cos(a), 0, -Math.sin(a)]);
  }
  anchor(arm, ANCHOR_HAND, [0, -1.0, 0.12]);
  anchor(root, ANCHOR_HEAD, [0, 1.36, 0]);
  return { root, height: 1.36, radius: 0.5 };
}
