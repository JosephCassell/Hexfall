/** Eclipsed Fanatic (Act III): volatile void-fire berserker with blazing flame-horns and twin curved scimitars. */

import * as THREE from 'three';
import { anchor, ANCHOR_HAND, ANCHOR_HEAD, geo, glow, group, mat, metal, mirrored, node, part, type ModelSpec } from '../kit';
import { eyes, limb } from './common';

export function eclipsedZealot(color: string): ModelSpec {
  const root = new THREE.Group();
  const blackIron = metal('#1c1917');
  const scorched = mat('#292524', { roughness: 0.75, flat: true });
  const voidGlow = glow('#9333ea', 2.4);
  const fire = glow(color, 3.0);

  // Legs & boots.
  mirrored((s) => {
    part(root, geo.box(0.1, 0.06, 0.17), blackIron, [s * 0.11, 0.03, 0.02]);
    limb(root, [s * 0.11, 0.48, 0], [0, 0, 0], 0.42, 0.045, '#292524');
  });

  // Cracked volatile torso with glowing fire-core.
  part(root, geo.lathe([[0.15, 0.42], [0.18, 0.68], [0.2, 0.9], [0.13, 1.02]], 10), scorched);
  part(root, geo.octa(0.09), fire, [0, 0.76, 0.14]);
  mirrored((s) => {
    part(root, geo.cone(0.08, 0.22, 5), blackIron, [s * 0.22, 0.95, 0], [0, 0, s * -0.5]);
    part(root, geo.cone(0.045, 0.18, 4), fire, [s * 0.2, 1.06, -0.02], [-0.2, 0, s * -0.3]);
  });

  // Horned eclipse helm.
  part(root, geo.sphere(0.11, 10, 8), blackIron, [0, 1.12, 0]);
  mirrored((s) => part(root, geo.cone(0.038, 0.24, 5), fire, [s * 0.09, 1.28, -0.02], [-0.15, 0, s * -0.35]));
  eyes(root, [0, 1.12, 0.1], '#fef08a', 0.04, 0.018);

  // Left off-hand curved void-blade (+x).
  const left = group(root, [0.22, 0.9, 0.04], [-0.55, 0, 0.2]);
  part(left, geo.cyl(0.034, 0.03, 0.32, 6), scorched, [0, -0.16, 0]);
  part(left, geo.torus(0.22, 0.02, Math.PI * 0.75, 12), voidGlow, [0, -0.34, 0.18], [0, Math.PI / 2, -0.4]);

  // Right main-hand blazing curved blade ('weapon' at -x).
  const weapon = node(root, 'weapon', [-0.22, 0.9, 0.04], [-0.45, 0, -0.15]);
  part(weapon, geo.cyl(0.034, 0.03, 0.32, 6), scorched, [0, -0.16, 0]);
  part(weapon, geo.torus(0.24, 0.022, Math.PI * 0.8, 12), fire, [0, -0.34, 0.2], [0, Math.PI / 2, -0.3]);

  anchor(weapon, ANCHOR_HAND, [0, -0.32, 0.26]);
  anchor(root, ANCHOR_HEAD, [0, 1.4, 0]);
  return { root, height: 1.4, radius: 0.36 };
}
