/** Obsidian Sentinel: jagged volcanic monolith with thorny crystal shoulders and magma cracks. */

import * as THREE from 'three';
import { anchor, ANCHOR_HAND, ANCHOR_HEAD, geo, glow, mat, mirrored, node, part, type ModelSpec } from '../kit';
import { eyes } from './common';

export function obsidianSentinel(color: string): ModelSpec {
  const root = new THREE.Group();
  const obsidian = mat(color, { roughness: 0.35, metalness: 0.25, flat: true });
  const magma = glow('#f97316', 2.8);

  // Pillar legs.
  mirrored((s) => {
    part(root, geo.box(0.18, 0.08, 0.22), obsidian, [s * 0.18, 0.04, 0.02]);
    part(root, geo.cyl(0.11, 0.13, 0.44, 6), obsidian, [s * 0.18, 0.26, 0]);
  });
  // Monolith torso + glowing core seam.
  part(root, geo.box(0.42, 0.5, 0.3), obsidian, [0, 0.72, 0]);
  part(root, geo.box(0.05, 0.36, 0.31), magma, [0, 0.74, 0]);
  part(root, geo.box(0.32, 0.04, 0.31), magma, [0, 0.78, 0]);
  // Thorny obsidian crystal spikes on shoulders & back.
  mirrored((s) => {
    part(root, geo.cone(0.07, 0.28, 5), obsidian, [s * 0.28, 1.08, 0], [0, 0, s * -0.45]);
    part(root, geo.cone(0.05, 0.2, 5), magma, [s * 0.22, 1.02, -0.08], [-0.3, 0, s * -0.3]);
  });
  // Monolith head.
  part(root, geo.box(0.22, 0.24, 0.2), obsidian, [0, 1.12, 0.02]);
  eyes(root, [0, 1.14, 0.125], '#fb923c', 0.045, 0.016);
  // Left arm.
  part(root, geo.box(0.14, 0.48, 0.14), obsidian, [0.32, 0.72, 0.04], [-0.25, 0, 0.15]);
  // Right arm (weapon slam fist).
  const arm = node(root, 'weapon', [-0.32, 0.92, 0], [-0.5, 0, -0.15]);
  part(arm, geo.box(0.16, 0.5, 0.16), obsidian, [0, -0.25, 0.02]);
  part(arm, geo.octa(0.07), magma, [0, -0.52, 0.04]);
  anchor(arm, ANCHOR_HAND, [0, -0.52, 0.04]);
  anchor(root, ANCHOR_HEAD, [0, 1.28, 0]);
  return { root, height: 1.28, radius: 0.44 };
}
