/** Bone Colossus (boss): a towering construct of fused skeletons around a burning gold core. */

import * as THREE from 'three';
import { anchor, ANCHOR_HAND, ANCHOR_HEAD, geo, glow, group, idle, mat, mirrored, node, PAL, part, type ModelSpec } from '../kit';
import { limb, ribcage, skull, spine } from './common';

export function colossus(color: string): ModelSpec {
  const root = new THREE.Group();
  const bone = mat('#d6d3d1', { roughness: 0.7, flat: true });
  const old = mat(PAL.oldBone, { roughness: 0.8, flat: true });

  // Pillar legs built from stacked bones and skulls.
  mirrored((s) => {
    part(root, geo.box(0.22, 0.08, 0.3), old, [s * 0.26, 0.04, 0.05]);
    part(root, geo.cyl(0.16, 0.13, 0.6, 7), bone, [s * 0.26, 0.38, 0]);
    skull(root, [s * 0.26, 0.42, 0.13], 0.07, PAL.oldBone, color);
  });
  part(root, geo.lathe([[0.18, 0.66], [0.38, 0.72], [0.34, 0.84]], 9), old);
  // Torso: huge ribcage around a glowing core, spine and back spikes.
  spine(root, [0, 0.8, -0.2], 8, 0.1, '#d6d3d1', 0.06);
  ribcage(root, [0, 0.86, 0], 0.42, 5, '#d6d3d1');
  const core = idle(node(root, 'core', [0, 1.1, 0.02]), { spin: 1.1, bob: 0.03, bobSpeed: 1.6 });
  part(core, geo.octa(0.15), glow(color, 3));
  part(core, geo.torus(0.22, 0.012, Math.PI * 2, 18), glow(color, 2), [0, 0, 0], [Math.PI / 2, 0, 0]);
  for (let i = 0; i < 5; i++) part(root, geo.cone(0.06, 0.32, 5), old, [0, 0.95 + i * 0.13, -0.38], [-1.2, 0, 0]);
  // Shoulders crowned with skulls, horned head.
  mirrored((s) => {
    part(root, geo.dome(0.24, 9, 6), bone, [s * 0.55, 1.5, 0], [0, 0, s * -0.4]);
    skull(root, [s * 0.58, 1.6, 0.05], 0.08, PAL.oldBone, color);
    part(root, geo.cone(0.06, 0.4, 5), old, [s * 0.5, 1.74, -0.1], [0, 0, s * -0.35]);
  });
  skull(root, [0, 1.72, 0.12], 0.2, '#d6d3d1', color);
  mirrored((s) => part(root, geo.tube([[s * 0.15, 1.82, 0.08], [s * 0.32, 1.92, 0.02], [s * 0.38, 2.08, -0.08]], 0.035, 12, 5), old));
  // Arms: the left rests, the right crushes.
  const left = group(root, [0.68, 1.4, 0.04], [-0.2, 0, 0.25]);
  limb(left, [0, 0, 0], [0, 0, 0], 0.85, 0.11, '#d6d3d1');
  part(left, geo.sphere(0.2, 8, 6), old, [0, -0.92, 0.05]);
  const right = node(root, 'weapon', [-0.68, 1.4, 0.04], [-0.55, 0, -0.2]);
  limb(right, [0, 0, 0], [0, 0, 0], 0.85, 0.11, '#d6d3d1');
  part(right, geo.sphere(0.22, 8, 6), old, [0, -0.94, 0.05]);
  for (let i = 0; i < 3; i++) part(right, geo.cone(0.04, 0.16, 4), bone, [(i - 1) * 0.1, -1.08, 0.12], [Math.PI * 0.85, 0, 0]);
  anchor(right, ANCHOR_HAND, [0, -0.95, 0.1]);
  anchor(root, ANCHOR_HEAD, [0, 2.0, 0]);
  return { root, height: 2.0, radius: 0.68 };
}
