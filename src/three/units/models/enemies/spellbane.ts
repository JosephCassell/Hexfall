/** Spellbane Slayer: ironclad inquisitor in plate armor with an inquisitor helm and heavy broadsword. */

import * as THREE from 'three';
import { anchor, ANCHOR_HAND, ANCHOR_HEAD, geo, group, mat, mirrored, node, part, type ModelSpec } from '../kit';
import { eyes } from './common';

export function spellbane(color: string): ModelSpec {
  const root = new THREE.Group();
  const steel = mat(color, { metalness: 0.7, roughness: 0.4 });
  const darkSteel = mat('#1e293b', { metalness: 0.75, roughness: 0.45 });
  const leather = mat('#451a03', { roughness: 0.85 });
  const gold = mat('#d97706', { metalness: 0.75, roughness: 0.35 });

  mirrored((s) => {
    part(root, geo.box(0.08, 0.04, 0.16), darkSteel, [s * 0.1, 0.02, 0.03]);
    part(root, geo.cyl(0.06, 0.05, 0.42, 7), steel, [s * 0.1, 0.23, 0]);
    part(root, geo.dome(0.065, 8, 5), darkSteel, [s * 0.1, 0.38, 0.04], [0, 0, 0], [1, 1, 0.8]);
  });
  part(root, geo.lathe([[0.08, 0.42], [0.17, 0.48], [0.15, 0.58]], 10), darkSteel);
  // Heavy breastplate with crossed gold ward seals.
  part(root, geo.lathe([[0.1, 0.56], [0.18, 0.65], [0.19, 0.84], [0.12, 0.94], [0, 0.96]], 10), steel);
  part(root, geo.box(0.025, 0.28, 0.02), gold, [0, 0.74, 0.17], [0, 0, 0.6]);
  part(root, geo.box(0.025, 0.28, 0.02), gold, [0, 0.74, 0.17], [0, 0, -0.6]);
  part(root, geo.cape(0.42, 0.65, 0.1, 1.25, 0.02), leather, [0, 0.94, -0.12]);
  // Flared shoulder pauldrons with studs.
  mirrored((s) => {
    part(root, geo.dome(0.1, 8, 6), darkSteel, [s * 0.22, 0.9, 0], [0, 0, s * -0.45]);
    part(root, geo.sphere(0.025, 6, 4), gold, [s * 0.26, 0.95, 0]);
  });
  // Inquisitor helm: brimmed hat over a barred visor.
  part(root, geo.cyl(0.11, 0.1, 0.14, 10), steel, [0, 1.05, 0]);
  part(root, geo.lathe([[0.1, 0], [0.24, 0.02], [0.18, 0.08], [0.1, 0.12]], 12), darkSteel, [0, 1.1, 0]);
  part(root, geo.cone(0.12, 0.16, 10), darkSteel, [0, 1.2, 0]);
  part(root, geo.box(0.12, 0.035, 0.04), mat('#0f172a'), [0, 1.04, 0.1]);
  eyes(root, [0, 1.04, 0.11], '#fbbf24', 0.038, 0.015);
  // Left arm with heavy gauntlet.
  const left = group(root, [0.22, 0.88, 0], [-0.5, 0, 0.1]);
  part(left, geo.cyl(0.045, 0.04, 0.38, 7), steel, [0, -0.19, 0]);
  part(left, geo.box(0.07, 0.08, 0.07), darkSteel, [0, -0.4, 0.02]);
  // Right arm swinging the heavy broadsword (weapon node).
  const arm = node(root, 'weapon', [-0.22, 0.88, 0], [-0.6, 0, -0.2]);
  part(arm, geo.cyl(0.045, 0.04, 0.38, 7), steel, [0, -0.19, 0]);
  part(arm, geo.box(0.07, 0.08, 0.07), darkSteel, [0, -0.4, 0]);
  // Heavy broadsword.
  // Held point-up (arm -0.6 + grip 0.95: 0.35 rad off vertical).
  const grip = group(arm, [0, -0.44, 0.03], [0.95, 0, 0]);
  part(grip, geo.cyl(0.016, 0.016, 0.14, 6), leather, [0, -0.05, 0]);
  part(grip, geo.box(0.14, 0.024, 0.03), gold, [0, 0.03, 0]);
  part(grip, geo.slab([[-0.03, 0], [0.03, 0], [0.03, 0.55], [0, 0.65], [-0.03, 0.55]], 0.012, 0.003), steel, [0, 0.045, 0]);
  anchor(arm, ANCHOR_HAND, [0, -0.46, 0.04]);
  anchor(root, ANCHOR_HEAD, [0, 1.28, 0]);
  return { root, height: 1.28, radius: 0.36 };
}
