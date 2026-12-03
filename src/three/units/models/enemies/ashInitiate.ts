/** Ash Initiate: hooded pyre cultist in soot-dark robes with ember trim and a glowing iron brazier staff. */

import * as THREE from 'three';
import { anchor, ANCHOR_HAND, ANCHOR_HEAD, geo, glow, group, idle, mat, metal, node, part, type ModelSpec } from '../kit';
import { eyes } from './common';

export function ashInitiate(color: string): ModelSpec {
  const root = new THREE.Group();
  const robe = mat('#1c1917', { roughness: 0.82 });
  const cloak = mat('#292524', { roughness: 0.78, doubleSide: true });
  const iron = metal('#44403c');
  const ash = mat('#a8a29e', { roughness: 0.75 });
  const ember = glow(color, 2.8);

  // Soot-black robes, ember-trimmed hem & ritual stole.
  part(
    root,
    geo.lathe(
      [
        [0.22, 0.01],
        [0.2, 0.14],
        [0.14, 0.48],
        [0.16, 0.78],
        [0.13, 0.94],
      ],
      14,
    ),
    robe,
  );
  part(root, geo.torus(0.21, 0.012, Math.PI * 2, 16), ember, [0, 0.035, 0], [Math.PI / 2, 0, 0]);
  part(root, geo.box(0.11, 0.56, 0.02), cloak, [0, 0.46, 0.155], [-0.08, 0, 0]);
  part(root, geo.box(0.04, 0.48, 0.024), ember, [0, 0.47, 0.16], [-0.08, 0, 0]);
  part(root, geo.cyl(0.15, 0.23, 0.16, 12), cloak, [0, 0.88, 0]);
  part(root, geo.cape(0.42, 0.72, 0.12, 1.3, 0.05), cloak, [0, 0.9, -0.11]);
  part(root, geo.torus(0.145, 0.016, Math.PI * 2, 12), iron, [0, 0.56, 0], [Math.PI / 2, 0, 0]);

  // Pointed pyre cowl & ash-wrapped face mask.
  part(root, geo.dome(0.135, 12, 8), cloak, [0, 1.0, -0.01], [0.12, 0, 0], [0.96, 1.18, 1.08]);
  part(root, geo.cone(0.08, 0.18, 8), cloak, [0, 1.16, -0.06], [-0.45, 0, 0]);
  part(root, geo.box(0.16, 0.16, 0.1), robe, [0, 1.02, 0.05]);
  part(root, geo.sphere(0.085, 10, 8), ash, [0, 1.02, 0.05], [0, 0, 0], [0.88, 1.05, 0.85]);
  eyes(root, [0, 1.03, 0.125], color, 0.034, 0.016);

  // Left arm (+x) conjuring a floating ember mote.
  const leftArm = group(root, [0.18, 0.86, 0.02], [-0.85, 0, 0.22]);
  part(leftArm, geo.cone(0.065, 0.36, 8), robe, [0, -0.18, 0]);
  part(leftArm, geo.sphere(0.032, 6, 5), ash, [0, -0.37, 0]);
  const cinder = idle(node(root, 'cinder', [0.24, 0.92, 0.3]), { bob: 0.025, bobSpeed: 2.8, spin: 1.6 });
  part(cinder, geo.octa(0.048), ember);

  // Right arm ('weapon' at -x) holding the glowing wrought-iron brazier staff.
  const weapon = node(root, 'weapon', [-0.19, 0.86, 0.02], [-0.45, 0, -0.12]);
  part(weapon, geo.cone(0.065, 0.34, 8), robe, [0, -0.17, 0]);
  part(weapon, geo.sphere(0.032, 6, 5), ash, [0, -0.34, 0]);

  const staff = group(weapon, [0, -0.32, 0.04], [0.52, 0, 0]);
  part(staff, geo.cyl(0.02, 0.018, 1.05, 7), iron, [0, 0.12, 0]);
  part(
    staff,
    geo.lathe(
      [
        [0.02, 0.62],
        [0.085, 0.67],
        [0.105, 0.76],
        [0.09, 0.78],
      ],
      8,
    ),
    iron,
  );
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2;
    part(staff, geo.box(0.016, 0.14, 0.016), iron, [Math.cos(a) * 0.095, 0.78, Math.sin(a) * 0.095]);
  }
  part(staff, geo.dome(0.082, 8, 5), ember, [0, 0.73, 0]);
  part(staff, geo.cone(0.055, 0.18, 5), ember, [0, 0.84, 0]);

  anchor(weapon, ANCHOR_HAND, [0, 0.36, 0.12]);
  anchor(root, ANCHOR_HEAD, [0, 1.26, 0]);
  return { root, height: 1.26, radius: 0.32 };
}
