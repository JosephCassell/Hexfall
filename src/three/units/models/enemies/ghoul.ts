/** Ghoul: low, lean crawler with a spiked spine, digitigrade legs, gaping fanged maw and long clawed arms. */

import * as THREE from 'three';
import { anchor, ANCHOR_HAND, ANCHOR_HEAD, geo, group, mat, mirrored, node, PAL, part, type ModelSpec } from '../kit';
import { eyes } from './common';

export function ghoul(color: string): ModelSpec {
  const root = new THREE.Group();
  const skin = mat(color, { roughness: 0.7, flat: true });
  const dark = mat('#365314', { roughness: 0.8, flat: true });
  const claw = mat(PAL.bone, { roughness: 0.4 });

  // Digitigrade hind legs.
  mirrored((s) => {
    part(root, geo.cyl(0.07, 0.05, 0.22, 6), skin, [s * 0.13, 0.3, -0.12], [-0.7, 0, 0]);
    part(root, geo.cyl(0.04, 0.035, 0.22, 6), skin, [s * 0.13, 0.13, -0.14], [0.5, 0, 0]);
    part(root, geo.box(0.08, 0.04, 0.12), skin, [s * 0.13, 0.02, -0.06]);
  });
  // Body stretched forward and low.
  const body = group(root, [0, 0.38, -0.08], [1.05, 0, 0]);
  part(body, geo.capsule(0.15, 0.32), skin, [0, 0.2, 0], [0, 0, 0], [1, 1, 0.85]);
  for (let i = 0; i < 5; i++) part(body, geo.cone(0.03, 0.11, 4), dark, [0, 0.04 + i * 0.1, -0.13], [-1.2, 0, 0]);
  // Head with gaping jaw and fangs.
  const head = group(body, [0, 0.52, 0.04], [-0.9, 0, 0]);
  part(head, geo.sphere(0.12, 12, 9), skin, [0, 0, 0], [0, 0, 0], [1, 0.85, 1.25]);
  part(head, geo.box(0.16, 0.045, 0.16), mat('#3b0a0a'), [0, -0.05, 0.08]);
  part(head, geo.box(0.15, 0.03, 0.15), skin, [0, -0.1, 0.07], [0.35, 0, 0]);
  for (let i = -2; i <= 2; i++) part(head, geo.cone(0.012, 0.05, 4), claw, [i * 0.03, -0.04, 0.16], [Math.PI, 0, 0]);
  eyes(head, [0, 0.04, 0.12], '#ef4444', 0.05, 0.02);
  mirrored((s) => part(head, geo.cone(0.03, 0.12, 4), skin, [s * 0.1, 0.06, -0.04], [-0.6, 0, s * -0.9]));
  // Long arms with three claws; the right arm is the striking "weapon".
  const left = group(root, [0.2, 0.46, 0.18], [-1.1, 0, 0.3]);
  part(left, geo.cyl(0.04, 0.03, 0.42, 6), skin, [0, -0.21, 0]);
  for (let i = -1; i <= 1; i++) part(left, geo.cone(0.014, 0.13, 4), claw, [i * 0.028, -0.46, 0], [Math.PI, 0, 0]);
  const right = node(root, 'weapon', [-0.2, 0.46, 0.18], [-1.1, 0, -0.3]);
  part(right, geo.cyl(0.04, 0.03, 0.42, 6), skin, [0, -0.21, 0]);
  for (let i = -1; i <= 1; i++) part(right, geo.cone(0.014, 0.13, 4), claw, [i * 0.028, -0.46, 0], [Math.PI, 0, 0]);
  anchor(right, ANCHOR_HAND, [0, -0.48, 0]);
  anchor(root, ANCHOR_HEAD, [0, 0.82, 0]);
  return { root, height: 0.82, radius: 0.36 };
}
