/** Crypt Weaver (Act I boss): an ossified brood-spider with venomous egg-sacs and scything bone foreclaws. */

import * as THREE from 'three';
import { anchor, ANCHOR_HAND, ANCHOR_HEAD, geo, glow, group, idle, mat, mirrored, node, PAL, part, type ModelSpec } from '../kit';
import { eyes } from './common';

export function cryptWeaver(color: string): ModelSpec {
  const root = new THREE.Group();
  const chitin = mat('#27272a', { roughness: 0.55, metalness: 0.2, flat: true });
  const bone = mat(PAL.bone, { roughness: 0.65, flat: true });
  const old = mat(PAL.oldBone, { roughness: 0.75, flat: true });
  const venom = glow(color, 2.8);
  const silk = mat('#e2e8f0', { roughness: 0.4, transparent: 0.55 });

  // Eight arched, segmented bone-and-chitin spider legs grounded at y >= 0.02.
  const legZ = [0.22, 0.06, -0.1, -0.26];
  const legSpread = [0.54, 0.64, 0.62, 0.5];
  mirrored((s) => {
    for (let i = 0; i < 4; i++) {
      const z = legZ[i];
      const sx = s * legSpread[i];
      part(
        root,
        geo.tube(
          [
            [s * 0.18, 0.42, z * 0.7],
            [sx * 0.72, 0.68 + (i % 2) * 0.05, z * 0.9],
            [sx, 0.04, z * 1.15],
          ],
          0.036,
          12,
          5,
        ),
        i % 2 === 0 ? bone : old,
      );
      part(root, geo.sphere(0.05, 6, 5), chitin, [sx * 0.72, 0.68 + (i % 2) * 0.05, z * 0.9]);
    }
  });

  // Cephalothorax + armored bone carapace.
  part(root, geo.sphere(0.24, 12, 10), chitin, [0, 0.48, 0.14], [0, 0, 0], [1.05, 0.85, 1.2]);
  for (let i = 0; i < 4; i++) {
    part(root, geo.cone(0.045, 0.22, 5), bone, [0, 0.66 + i * 0.03, 0.2 - i * 0.1], [-0.55, 0, 0]);
  }

  // Bloated rear abdomen (-z) studded with pulsing venomous brood-sacs and trailing silk.
  const abdomen = group(root, [0, 0.68, -0.34], [0.28, 0, 0]);
  part(abdomen, geo.sphere(0.34, 14, 10), chitin, [0, 0, 0], [0, 0, 0], [1.0, 0.95, 1.3]);
  part(abdomen, geo.torus(0.28, 0.03, Math.PI * 1.3, 12, 5), old, [0, 0.08, 0.04], [Math.PI / 2, 0, Math.PI * 0.85]);
  part(abdomen, geo.torus(0.25, 0.028, Math.PI * 1.3, 12, 5), old, [0, 0.02, -0.14], [Math.PI / 2, 0, Math.PI * 0.85]);
  part(abdomen, geo.cone(0.09, 0.2, 6), silk, [0, -0.12, -0.44], [-Math.PI / 2, 0, 0]);

  const sacs = idle(node(root, 'brood', [0, 0.86, -0.34]), { bob: 0.022, bobSpeed: 2.2 });
  part(sacs, geo.sphere(0.1, 8, 6), venom, [0, 0.06, -0.02]);
  mirrored((s) => {
    part(sacs, geo.sphere(0.075, 8, 6), venom, [s * 0.18, -0.02, 0.06]);
    part(sacs, geo.sphere(0.065, 8, 6), venom, [s * 0.14, -0.04, -0.18]);
  });

  // Skull-like arachnid head with cluster of 6 glowing eyes and hooked chelicerae.
  const head = group(root, [0, 0.56, 0.38]);
  part(head, geo.sphere(0.16, 10, 8), bone, [0, 0.04, 0], [0, 0, 0], [1.05, 0.9, 1.0]);
  eyes(head, [0, 0.08, 0.14], color, 0.048, 0.026);
  eyes(head, [0, 0.13, 0.12], color, 0.085, 0.018);
  eyes(head, [0, 0.03, 0.15], color, 0.024, 0.016);
  mirrored((s) => {
    part(head, geo.cone(0.04, 0.18, 5), chitin, [s * 0.08, -0.06, 0.14], [Math.PI * 0.78, 0, s * -0.2]);
  });

  // Crown crest of ossified spines rising to height 1.52.
  part(root, geo.cone(0.06, 0.42, 5), bone, [0, 1.26, -0.22], [-0.25, 0, 0]);
  mirrored((s) => part(root, geo.cone(0.045, 0.34, 5), old, [s * 0.16, 1.18, -0.18], [-0.2, 0, s * -0.28]));

  // Left raptorial foreclaw (+x) & right striking scythe-claw ('weapon' at -x).
  const left = group(root, [0.24, 0.56, 0.3], [-0.45, 0, 0.25]);
  part(left, geo.cyl(0.045, 0.035, 0.34, 6), bone, [0, -0.14, 0.06], [0.5, 0, 0]);
  part(left, geo.cone(0.05, 0.32, 4), bone, [0, -0.34, 0.2], [Math.PI * 0.75, 0, 0]);

  const weapon = node(root, 'weapon', [-0.24, 0.58, 0.3], [-0.55, 0, -0.22]);
  part(weapon, geo.cyl(0.05, 0.04, 0.36, 6), bone, [0, -0.15, 0.06], [0.5, 0, 0]);
  part(weapon, geo.cone(0.055, 0.36, 4), bone, [0, -0.36, 0.22], [Math.PI * 0.75, 0, 0]);
  part(weapon, geo.octa(0.045), venom, [0, -0.44, 0.28]);

  anchor(weapon, ANCHOR_HAND, [0, -0.38, 0.24]);
  anchor(root, ANCHOR_HEAD, [0, 1.52, 0]);
  return { root, height: 1.52, radius: 0.66 };
}
