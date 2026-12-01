/** Risen Thrall: hunched rotting corpse in rags, exposed ribs, slack jaw, one arm dragging a broken blade. */

import * as THREE from 'three';
import { anchor, ANCHOR_HAND, ANCHOR_HEAD, geo, group, mat, metal, mirrored, node, PAL, part, type ModelSpec } from '../kit';
import { eyes, ribcage } from './common';

export function thrall(color: string): ModelSpec {
  const root = new THREE.Group();
  const flesh = mat(color, { roughness: 0.95, flat: true });
  const rag = mat('#4a4237', { roughness: 1, doubleSide: true });

  mirrored((s) => {
    part(root, geo.box(0.09, 0.05, 0.16), flesh, [s * 0.1, 0.025, 0.03]);
    part(root, geo.cyl(0.05, 0.045, 0.3, 6), flesh, [s * 0.1, 0.18, 0], [s * 0.08, 0, 0]);
  });
  part(root, geo.lathe([[0.13, 0.42], [0.19, 0.3], [0.2, 0.24]], 9), rag);
  const torso = group(root, [0, 0.36, 0], [0.5, 0, 0.1]);
  part(torso, geo.lathe([[0.08, 0], [0.15, 0.06], [0.16, 0.25], [0.12, 0.38], [0, 0.4]], 9), flesh, [0, 0, 0], [0, 0, 0], [1, 1, 0.8]);
  ribcage(torso, [0, 0.12, 0.02], 0.13, 3, PAL.oldBone);
  part(torso, geo.cape(0.3, 0.32, 0.06, 1.2, 0.05), rag, [0, 0.36, -0.1], [-0.2, 0, 0]);
  // Head: drooping, jaw hanging open.
  part(torso, geo.sphere(0.11, 12, 9), flesh, [0.02, 0.5, 0.06], [0, 0, 0.25], [0.95, 1, 1.05]);
  part(torso, geo.box(0.12, 0.04, 0.09), mat(PAL.oldBone), [0.02, 0.4, 0.12], [0.5, 0, 0]);
  eyes(torso, [0.02, 0.52, 0.16], '#facc15', 0.04, 0.018);
  part(torso, geo.dome(0.1, 10, 6), mat('#2b2620'), [0.02, 0.54, 0.04], [-0.2, 0, 0.2]);
  // Left arm reaching, right arm brandishing a broken sword.
  part(torso, geo.cyl(0.04, 0.032, 0.38, 6), flesh, [0.17, 0.26, 0.15], [-1.25, 0, 0.1]);
  part(torso, geo.sphere(0.04, 6, 5), flesh, [0.18, 0.2, 0.33]);
  const arm = node(root, 'weapon', [-0.2, 0.62, 0.08], [-0.6, 0, -0.15]);
  part(arm, geo.cyl(0.04, 0.032, 0.42, 6), flesh, [0, -0.21, 0]);
  // Broken sword held out point-forward (arm -0.6 + grip 1.5: 0.9 rad off vertical).
  const grip = group(arm, [0, -0.42, 0.03], [1.5, 0, 0]);
  part(grip, geo.slab([[-0.025, 0], [0.025, 0], [0.03, 0.2], [0.005, 0.24], [-0.02, 0.18]], 0.012, 0.003), metal('#6b7280'), [0, 0.02, 0]);
  anchor(arm, ANCHOR_HAND, [0, -0.5, 0.1]);
  anchor(root, ANCHOR_HEAD, [0, 0.92, 0]);
  return { root, height: 0.92, radius: 0.3 };
}
