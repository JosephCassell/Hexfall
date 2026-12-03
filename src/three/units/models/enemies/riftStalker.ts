/** Rift Stalker: sleek hunched dimensional predator with jagged back phase-shards, hooded mask, and twin glowing void-blades. */

import * as THREE from 'three';
import { anchor, ANCHOR_HAND, ANCHOR_HEAD, geo, glow, group, idle, mat, metal, mirrored, node, part, type ModelSpec } from '../kit';
import { eyes } from './common';

export function riftStalker(color: string): ModelSpec {
  const root = new THREE.Group();
  const carapace = mat('#1a1429', { roughness: 0.42, metalness: 0.3, flat: true });
  const shroud = mat('#2e1065', { roughness: 0.78, flat: true });
  const darkSteel = metal('#3b3355');
  const voidBlade = glow(color, 3.1);
  const phaseGlow = glow('#e879f9', 2.6);

  // Crouched digitigrade predator legs.
  mirrored((s) => {
    part(root, geo.box(0.09, 0.045, 0.18), carapace, [s * 0.13, 0.025, 0.05]);
    part(root, geo.cyl(0.038, 0.032, 0.28, 7), carapace, [s * 0.13, 0.17, -0.01], [-0.32, 0, 0]);
    part(root, geo.cyl(0.052, 0.04, 0.28, 7), darkSteel, [s * 0.13, 0.39, 0.02], [0.38, 0, 0]);
  });

  // Sleek hunched thorax & tattered shadow cloak.
  part(root, geo.cyl(0.11, 0.13, 0.16, 8), carapace, [0, 0.54, -0.02]);
  const torso = group(root, [0, 0.62, -0.02], [0.34, 0, 0]);
  part(torso, geo.cyl(0.16, 0.11, 0.36, 8), carapace, [0, 0.18, 0]);
  part(torso, geo.octa(0.055), phaseGlow, [0, 0.22, 0.13]);
  part(root, geo.cape(0.38, 0.74, 0.18, 1.35, 0.07), shroud, [0, 0.94, -0.08]);

  // Jagged phase-shards erupting along the spine.
  const shards = idle(node(root, 'shards', [0, 0.92, -0.1]), { bob: 0.025, bobSpeed: 2.8 });
  part(shards, geo.cone(0.05, 0.32, 4), voidBlade, [0, 0.12, -0.04], [-0.55, 0, 0]);
  mirrored((s) => {
    part(shards, geo.cone(0.042, 0.28, 4), phaseGlow, [s * 0.12, 0.08, -0.02], [-0.45, 0, s * -0.38]);
    part(shards, geo.cone(0.035, 0.22, 4), voidBlade, [s * 0.09, -0.06, -0.06], [-0.65, 0, s * -0.25]);
  });

  // Hooded predator mask & four hunting eyes.
  const head = group(root, [0, 1.0, 0.13], [0.18, 0, 0]);
  part(head, geo.cone(0.13, 0.26, 8), shroud, [0, 0.06, -0.02], [-0.25, 0, 0]);
  part(head, geo.octa(0.095), darkSteel, [0, -0.01, 0.03], [0, 0, 0], [0.85, 1.05, 0.95]);
  eyes(head, [0, 0.01, 0.11], '#f0abfc', 0.038, 0.016);
  eyes(head, [0, -0.025, 0.105], color, 0.024, 0.012);

  // Left arm (+x) with off-hand glowing void-blade.
  const leftArm = group(root, [0.2, 0.88, 0.08], [-0.55, 0, 0.24]);
  part(leftArm, geo.cyl(0.042, 0.034, 0.36, 7), carapace, [0, -0.18, 0]);
  part(leftArm, geo.box(0.03, 0.16, 0.07), darkSteel, [0.03, -0.24, -0.02]);
  part(
    leftArm,
    geo.slab(
      [
        [0, -0.04],
        [0.06, 0.18],
        [0.02, 0.48],
        [-0.03, 0.2],
      ],
      0.02,
      0.004,
    ),
    voidBlade,
    [0, -0.36, 0.04],
    [1.25, 0, 0],
  );

  // Right arm ('weapon' at -x) with primary dimensional void-blade.
  const weapon = node(root, 'weapon', [-0.2, 0.88, 0.08], [-0.75, 0, -0.2]);
  part(weapon, geo.cyl(0.042, 0.034, 0.36, 7), carapace, [0, -0.18, 0]);
  part(weapon, geo.box(0.03, 0.16, 0.07), darkSteel, [-0.03, -0.24, -0.02]);
  part(
    weapon,
    geo.slab(
      [
        [0, -0.04],
        [0.065, 0.2],
        [0.02, 0.54],
        [-0.035, 0.22],
      ],
      0.022,
      0.004,
    ),
    voidBlade,
    [0, -0.36, 0.04],
    [1.35, 0, 0],
  );
  part(weapon, geo.octa(0.04), phaseGlow, [0, -0.36, 0.03]);

  anchor(weapon, ANCHOR_HAND, [0, -0.36, 0.28]);
  anchor(root, ANCHOR_HEAD, [0, 1.22, 0]);
  return { root, height: 1.22, radius: 0.35 };
}
