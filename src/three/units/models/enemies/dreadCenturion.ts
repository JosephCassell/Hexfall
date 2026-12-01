/** Dread Centurion: armored phalanx commander with a plumed helm, tower shield and long pike. */

import * as THREE from 'three';
import { anchor, ANCHOR_HAND, ANCHOR_HEAD, geo, glow, group, mat, metal, mirrored, node, part, type ModelSpec } from '../kit';
import { eyes, limb } from './common';

export function dreadCenturion(color: string): ModelSpec {
  const root = new THREE.Group();
  const steel = metal(color);
  const darkIron = metal('#334155');
  const plume = mat('#dc2626', { roughness: 0.7 });
  const trim = glow('#f59e0b', 1.4);

  // Armored greaves & boots.
  mirrored((s) => {
    part(root, geo.box(0.1, 0.05, 0.17), darkIron, [s * 0.1, 0.025, 0.03]);
    limb(root, [s * 0.1, 0.48, 0], [0, 0, 0], 0.44, 0.048, '#475569');
  });
  // Armored tassets / skirt.
  part(root, geo.lathe([[0.08, 0.42], [0.17, 0.48], [0.15, 0.58]], 10), darkIron);
  // Breastplate + gold trim.
  part(root, geo.box(0.3, 0.36, 0.22), steel, [0, 0.76, 0]);
  part(root, geo.box(0.22, 0.04, 0.23), trim, [0, 0.82, 0]);
  // Pauldrons.
  mirrored((s) => part(root, geo.dome(0.1, 10, 6), steel, [s * 0.21, 0.94, 0], [0, 0, s * -0.35]));
  // Crested Centurion helm.
  part(root, geo.cyl(0.11, 0.12, 0.22, 10), steel, [0, 1.08, 0]);
  part(root, geo.dome(0.115, 10, 6), steel, [0, 1.18, 0]);
  part(root, geo.box(0.04, 0.12, 0.28), plume, [0, 1.29, -0.01]);
  eyes(root, [0, 1.09, 0.115], '#fbbf24', 0.04, 0.015);
  // Left arm + heavy tower shield.
  limb(root, [0.21, 0.9, 0], [-0.65, 0, 0.15], 0.34, 0.035, '#475569');
  part(root, geo.box(0.42, 0.72, 0.05), darkIron, [0.18, 0.64, 0.32], [0, -0.25, 0]);
  part(root, geo.box(0.34, 0.62, 0.02), trim, [0.18, 0.64, 0.345], [0, -0.25, 0]);
  // Right arm + long phalanx pike.
  const arm = node(root, 'weapon', [-0.22, 0.9, 0], [-0.45, 0, -0.15]);
  part(arm, geo.cyl(0.035, 0.03, 0.38, 6), steel, [0, -0.19, 0]);
  const grip = group(arm, [0, -0.4, 0.03], [1.1, 0, 0]);
  part(grip, geo.cyl(0.018, 0.018, 1.25, 6), darkIron, [0, 0.35, 0]);
  part(grip, geo.cone(0.045, 0.22, 4), steel, [0, 1.05, 0]);
  anchor(arm, ANCHOR_HAND, [0, -0.4, 0.04]);
  anchor(root, ANCHOR_HEAD, [0, 1.36, 0]);
  return { root, height: 1.36, radius: 0.38 };
}
