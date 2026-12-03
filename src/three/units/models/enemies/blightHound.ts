/** Blight Hound: hunched, skinless crypt-mastiff with exposed ribs, glowing eyes and dripping fangs. */

import * as THREE from 'three';
import { anchor, ANCHOR_HAND, ANCHOR_HEAD, geo, glow, group, mat, mirrored, node, PAL, part, type ModelSpec } from '../kit';
import { eyes, limb } from './common';

export function blightHound(color: string): ModelSpec {
  const root = new THREE.Group();
  const flesh = mat(color, { roughness: 0.72, flat: true });
  const sinew = mat('#7f1d1d', { roughness: 0.65, flat: true });
  const bone = mat(PAL.bone, { roughness: 0.6 });
  const dark = mat('#1c1917', { roughness: 0.8 });
  const blight = glow('#bef264', 2.8);

  // Rear paws & muscular haunches.
  mirrored((s) => {
    part(root, geo.box(0.08, 0.05, 0.12), dark, [s * 0.14, 0.025, -0.22]);
    part(root, geo.sphere(0.095, 8, 7), sinew, [s * 0.14, 0.42, -0.18], [0, 0, 0], [0.75, 1.25, 1.05]);
    limb(root, [s * 0.14, 0.4, -0.2], [0.08, 0, 0], 0.35, 0.036, PAL.oldBone);
  });

  // Left front leg (+x) & clawed paw.
  part(root, geo.box(0.08, 0.05, 0.11), dark, [0.13, 0.025, 0.2]);
  for (let c = -1; c <= 1; c++) {
    part(root, geo.cone(0.012, 0.05, 4), bone, [0.13 + c * 0.022, 0.025, 0.265], [Math.PI / 2, 0, 0]);
  }
  part(root, geo.sphere(0.09, 8, 7), flesh, [0.13, 0.48, 0.16], [0, 0, 0], [0.75, 1.2, 1.0]);
  limb(root, [0.13, 0.44, 0.18], [-0.06, 0, 0], 0.39, 0.038, PAL.bone);

  // Right slashing forelimb ('weapon' at -x).
  const weapon = node(root, 'weapon', [-0.13, 0.48, 0.16]);
  part(weapon, geo.sphere(0.09, 8, 7), flesh, [0, 0, 0], [0, 0, 0], [0.75, 1.2, 1.0]);
  part(weapon, geo.cyl(0.04, 0.034, 0.2, 6), sinew, [0, -0.11, 0.02], [-0.1, 0, 0]);
  part(weapon, geo.sphere(0.042, 6, 5), bone, [0, -0.22, 0.03]);
  part(weapon, geo.cyl(0.034, 0.028, 0.2, 6), bone, [0, -0.33, 0.04], [-0.05, 0, 0]);
  part(weapon, geo.box(0.08, 0.05, 0.11), dark, [0, -0.455, 0.045]);
  for (let c = -1; c <= 1; c++) {
    part(weapon, geo.cone(0.012, 0.05, 4), bone, [c * 0.022, -0.455, 0.11], [Math.PI / 2, 0, 0]);
  }

  // Hunched flayed chest, lean abdomen & exposed ribcage.
  part(root, geo.sphere(0.16, 10, 8), sinew, [0, 0.54, 0.08], [0.22, 0, 0], [0.95, 1.05, 1.35]);
  part(root, geo.cyl(0.11, 0.14, 0.32, 8), flesh, [0, 0.47, -0.12], [Math.PI / 2 - 0.22, 0, 0]);
  for (let i = 0; i < 4; i++) {
    part(
      root,
      geo.torus(0.155 - i * 0.01, 0.016, Math.PI * 1.4, 10, 5),
      bone,
      [0, 0.53 - i * 0.02, 0.15 - i * 0.075],
      [0.18, 0, -Math.PI * 0.2],
    );
  }

  // Jagged dorsal spine ridges, blight pustules & skeletal whip-tail.
  for (let i = 0; i < 6; i++) {
    part(root, geo.cone(0.024, 0.11, 4), bone, [0, 0.68 - Math.abs(i - 1.5) * 0.035, 0.2 - i * 0.085], [-0.35, 0, 0]);
  }
  mirrored((s) => part(root, geo.sphere(0.032, 6, 5), blight, [s * 0.07, 0.65, 0.12]));
  part(root, geo.tube([[0, 0.46, -0.26], [0, 0.42, -0.38], [0, 0.48, -0.48]], 0.018, 8, 5), bone);

  // Snarling skinless skull-snout, glowing blight eyes & fangs.
  part(root, geo.cyl(0.085, 0.11, 0.2, 8), flesh, [0, 0.63, 0.24], [0.55, 0, 0]);
  const head = group(root, [0, 0.7, 0.33], [0.12, 0, 0]);
  part(head, geo.sphere(0.105, 10, 8), bone, [0, 0.02, 0], [0, 0, 0], [0.92, 0.9, 1.15]);
  mirrored((s) => part(head, geo.sphere(0.065, 7, 6), sinew, [s * 0.065, -0.01, 0.02]));
  part(head, geo.box(0.11, 0.075, 0.18), bone, [0, 0, 0.13]);
  part(head, geo.box(0.09, 0.045, 0.14), dark, [0, -0.04, 0.12]);
  part(head, geo.box(0.095, 0.04, 0.16), bone, [0, -0.075, 0.11], [0.32, 0, 0]);
  mirrored((s) => {
    part(head, geo.cone(0.014, 0.055, 4), bone, [s * 0.04, -0.045, 0.19], [Math.PI, 0, 0]);
    part(head, geo.cone(0.011, 0.04, 4), bone, [s * 0.036, -0.06, 0.17], [-0.2, 0, 0]);
    part(head, geo.cone(0.025, 0.11, 4), flesh, [s * 0.075, 0.1, -0.04], [-0.45, 0, s * -0.28]);
  });
  eyes(head, [0, 0.035, 0.095], '#bef264', 0.052, 0.02);

  anchor(weapon, ANCHOR_HAND, [0, -0.35, 0.1]);
  anchor(root, ANCHOR_HEAD, [0, 0.9, 0]);
  return { root, height: 0.9, radius: 0.34 };
}
