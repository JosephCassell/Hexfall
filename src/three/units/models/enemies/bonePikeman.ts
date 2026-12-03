/** Ossuary Pikeman: skeleton legionary with a kettle helm, iron buckler and upward-angled two-hex bone sarissa. */

import * as THREE from 'three';
import { anchor, ANCHOR_HAND, ANCHOR_HEAD, geo, group, mat, metal, mirrored, node, PAL, part, type ModelSpec } from '../kit';
import { limb, ribcage, skull, spine } from './common';

export function bonePikeman(color: string): ModelSpec {
  const root = new THREE.Group();
  const bone = mat(color, { roughness: 0.62 });
  const oldBone = mat(PAL.oldBone, { roughness: 0.7, flat: true });
  const iron = metal('#475569');
  const bronze = metal('#a16207');
  const tatter = mat('#57534e', { roughness: 0.85, doubleSide: true });

  // Skeletal legs & strapped iron greaves.
  mirrored((s) => {
    part(root, geo.box(0.085, 0.045, 0.15), iron, [s * 0.095, 0.0225, 0.025]);
    limb(root, [s * 0.095, 0.48, 0], [0, 0, 0], 0.44, 0.034, color);
    part(root, geo.cyl(0.044, 0.038, 0.18, 8), iron, [s * 0.095, 0.16, 0.01]);
  });

  // Pelvis, ragged legionary waist cloth, spine & ribcage.
  part(root, geo.box(0.22, 0.08, 0.13), oldBone, [0, 0.49, 0]);
  part(root, geo.cape(0.28, 0.24, 0.05, 1.15, 0.04), tatter, [0, 0.49, -0.06]);
  spine(root, [0, 0.52, -0.03], 6, 0.065, PAL.oldBone, 0.028);
  ribcage(root, [0, 0.62, -0.01], 0.125, 4, color);
  part(root, geo.cyl(0.11, 0.14, 0.07, 10), iron, [0, 0.91, 0]);
  mirrored((s) => part(root, geo.dome(0.075, 8, 5), iron, [s * 0.18, 0.89, 0], [0, 0, s * -0.35]));

  // Skull crowned with a wide-brimmed legionary kettle helm.
  skull(root, [0, 1.05, 0.01], 0.1, color, '#f59e0b');
  part(root, geo.cyl(0.115, 0.19, 0.045, 14), iron, [0, 1.11, 0]);
  part(root, geo.dome(0.115, 12, 7), iron, [0, 1.12, 0]);
  part(root, geo.torus(0.116, 0.012, Math.PI * 2, 14), bronze, [0, 1.125, 0], [Math.PI / 2, 0, 0]);
  part(root, geo.box(0.025, 0.05, 0.22), bronze, [0, 1.23, 0]);

  // Left arm (+x) carrying a round iron buckler.
  const leftArm = limb(root, [0.18, 0.87, 0], [-0.75, 0, 0.18], 0.34, 0.03, color);
  const buckler = group(leftArm, [0.03, -0.28, 0.05], [0.4, -0.35, 0]);
  part(buckler, geo.cyl(0.16, 0.16, 0.025, 14), iron, [0, 0, 0], [Math.PI / 2, 0, 0]);
  part(buckler, geo.torus(0.16, 0.016, Math.PI * 2, 14), bronze, [0, 0, 0.01]);
  part(buckler, geo.dome(0.055, 8, 5), bronze, [0, 0, 0.012], [Math.PI / 2, 0, 0]);

  // Right arm ('weapon' at -x) thrusting a long two-hex bone sarissa angled upward (butt at y ~ 0.28).
  const arm = node(root, 'weapon', [-0.19, 0.87, 0], [-0.55, 0, -0.1]);
  part(arm, geo.cyl(0.032, 0.026, 0.18, 6), bone, [0, -0.09, 0]);
  part(arm, geo.sphere(0.035, 6, 5), oldBone, [0, -0.19, 0]);
  part(arm, geo.cyl(0.026, 0.022, 0.18, 6), bone, [0, -0.29, 0]);

  const pike = group(arm, [0, -0.36, 0.02], [1.22, 0, 0]);
  part(pike, geo.cone(0.036, 0.12, 6), bronze, [0, -0.3, 0], [Math.PI, 0, 0]);
  part(pike, geo.cyl(0.018, 0.026, 1.56, 7), oldBone, [0, 0.48, 0]);
  for (const y of [0.05, 0.5, 0.95]) {
    part(pike, geo.torus(0.028, 0.01, Math.PI * 2, 8), bone, [0, y, 0], [Math.PI / 2, 0, 0]);
  }
  part(pike, geo.cyl(0.03, 0.022, 0.1, 7), iron, [0, 1.28, 0]);
  mirrored((s) => part(pike, geo.cone(0.018, 0.14, 4), bone, [s * 0.032, 1.32, 0], [0, 0, s * 0.45]));
  part(pike, geo.cone(0.038, 0.34, 4), bone, [0, 1.48, 0]);

  anchor(arm, ANCHOR_HAND, [0, -0.36, 0.04]);
  anchor(root, ANCHOR_HEAD, [0, 1.3, 0]);
  return { root, height: 1.3, radius: 0.34 };
}
