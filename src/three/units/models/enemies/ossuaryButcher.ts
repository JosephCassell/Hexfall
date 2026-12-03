/** Ossuary Butcher: massive bloodied-apron abomination with a horned iron mask, meat hook and huge cleaver. */

import * as THREE from 'three';
import { anchor, ANCHOR_HAND, ANCHOR_HEAD, geo, group, mat, metal, mirrored, node, PAL, part, type ModelSpec, type Vec2 } from '../kit';
import { eyes } from './common';

export function ossuaryButcher(color: string): ModelSpec {
  const root = new THREE.Group();
  const flesh = mat('#d6c7bc', { roughness: 0.72, flat: true });
  const apron = mat('#451a03', { roughness: 0.8, doubleSide: true });
  const gore = mat(color, { roughness: 0.45, doubleSide: true });
  const iron = metal('#3f3f46');
  const steel = metal('#cbd5e1');
  const bone = mat(PAL.bone, { roughness: 0.65 });

  // Heavy iron-shod boots & thick abomination legs.
  mirrored((s) => {
    part(root, geo.box(0.15, 0.08, 0.23), iron, [s * 0.18, 0.04, 0.035]);
    part(root, geo.cyl(0.095, 0.08, 0.48, 8), flesh, [s * 0.18, 0.3, 0]);
    part(root, geo.cyl(0.088, 0.082, 0.22, 8), apron, [s * 0.18, 0.17, 0.01]);
  });

  // Bloated gut, massive hunched shoulders & blood-soaked leather butcher apron.
  part(root, geo.sphere(0.31, 12, 10), flesh, [0, 0.84, 0.05], [0, 0, 0], [1.1, 1.12, 0.98]);
  part(root, geo.sphere(0.28, 12, 10), flesh, [0, 1.08, 0], [0.15, 0, 0], [1.22, 0.88, 0.92]);
  part(root, geo.box(0.38, 0.36, 0.05), apron, [0, 0.96, 0.27], [-0.12, 0, 0]);
  part(root, geo.box(0.3, 0.24, 0.02), gore, [0.02, 0.92, 0.295], [-0.12, 0, 0.08]);
  part(root, geo.cape(0.48, 0.56, 0.06, 1.18, 0.04), apron, [0, 0.82, 0.31], [0, Math.PI, 0]);
  part(root, geo.cape(0.38, 0.46, 0.05, 1.12, 0.05), gore, [0, 0.78, 0.325], [0, Math.PI, 0]);
  mirrored((s) => {
    part(root, geo.box(0.055, 0.38, 0.28), apron, [s * 0.14, 1.14, 0.02], [0, 0, s * 0.25]);
    part(root, geo.sphere(0.145, 10, 8), flesh, [s * 0.36, 1.12, 0.02]);
  });
  part(root, geo.dome(0.15, 10, 6), iron, [-0.36, 1.16, 0.02], [0, 0, 0.35]);
  part(root, geo.torus(0.3, 0.022, Math.PI * 2, 14), iron, [0, 0.72, 0.03], [Math.PI / 2, 0, 0], [1.08, 0.98, 1]);
  part(root, geo.sphere(0.065, 8, 6), bone, [0.28, 0.66, 0.18]);

  // Horned iron executioner mask.
  part(root, geo.sphere(0.16, 8, 6), flesh, [0, 1.26, -0.04]);
  part(root, geo.cyl(0.125, 0.14, 0.24, 10), iron, [0, 1.36, 0.05]);
  part(root, geo.dome(0.126, 10, 6), iron, [0, 1.47, 0.05]);
  part(root, geo.box(0.18, 0.09, 0.05), iron, [0, 1.31, 0.17]);
  eyes(root, [0, 1.39, 0.175], color, 0.046, 0.02);
  mirrored((s) => {
    part(root, geo.tube([[s * 0.11, 1.44, 0.05], [s * 0.24, 1.49, 0.08], [s * 0.28, 1.58, 0.14]], 0.028, 8, 6), bone);
  });

  // Left arm (+x) wielding the rusted meat hook.
  const leftArm = group(root, [0.38, 1.08, 0.04], [-0.6, 0, 0.2]);
  part(leftArm, geo.cyl(0.085, 0.072, 0.44, 8), flesh, [0, -0.2, 0]);
  part(leftArm, geo.sphere(0.075, 8, 6), flesh, [0, -0.44, 0]);
  const hook = group(leftArm, [0, -0.46, 0.04], [1.05, 0, 0]);
  part(hook, geo.box(0.14, 0.035, 0.035), iron);
  part(hook, geo.cyl(0.02, 0.022, 0.34, 7), iron, [0, 0.18, 0]);
  part(hook, geo.torus(0.11, 0.022, Math.PI * 1.35, 12), iron, [0, 0.44, -0.02], [0, Math.PI / 2, -0.35]);
  part(hook, geo.cone(0.026, 0.1, 5), steel, [0, 0.42, -0.13], [-Math.PI * 0.72, 0, 0]);
  part(hook, geo.sphere(0.028, 6, 5), gore, [0, 0.52, 0.04]);

  // Right arm ('weapon' at -x) wielding a colossal bloodied butcher cleaver.
  const weapon = node(root, 'weapon', [-0.38, 1.08, 0.04], [-0.55, 0, -0.18]);
  part(weapon, geo.cyl(0.09, 0.075, 0.46, 8), flesh, [0, -0.22, 0]);
  part(weapon, geo.sphere(0.078, 8, 6), flesh, [0, -0.46, 0]);

  const cleaver = group(weapon, [0, -0.48, 0.04], [0.95, 0, 0]);
  part(cleaver, geo.cyl(0.028, 0.032, 0.34, 7), apron, [0, 0.04, 0]);
  part(cleaver, geo.sphere(0.042, 6, 5), iron, [0, -0.14, 0]);
  const bladeShape: Vec2[] = [
    [-0.06, 0.2],
    [0.2, 0.22],
    [0.25, 0.88],
    [-0.05, 0.92],
  ];
  part(cleaver, geo.slab(bladeShape, 0.035, 0.006), iron, [0, 0, 0], [0, -Math.PI / 2, 0]);
  part(cleaver, geo.box(0.022, 0.66, 0.06), steel, [0, 0.55, 0.2]);
  part(cleaver, geo.box(0.026, 0.52, 0.045), gore, [0, 0.56, 0.21]);
  part(cleaver, geo.cyl(0.032, 0.032, 0.05, 8), apron, [0, 0.82, 0.08], [0, 0, Math.PI / 2]);

  anchor(weapon, ANCHOR_HAND, [0, -0.48, 0.06]);
  anchor(root, ANCHOR_HEAD, [0, 1.62, 0]);
  return { root, height: 1.62, radius: 0.48 };
}
