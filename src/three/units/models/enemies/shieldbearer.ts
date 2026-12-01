/** Skeleton Shieldbearer: armored skeleton behind a tall tower shield (left arm), rusted short sword in the right. */

import * as THREE from 'three';
import { anchor, ANCHOR_HAND, ANCHOR_HEAD, geo, group, mat, metal, mirrored, node, part, type ModelSpec } from '../kit';
import { limb, ribcage, skull, spine } from './common';

export function shieldbearer(color: string): ModelSpec {
  const root = new THREE.Group();
  const bone = mat(color, { roughness: 0.6 });
  const iron = metal('#5b616e');
  const rust = mat('#7c4a2d', { roughness: 0.6, metalness: 0.4 });

  mirrored((s) => {
    part(root, geo.box(0.07, 0.03, 0.14), bone, [s * 0.08, 0.015, 0.03]);
    limb(root, [s * 0.08, 0.42, 0], [0, 0, 0], 0.4, 0.03, color);
  });
  part(root, geo.lathe([[0.05, 0.38], [0.13, 0.42], [0.12, 0.5]], 10), iron);
  spine(root, [0, 0.5, -0.03], 4, 0.06, color, 0.025);
  ribcage(root, [0, 0.58, 0], 0.12, 4, color);
  mirrored((s) => part(root, geo.dome(0.07, 10, 6), iron, [s * 0.16, 0.83, 0], [0, 0, s * -0.4]));
  part(root, geo.box(0.32, 0.03, 0.04), bone, [0, 0.83, -0.02]);
  skull(root, [0, 0.97, 0.01], 0.11, color, '#f87171');
  // Open-faced helm with a crest.
  part(root, geo.dome(0.125, 12, 7), iron, [0, 1.0, 0], [-0.1, 0, 0]);
  part(root, geo.box(0.02, 0.06, 0.2), rust, [0, 1.13, -0.01]);
  // Tower shield on the left (+x) arm, held in front.
  limb(root, [0.16, 0.8, 0], [-0.7, 0, 0.15], 0.3, 0.024, color);
  part(root, geo.box(0.36, 0.62, 0.04), iron, [0.15, 0.58, 0.3], [0, -0.25, 0]);
  part(root, geo.box(0.3, 0.56, 0.02), rust, [0.15, 0.58, 0.322], [0, -0.25, 0]);
  part(root, geo.sphere(0.04, 8, 6), iron, [0.165, 0.6, 0.34]);
  // Sword arm.
  const arm = node(root, 'weapon', [-0.17, 0.8, 0], [-0.5, 0, -0.2]);
  part(arm, geo.cyl(0.024, 0.02, 0.36, 6), bone, [0, -0.18, 0]);
  // Short sword held point-up and forward (arm swings -0.5, grip turns the blade +0.9: 0.4 rad off vertical).
  const grip = group(arm, [0, -0.38, 0.03], [0.9, 0, 0]);
  part(grip, geo.cyl(0.014, 0.014, 0.1, 6), rust, [0, -0.03, 0]);
  part(grip, geo.box(0.12, 0.02, 0.03), rust, [0, 0.03, 0]);
  part(grip, geo.slab([[-0.022, 0], [0.022, 0], [0.02, 0.3], [0, 0.36], [-0.02, 0.3]], 0.01, 0.003), iron, [0, 0.04, 0]);
  anchor(arm, ANCHOR_HAND, [0, -0.38, 0.04]);
  anchor(root, ANCHOR_HEAD, [0, 1.16, 0]);
  return { root, height: 1.16, radius: 0.32 };
}
