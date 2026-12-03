/** Voidplate Vanguard: towering obsidian-and-violet dread-knight with a horned helm, heavy void tower shield, and rift halberd. */

import * as THREE from 'three';
import { anchor, ANCHOR_HAND, ANCHOR_HEAD, geo, glow, group, mat, metal, mirrored, node, part, type ModelSpec } from '../kit';
import { eyes, limb } from './common';

export function voidVanguard(color: string): ModelSpec {
  const root = new THREE.Group();
  const obsidian = mat('#13111c', { roughness: 0.38, metalness: 0.45, flat: true });
  const darkPlate = metal('#272238');
  const violetTrim = mat(color, { roughness: 0.45, metalness: 0.35, flat: true });
  const riftGlow = glow('#c084fc', 3.0);
  const voidCore = glow(color, 2.4);

  // Heavy sabatons & armored greaves.
  mirrored((s) => {
    part(root, geo.box(0.14, 0.07, 0.22), darkPlate, [s * 0.14, 0.035, 0.03]);
    part(root, geo.cyl(0.075, 0.085, 0.34, 8), obsidian, [s * 0.14, 0.24, 0.01]);
    part(root, geo.cone(0.055, 0.12, 4), violetTrim, [s * 0.14, 0.42, 0.08], [Math.PI / 2, 0, 0]);
    part(root, geo.cyl(0.088, 0.075, 0.24, 8), darkPlate, [s * 0.14, 0.52, 0]);
  });

  // Armored tassets, rift girdle & void cape.
  part(root, geo.lathe([[0.22, 0.54], [0.25, 0.64], [0.19, 0.72]], 10), obsidian);
  part(root, geo.octa(0.055), riftGlow, [0, 0.66, 0.2]);
  part(root, geo.cape(0.48, 0.96, 0.14, 1.35, 0.05), violetTrim, [0, 1.12, -0.13]);

  // Dread-plate cuirass & glowing chest fissure.
  part(root, geo.box(0.4, 0.42, 0.26), obsidian, [0, 0.9, 0]);
  mirrored((s) => {
    part(root, geo.box(0.16, 0.3, 0.06), darkPlate, [s * 0.1, 0.92, 0.14], [0, s * -0.18, 0]);
  });
  part(root, geo.octa(0.065), voidCore, [0, 0.92, 0.15]);

  // Spiked abyssal pauldrons.
  mirrored((s) => {
    part(root, geo.dome(0.145, 10, 6), obsidian, [s * 0.28, 1.08, 0], [0, 0, s * -0.35]);
    part(root, geo.torus(0.14, 0.02, Math.PI, 10), violetTrim, [s * 0.28, 1.06, 0], [0, Math.PI / 2, s * -0.35]);
    part(root, geo.cone(0.045, 0.2, 5), darkPlate, [s * 0.34, 1.2, -0.02], [0, 0, s * -0.45]);
  });

  // Horned dread-helm & glowing visor slits.
  part(root, geo.cyl(0.115, 0.13, 0.22, 10), obsidian, [0, 1.23, 0.01]);
  part(root, geo.dome(0.12, 10, 6), darkPlate, [0, 1.33, 0.01]);
  part(root, geo.box(0.16, 0.12, 0.05), darkPlate, [0, 1.22, 0.11]);
  eyes(root, [0, 1.24, 0.14], '#e879f9', 0.042, 0.018);
  mirrored((s) => {
    part(root, geo.tube([[s * 0.1, 1.3, 0], [s * 0.2, 1.4, -0.02], [s * 0.16, 1.5, 0.05]], 0.026, 10, 6), violetTrim);
  });

  // Left arm (+x) & heavy void tower shield (+x/+z).
  limb(root, [0.28, 1.04, 0.02], [-0.55, 0, 0.16], 0.42, 0.048, '#272238');
  const shield = group(root, [0.22, 0.72, 0.3], [0, -0.28, 0]);
  part(shield, geo.box(0.46, 0.88, 0.06), obsidian);
  part(shield, geo.box(0.5, 0.1, 0.075), darkPlate, [0, 0.4, 0]);
  part(shield, geo.box(0.5, 0.1, 0.075), darkPlate, [0, -0.4, 0]);
  part(shield, geo.box(0.34, 0.68, 0.02), violetTrim, [0, 0, 0.035]);
  part(shield, geo.octa(0.085), riftGlow, [0, 0.04, 0.055]);

  // Right arm ('weapon' at -x) & rift-edged halberd.
  const weapon = node(root, 'weapon', [-0.29, 1.05, 0.02], [-0.42, 0, -0.12]);
  part(weapon, geo.cyl(0.055, 0.046, 0.42, 8), darkPlate, [0, -0.2, 0]);
  const grip = group(weapon, [0, -0.38, 0.04], [0.75, 0, 0]);
  part(grip, geo.cyl(0.022, 0.024, 1.38, 8), darkPlate, [0, 0.34, 0]);
  part(
    grip,
    geo.slab(
      [
        [0, 0.72],
        [-0.22, 0.82],
        [-0.26, 1.02],
        [-0.08, 1.1],
        [0, 0.98],
      ],
      0.028,
      0.006,
    ),
    riftGlow,
    [0, 0, 0],
    [0, Math.PI / 2, 0],
  );
  part(grip, geo.cone(0.035, 0.18, 4), violetTrim, [0, 0.92, -0.1], [-Math.PI / 2, 0, 0]);
  part(grip, geo.cone(0.045, 0.26, 4), riftGlow, [0, 1.15, 0]);

  anchor(grip, ANCHOR_HAND, [0, 0.95, 0]);
  anchor(root, ANCHOR_HEAD, [0, 1.52, 0]);
  return { root, height: 1.52, radius: 0.46 };
}
