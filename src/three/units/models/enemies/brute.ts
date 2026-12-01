/** Bone Brute: a hulking ossified giant with plated shoulders, horned skull, skeletal hands and an upward-held spiked bone club. */

import * as THREE from 'three';
import { anchor, ANCHOR_HAND, ANCHOR_HEAD, geo, group, mat, metal, mirrored, node, PAL, part, type ModelSpec } from '../kit';
import { skull } from './common';

export function brute(color: string): ModelSpec {
  const root = new THREE.Group();
  const bone = mat(color, { roughness: 0.68, flat: true });
  const oldBone = mat(PAL.oldBone, { roughness: 0.78, flat: true });
  const plate = mat('#78716c', { roughness: 0.65, flat: true });
  const iron = metal('#4b5563');

  // Heavy, wide-planted legs: ball hip joint, thigh angled slightly forward, knobbly knee with
  // a plate, shin angled back to the ankle (a slight knee bend), and 3-toed skeletal feet.
  mirrored((s) => {
    part(root, geo.box(0.16, 0.06, 0.2), oldBone, [s * 0.2, 0.03, 0.02]);
    for (let t = -1; t <= 1; t++) {
      part(root, geo.box(0.04, 0.045, 0.09), bone, [s * 0.2 + t * 0.05, 0.022, 0.14]);
      part(root, geo.cone(0.02, 0.06, 4), oldBone, [s * 0.2 + t * 0.05, 0.022, 0.2], [Math.PI / 2, 0, 0]);
    }
    // Hip: ball joint socketed into the pelvis, with a flared iliac wing above it.
    part(root, geo.sphere(0.1, 8, 6), oldBone, [s * 0.21, 0.46, 0]);
    part(root, geo.box(0.06, 0.12, 0.18), bone, [s * 0.27, 0.56, -0.02], [0, 0, s * -0.35]);
    const thigh = group(root, [s * 0.2, 0.46, 0], [-0.24, 0, s * 0.03]);
    part(thigh, geo.cyl(0.11, 0.085, 0.21, 7), bone, [0, -0.105, 0]);
    // Knee: knobbly joint with a front plate.
    part(thigh, geo.sphere(0.092, 7, 5), oldBone, [0, -0.205, 0]);
    part(thigh, geo.sphere(0.075, 7, 5), plate, [0, -0.2, 0.06]);
    const shin = group(thigh, [0, -0.205, 0], [0.48, 0, 0]);
    part(shin, geo.cyl(0.082, 0.09, 0.2, 7), bone, [0, -0.1, 0]);
    part(shin, geo.sphere(0.07, 6, 4), oldBone, [0, -0.2, 0]);
  });

  // Closed bone pelvis & iron-banded belt.
  part(root, geo.lathe([[0.001, 0.44], [0.22, 0.44], [0.29, 0.5], [0.26, 0.6], [0.001, 0.6]], 9), oldBone);
  part(root, geo.cyl(0.285, 0.275, 0.065, 9), iron, [0, 0.53, 0]);
  part(root, geo.box(0.12, 0.1, 0.06), oldBone, [0, 0.53, 0.27]);

  // Curved, hunched spine from pelvis to skull base with dorsal spikes.
  const spinePts: readonly [number, number, number][] = [
    [0, 0.6, -0.18],
    [0, 0.68, -0.22],
    [0, 0.76, -0.24],
    [0, 0.84, -0.23],
    [0, 0.92, -0.19],
    [0, 1.0, -0.1],
    [0, 1.07, 0.03],
  ];
  spinePts.forEach(([x, y, z], i) => {
    part(root, geo.cyl(0.052, 0.058, 0.065, 7), oldBone, [x, y, z], [i >= 4 ? 0.35 : 0, 0, 0]);
    if (i < 5) {
      part(root, geo.cone(0.038, 0.2, 5), oldBone, [x, y + 0.01, z - 0.08], [-1.25, 0, 0]);
    }
  });

  // Full-wrap bone ribcage (360 deg) + sculpted bone sternum + clavicles + shoulder blades.
  for (let i = 0; i < 4; i++) {
    const y = 0.65 + i * 0.082;
    const r = 0.265 + (i === 2 ? 0.025 : i === 3 ? 0.01 : 0);
    part(root, geo.torus(r, 0.036, Math.PI * 2, 14, 6), bone, [0, y, -0.01], [Math.PI / 2, 0, 0], [1.08, 0.85, 1]);
  }
  // Sculpted front sternum (manubrium, body, xiphoid) & abdominal bone plates.
  part(root, geo.box(0.17, 0.09, 0.065), oldBone, [0, 0.93, 0.2]);
  part(root, geo.cyl(0.058, 0.046, 0.24, 6), bone, [0, 0.78, 0.22]);
  part(root, geo.cone(0.042, 0.08, 4), oldBone, [0, 0.63, 0.21], [Math.PI, 0, 0]);
  mirrored((s) => {
    // Curved collarbones (clavicles) and dorsal shoulder blades (scapulae).
    part(root, geo.tube([[0, 0.96, 0.19], [s * 0.18, 0.99, 0.14], [s * 0.36, 0.98, 0.02]], 0.032, 10, 5), bone);
    part(root, geo.box(0.14, 0.18, 0.04), oldBone, [s * 0.15, 0.86, -0.21], [0.15, s * -0.25, s * 0.15]);
  });

  // Massive plated shoulders with iron trim & outward bone spikes.
  mirrored((s) => {
    part(root, geo.dome(0.2, 9, 6), plate, [s * 0.42, 1.01, 0], [0, 0, s * -0.38]);
    part(root, geo.torus(0.19, 0.022, Math.PI, 10, 5), iron, [s * 0.42, 1.0, 0], [Math.PI / 2, s * 0.38, 0]);
    for (let i = 0; i < 3; i++) {
      part(root, geo.cone(0.038, 0.18, 5), oldBone, [s * (0.42 + i * 0.04), 1.15 - i * 0.04, -0.05 + i * 0.05], [0, 0, s * -0.55]);
    }
  });

  // Heavy horned skull with brow ridge and tusks.
  skull(root, [0, 1.17, 0.16], 0.145, color, '#f97316');
  part(root, geo.box(0.24, 0.045, 0.12), oldBone, [0, 1.22, 0.23], [0.1, 0, 0]);
  mirrored((s) => {
    part(root, geo.cone(0.022, 0.08, 4), oldBone, [s * 0.06, 1.06, 0.27], [0.25, 0, s * -0.2]);
    part(root, geo.tube([[s * 0.12, 1.22, 0.14], [s * 0.24, 1.29, 0.11], [s * 0.28, 1.42, 0.02], [s * 0.23, 1.48, -0.03]], 0.026, 12, 5), oldBone);
  });

  // Left arm: upper arm, elbow joint, bent forearm, iron bracer, and skeletal hand with 4 curled fingers + thumb.
  const left = group(root, [0.49, 0.94, 0.04], [-0.18, 0, 0.2]);
  part(left, geo.cyl(0.105, 0.072, 0.25, 7), bone, [0, -0.125, 0]);
  part(left, geo.sphere(0.098, 7, 5), oldBone, [0, -0.25, 0]);
  part(left, geo.sphere(0.07, 6, 4), plate, [0, -0.25, -0.05]);
  part(left, geo.cone(0.045, 0.1, 5), oldBone, [0, -0.25, -0.1], [-Math.PI / 2, 0, 0]);
  const leftFore = group(left, [0, -0.25, 0], [-0.62, 0, -0.08]);
  part(leftFore, geo.cyl(0.068, 0.09, 0.24, 7), bone, [0, -0.12, 0]);
  part(leftFore, geo.cyl(0.11, 0.105, 0.11, 7), iron, [0, -0.16, 0]);
  part(leftFore, geo.box(0.08, 0.1, 0.12), bone, [0, -0.26, 0.01]);
  for (let f = 0; f < 4; f++) {
    const fz = 0.055 - f * 0.032;
    part(leftFore, geo.sphere(0.019, 5, 4), oldBone, [0.01, -0.31, fz]);
    part(leftFore, geo.cyl(0.016, 0.014, 0.065, 5), bone, [0, -0.34, fz], [0, 0, -0.3]);
    part(leftFore, geo.cone(0.014, 0.06, 5), oldBone, [-0.03, -0.38, fz], [0, 0, -0.95]);
  }
  part(leftFore, geo.cyl(0.018, 0.015, 0.06, 5), bone, [-0.045, -0.28, 0.075], [0.4, 0, 0.4]);
  part(leftFore, geo.cone(0.015, 0.05, 5), oldBone, [-0.065, -0.32, 0.09], [0.6, 0, 0.6]);

  // Right arm: upper arm, elbow joint, bent forearm swinging an upward-held spiked bone war-club.
  const arm = node(root, 'weapon', [-0.49, 0.94, 0.04], [-0.25, 0, -0.18]);
  part(arm, geo.cyl(0.105, 0.072, 0.25, 7), bone, [0, -0.125, 0]);
  part(arm, geo.sphere(0.098, 7, 5), oldBone, [0, -0.25, 0]);
  part(arm, geo.sphere(0.07, 6, 4), plate, [0, -0.25, -0.05]);
  part(arm, geo.cone(0.045, 0.1, 5), oldBone, [0, -0.25, -0.1], [-Math.PI / 2, 0, 0]);
  const rightFore = group(arm, [0, -0.25, 0], [-0.48, 0, 0.04]);
  part(rightFore, geo.cyl(0.068, 0.09, 0.24, 7), bone, [0, -0.12, 0]);
  part(rightFore, geo.cyl(0.11, 0.105, 0.11, 7), iron, [0, -0.16, 0]);
  part(rightFore, geo.box(0.08, 0.1, 0.12), bone, [0, -0.25, 0.02]);

  // Club grip tilted +1.05 rad from forearm (-0.25 - 0.48 + 1.05 = +0.32 rad off vertical: club points UP and forward).
  const grip = group(rightFore, [0, -0.26, 0.04], [1.05, 0, -0.08]);
  part(grip, geo.cyl(0.042, 0.048, 0.2, 7), iron, [0, 0.02, 0]);
  part(grip, geo.sphere(0.055, 6, 5), oldBone, [0, -0.09, 0]);
  part(grip, geo.cyl(0.13, 0.05, 0.56, 7), oldBone, [0, 0.38, 0]);
  part(grip, geo.cyl(0.138, 0.125, 0.08, 7), iron, [0, 0.54, 0]);
  part(grip, geo.dome(0.128, 7, 5), oldBone, [0, 0.65, 0]);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    part(grip, geo.cone(0.032, 0.14, 4), iron, [Math.sin(a) * 0.13, 0.54, Math.cos(a) * 0.13], [Math.PI / 2 - Math.cos(a) * 0.2, 0, -Math.sin(a) * 1.4]);
  }
  // 4 skeletal fingers + thumb curled around the club handle.
  for (let f = 0; f < 4; f++) {
    const fy = -0.03 + f * 0.032;
    part(grip, geo.sphere(0.019, 5, 4), oldBone, [-0.048, fy, 0.02]);
    part(grip, geo.tube([[-0.048, fy, 0.02], [0, fy, 0.06], [0.048, fy, 0.02]], 0.015, 8, 5), bone);
  }
  part(grip, geo.tube([[0.045, 0.085, 0.01], [0.02, 0.09, 0.058], [-0.03, 0.075, 0.052]], 0.017, 8, 5), oldBone);

  anchor(rightFore, ANCHOR_HAND, [0, -0.26, 0.06]);
  anchor(root, ANCHOR_HEAD, [0, 1.48, 0]);
  return { root, height: 1.48, radius: 0.54 };
}
