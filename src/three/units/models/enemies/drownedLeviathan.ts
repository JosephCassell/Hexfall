/** Drowned Leviathan (Act II Boss): colossal coiled abyssal sea-horror with glowing angler-lure, jaws, and tentacles. */

import * as THREE from 'three';
import { anchor, ANCHOR_HAND, ANCHOR_HEAD, geo, glow, group, idle, mat, metal, mirrored, node, part, type ModelSpec } from '../kit';
import { eyes } from './common';

export function drownedLeviathan(color: string): ModelSpec {
  const root = new THREE.Group();
  const chitin = mat('#083344', { roughness: 0.5, metalness: 0.25, flat: true });
  const belly = mat('#155e75', { roughness: 0.65, flat: true });
  const bone = mat('#e2e8f0', { roughness: 0.45 });
  const bronze = metal('#0e7490');
  const biolum = glow(color, 3.2);

  // Coiled serpentine base & massive torso rising from y = 0.02.
  part(root, geo.torus(0.42, 0.13, Math.PI * 1.75, 18, 8), chitin, [0, 0.14, -0.04], [Math.PI / 2, 0, 0.4]);
  part(
    root,
    geo.lathe(
      [
        [0.34, 0.12],
        [0.38, 0.52],
        [0.32, 0.96],
        [0.35, 1.34],
        [0.22, 1.62],
      ],
      12,
    ),
    chitin,
  );
  part(root, geo.box(0.36, 0.88, 0.14), belly, [0, 0.78, 0.24]);

  // Dorsal bioluminescent spines down the back.
  for (let i = 0; i < 4; i++) {
    part(root, geo.cone(0.06, 0.28, 4), i % 2 === 0 ? biolum : bronze, [0, 0.6 + i * 0.28, -0.32], [-0.65, 0, 0]);
  }

  // Cavernous fanged maw & twin pairs of abyssal eyes.
  const head = group(root, [0, 1.52, 0.12]);
  part(head, geo.dome(0.26, 12, 8), chitin, [0, 0.02, 0], [0.25, 0, 0]);
  part(head, geo.box(0.34, 0.12, 0.3), chitin, [0, -0.14, 0.1], [0.22, 0, 0]);
  mirrored((s) => {
    part(head, geo.cone(0.035, 0.14, 4), bone, [s * 0.11, -0.02, 0.24], [Math.PI, 0, 0]);
    part(head, geo.cone(0.03, 0.12, 4), bone, [s * 0.05, -0.02, 0.26], [Math.PI, 0, 0]);
  });
  eyes(head, [0, 0.08, 0.22], '#a5f3fc', 0.11, 0.03);
  eyes(head, [0, 0.15, 0.18], color, 0.16, 0.022);

  // Bobbing angler-lure arching over the brow.
  const lure = idle(node(root, 'lure', [0, 1.72, 0.14]), { bob: 0.035, bobSpeed: 2.4 });
  part(lure, geo.tube([[0, 0, 0], [0, 0.16, 0.14], [0, 0.08, 0.32]], 0.022, 12, 6), bronze);
  part(lure, geo.sphere(0.065, 10, 8), biolum, [0, 0.08, 0.34]);

  // Left grasping tentacle (+x).
  part(
    root,
    geo.tube([[0.3, 0.95, 0.08], [0.48, 0.72, 0.26], [0.38, 0.86, 0.48]], 0.055, 14, 6),
    belly,
  );

  // Right crushing tentacle ('weapon' at -x), kept well above floor.
  const weapon = node(root, 'weapon', [-0.32, 1.02, 0.08]);
  part(weapon, geo.tube([[0, 0, 0], [-0.18, -0.22, 0.22], [-0.08, 0.06, 0.48]], 0.065, 14, 6), chitin);
  part(weapon, geo.octa(0.075), biolum, [-0.08, 0.06, 0.5]);

  anchor(weapon, ANCHOR_HAND, [-0.08, 0.06, 0.5]);
  anchor(root, ANCHOR_HEAD, [0, 1.94, 0]);
  return { root, height: 1.94, radius: 0.62 };
}
