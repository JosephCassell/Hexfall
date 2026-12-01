/** Gloomstalker: swift shadow assassin with twin curved daggers and a hooded cloak. */

import * as THREE from 'three';
import { anchor, ANCHOR_HAND, ANCHOR_HEAD, geo, glow, group, mat, mirrored, node, part, type ModelSpec } from '../kit';
import { eyes, limb } from './common';

export function gloomstalker(color: string): ModelSpec {
  const root = new THREE.Group();
  const cloak = mat('#0f172a', { roughness: 0.85 });
  const shadow = mat(color, { roughness: 0.6 });
  const blade = glow('#818cf8', 2.2);

  // Agile legs.
  mirrored((s) => {
    part(root, geo.box(0.07, 0.03, 0.14), cloak, [s * 0.09, 0.015, 0.03]);
    limb(root, [s * 0.09, 0.44, 0], [0.1, 0, 0], 0.42, 0.032, '#1e1b4b');
  });
  // Hunched torso & tattered cloak.
  part(root, geo.box(0.24, 0.34, 0.16), cloak, [0, 0.62, 0.02], [0.15, 0, 0]);
  part(root, geo.cone(0.18, 0.55, 7), shadow, [0, 0.56, -0.06], [-0.2, 0, 0]);
  // Hooded head.
  part(root, geo.sphere(0.11, 8, 6), cloak, [0, 0.92, 0.06]);
  part(root, geo.cone(0.12, 0.22, 7), shadow, [0, 0.99, 0.03], [-0.25, 0, 0]);
  eyes(root, [0, 0.92, 0.16], '#a5b4fc', 0.038, 0.014);
  // Left arm + off-hand dagger.
  const left = group(root, [0.16, 0.78, 0.04], [-0.6, 0, 0.25]);
  part(left, geo.cyl(0.028, 0.022, 0.32, 6), cloak, [0, -0.16, 0]);
  part(left, geo.cone(0.024, 0.26, 4), blade, [0, -0.36, 0.08], [1.2, 0, 0]);
  // Right arm + main shadow dagger.
  const arm = node(root, 'weapon', [-0.16, 0.78, 0.04], [-0.65, 0, -0.2]);
  part(arm, geo.cyl(0.028, 0.022, 0.32, 6), cloak, [0, -0.16, 0]);
  const grip = group(arm, [0, -0.34, 0.02], [1.1, 0, 0]);
  part(grip, geo.cone(0.026, 0.3, 4), blade, [0, 0.14, 0]);
  anchor(arm, ANCHOR_HAND, [0, -0.34, 0.03]);
  anchor(root, ANCHOR_HEAD, [0, 1.1, 0]);
  return { root, height: 1.1, radius: 0.28 };
}
