/** Undying Monarch (Act II boss): an ancient armored sovereign with gilded crown, tower shield, and greatsword. */

import * as THREE from 'three';
import { anchor, ANCHOR_HAND, ANCHOR_HEAD, geo, glow, group, idle, mat, metal, mirrored, node, PAL, part, type ModelSpec } from '../kit';
import { limb, skull } from './common';

export function boneMonarch(color: string): ModelSpec {
  const root = new THREE.Group();
  const plate = metal('#475569');
  const gold = metal(PAL.gold);
  const mantle = mat('#7f1d1d', { roughness: 0.8, flat: true });
  const soul = glow(color, 3.0);

  // Armored greaves and sabatons.
  mirrored((s) => {
    part(root, geo.box(0.18, 0.09, 0.28), plate, [s * 0.22, 0.045, 0.05]);
    part(root, geo.cyl(0.12, 0.1, 0.56, 8), plate, [s * 0.22, 0.36, 0]);
    part(root, geo.sphere(0.11, 8, 6), gold, [s * 0.22, 0.64, 0.04]);
  });

  // Royal tassets, cuirass, glowing sovereign heart, and sweeping crimson cape.
  part(root, geo.lathe([[0.22, 0.66], [0.34, 0.78], [0.28, 1.02], [0.36, 1.38], [0.24, 1.54]], 10), plate);
  part(root, geo.cape(0.72, 1.38, 0.2, 1.45, 0.04), mantle, [0, 1.48, -0.18]);
  part(root, geo.torus(0.3, 0.032, Math.PI * 2, 14), gold, [0, 0.96, 0], [Math.PI / 2, 0, 0]);
  part(root, geo.octa(0.11), soul, [0, 1.24, 0.28]);

  // Layered gilded pauldrons.
  mirrored((s) => {
    part(root, geo.dome(0.23, 10, 6), plate, [s * 0.48, 1.44, 0], [0, 0, s * -0.38]);
    part(root, geo.torus(0.22, 0.024, Math.PI, 10), gold, [s * 0.48, 1.44, 0], [Math.PI / 2, 0, s * -0.38]);
    part(root, geo.cone(0.05, 0.26, 5), gold, [s * 0.5, 1.64, -0.02], [0, 0, s * -0.25]);
  });

  // Skull of the sovereign crowned with tall golden spires & a floating royal sigil.
  skull(root, [0, 1.68, 0.08], 0.16, PAL.bone, color);
  part(root, geo.cyl(0.16, 0.15, 0.1, 8), gold, [0, 1.82, 0.06]);
  for (let i = 0; i < 5; i++) {
    const a = ((i - 2) / 4) * Math.PI * 0.9;
    part(root, geo.cone(0.035, i === 2 ? 0.22 : 0.15, 4), gold, [Math.sin(a) * 0.15, 1.93, 0.06 + Math.cos(a) * 0.15]);
  }
  const crest = idle(node(root, 'crest', [0, 1.92, -0.14]), { bob: 0.025, bobSpeed: 1.8 });
  part(crest, geo.octa(0.065), soul);

  // Left arm (+x): gilded tower shield guarding the front-left arc.
  const left = group(root, [0.54, 1.38, 0.08], [-0.35, 0.25, 0.18]);
  limb(left, [0, 0, 0], [0, 0, 0], 0.68, 0.085, PAL.bone);
  part(left, geo.box(0.42, 0.78, 0.07), plate, [0.08, -0.44, 0.22], [0, -0.35, 0]);
  part(left, geo.box(0.46, 0.08, 0.09), gold, [0.08, -0.08, 0.22], [0, -0.35, 0]);
  part(left, geo.box(0.46, 0.08, 0.09), gold, [0.08, -0.8, 0.22], [0, -0.35, 0]);
  part(left, geo.octa(0.08), soul, [0.08, -0.44, 0.27]);

  // Right arm ('weapon' at -x): colossal gilded broadsword.
  const weapon = node(root, 'weapon', [-0.56, 1.38, 0.08], [-0.65, 0, -0.15]);
  limb(weapon, [0, 0, 0], [0, 0, 0], 0.68, 0.085, PAL.bone);
  part(weapon, geo.cyl(0.035, 0.035, 0.28, 6), gold, [0, -0.7, 0.08], [Math.PI / 2, 0, 0]);
  part(weapon, geo.box(0.34, 0.05, 0.07), gold, [0, -0.7, 0.2], [Math.PI / 2, 0, 0]);
  part(weapon, geo.box(0.11, 0.03, 0.96), plate, [0, -0.7, 0.7], [0, 0, 0]);
  part(weapon, geo.cone(0.078, 0.22, 4), gold, [0, -0.7, 1.26], [Math.PI / 2, Math.PI / 4, 0]);

  anchor(weapon, ANCHOR_HAND, [0, -0.7, 0.45]);
  anchor(root, ANCHOR_HEAD, [0, 2.04, 0]);
  return { root, height: 2.04, radius: 0.64 };
}
