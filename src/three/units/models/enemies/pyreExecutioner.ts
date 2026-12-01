/** Pyrebound Executioner: towering molten-iron juggernaut with a glowing executioner blade. */

import * as THREE from 'three';
import { anchor, ANCHOR_HAND, ANCHOR_HEAD, geo, glow, group, metal, mirrored, node, part, type ModelSpec } from '../kit';
import { eyes, limb } from './common';

export function pyreExecutioner(color: string): ModelSpec {
  const root = new THREE.Group();
  const iron = metal('#292524');
  const bronze = metal('#7c2d12');
  const magma = glow(color, 3.0);

  // Heavy legs.
  mirrored((s) => {
    part(root, geo.box(0.14, 0.07, 0.2), iron, [s * 0.16, 0.035, 0.03]);
    limb(root, [s * 0.16, 0.52, 0], [0, 0, 0], 0.48, 0.075, '#292524');
  });
  // Furnace chest with glowing grate.
  part(root, geo.box(0.42, 0.46, 0.3), iron, [0, 0.78, 0]);
  part(root, geo.box(0.24, 0.22, 0.04), magma, [0, 0.8, 0.15]);
  part(root, geo.box(0.28, 0.04, 0.06), iron, [0, 0.8, 0.155]);
  // Spiked pauldrons.
  mirrored((s) => {
    part(root, geo.dome(0.14, 10, 6), bronze, [s * 0.3, 1.02, 0], [0, 0, s * -0.3]);
    part(root, geo.cone(0.035, 0.14, 5), iron, [s * 0.32, 1.15, 0]);
  });
  // Horned iron helm.
  part(root, geo.box(0.2, 0.22, 0.2), iron, [0, 1.14, 0.02]);
  mirrored((s) => part(root, geo.cone(0.035, 0.18, 6), bronze, [s * 0.12, 1.24, 0.02], [0, 0, s * -0.5]));
  eyes(root, [0, 1.15, 0.125], '#fb923c', 0.045, 0.018);
  // Left arm.
  limb(root, [0.32, 0.94, 0], [-0.3, 0, 0.18], 0.44, 0.06, '#292524');
  // Right arm + molten executioner cleaver.
  const arm = node(root, 'weapon', [-0.32, 0.94, 0], [-0.5, 0, -0.15]);
  part(arm, geo.cyl(0.06, 0.055, 0.44, 6), iron, [0, -0.22, 0]);
  const grip = group(arm, [0, -0.46, 0.03], [0.85, 0, 0]);
  part(grip, geo.cyl(0.022, 0.022, 0.55, 6), bronze, [0, 0.18, 0]);
  part(grip, geo.box(0.05, 0.62, 0.18), iron, [0, 0.56, 0.04]);
  part(grip, geo.box(0.02, 0.6, 0.04), magma, [0, 0.56, 0.135]);
  anchor(arm, ANCHOR_HAND, [0, -0.46, 0.04]);
  anchor(root, ANCHOR_HEAD, [0, 1.32, 0]);
  return { root, height: 1.32, radius: 0.46 };
}
