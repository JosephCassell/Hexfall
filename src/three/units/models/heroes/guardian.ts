/** Guardian: plate armour, great helm with plume, tower shield (left), longsword (right). */

import * as THREE from 'three';
import { anchor, ANCHOR_HAND, ANCHOR_HEAD, geo, mat, metal, mirrored, node, PAL, part, type ModelSpec } from '../kit';
import { arm, boots, legs } from './common';

export function guardian(color: string, accent: string): ModelSpec {
  const root = new THREE.Group();
  const steel = metal();
  const dark = metal(PAL.darkSteel);
  const team = mat(color, { roughness: 0.55, metalness: 0.15 });
  const gold = metal(PAL.gold);

  boots(root, PAL.iron, 0.12, 0.22);
  mirrored((s) => part(root, geo.cyl(0.08, 0.072, 0.2, 10), steel, [s * 0.12, 0.2, 0.01], [0, 0, 0], [1, 1, 1.1]));
  legs(root, PAL.darkSteel, 0.12, 0.3, 0.46);
  // Plated skirt, tabard panels front and back.
  part(root, geo.lathe([[0.2, 0.56], [0.27, 0.38], [0.29, 0.34]], 16), dark);
  for (const z of [0.21, -0.21]) {
    part(root, geo.slab([[-0.11, 0], [0.11, 0], [0.11, -0.3], [0, -0.38], [-0.11, -0.3]], 0.02), team, [0, 0.66, z]);
  }
  // Breastplate (flattened barrel), belt and buckle, chest emblem.
  part(root, geo.lathe([[0.0, 0.5], [0.22, 0.5], [0.27, 0.6], [0.29, 0.74], [0.25, 0.86], [0.15, 0.92], [0, 0.93]], 18), steel, [0, 0, 0], [0, 0, 0], [1, 1, 0.78]);
  part(root, geo.torus(0.235, 0.028, Math.PI * 2, 20), mat(PAL.leather), [0, 0.52, 0], [Math.PI / 2, 0, 0], [1, 0.8, 1]);
  part(root, geo.box(0.08, 0.06, 0.03), gold, [0, 0.52, 0.2]);
  part(root, geo.slab([[-0.05, 0.08], [0.05, 0.08], [0.05, -0.02], [0, -0.08], [-0.05, -0.02]], 0.015), mat(accent, { metalness: 0.4, roughness: 0.4 }), [0, 0.74, 0.225]);
  part(root, geo.cyl(0.12, 0.15, 0.08, 14), dark, [0, 0.95, 0]);
  // Layered pauldrons with team trim.
  mirrored((s) => {
    part(root, geo.dome(0.16), steel, [s * 0.3, 0.86, 0], [0, 0, s * -0.45], [1, 0.75, 1]);
    part(root, geo.dome(0.13), steel, [s * 0.33, 0.79, 0], [0, 0, s * -0.6], [1, 0.7, 1]);
    part(root, geo.torus(0.155, 0.014, Math.PI * 2, 18), team, [s * 0.31, 0.85, 0], [Math.PI / 2, s * 0.45, 0]);
  });
  arm(root, [0.33, 0.8, 0], [0.5, 0, 0.35], PAL.darkSteel, PAL.steel, PAL.iron);
  arm(root, [-0.33, 0.8, 0], [0.7, 0, -0.25], PAL.darkSteel, PAL.steel, PAL.iron);
  // Great helm with visor slit and plume.
  part(root, geo.lathe([[0, 0.97], [0.13, 0.97], [0.15, 1.0], [0.155, 1.12], [0.14, 1.2], [0.09, 1.25], [0, 1.26]], 16), steel);
  part(root, geo.box(0.22, 0.025, 0.04), mat(PAL.black), [0, 1.12, 0.135]);
  part(root, geo.box(0.02, 0.08, 0.04), mat(PAL.black), [0, 1.06, 0.14]);
  part(root, geo.tube([[0, 1.25, 0.04], [0, 1.33, -0.06], [0, 1.28, -0.2], [0, 1.15, -0.27]], 0.035, 16, 6), team);

  // Tower shield on the left (+x), angled outward.
  const shield = node(root, 'shield', [0.36, 0.6, 0.2], [0, 0.42, 0]);
  const outline: [number, number][] = [[-0.2, -0.34], [0.2, -0.34], [0.23, 0.24], [0, 0.36], [-0.23, 0.24]];
  part(shield, geo.slab(outline, 0.04), team);
  part(shield, geo.slab(outline.map(([x, y]) => [x * 1.08, y * 1.06] as [number, number]), 0.025), steel, [0, 0, -0.02]);
  part(shield, geo.slab([[-0.03, 0.2], [0.03, 0.2], [0.03, 0.03], [0.15, 0.03], [0.15, -0.03], [0.03, -0.03], [0.03, -0.24], [-0.03, -0.24], [-0.03, -0.03], [-0.15, -0.03], [-0.15, 0.03], [-0.03, 0.03]], 0.012), mat(accent, { metalness: 0.5, roughness: 0.35 }), [0, 0, 0.03]);
  part(shield, geo.sphere(0.05, 10, 8), gold, [0, 0, 0.03], [0, 0, 0], [1, 1, 0.6]);

  // Longsword in the right hand.
  const sword = node(root, 'weapon', [-0.4, 0.5, 0.14], [0.55, 0, 0]);
  part(sword, geo.slab([[-0.032, 0], [0.032, 0], [0.028, 0.56], [0, 0.64], [-0.028, 0.56]], 0.014, 0.004), metal('#d7dde6'), [0, 0.06, 0]);
  part(sword, geo.box(0.22, 0.03, 0.05), gold, [0, 0.05, 0]);
  part(sword, geo.cyl(0.02, 0.02, 0.12, 6), mat(PAL.leather), [0, -0.02, 0]);
  part(sword, geo.sphere(0.03, 8, 6), gold, [0, -0.09, 0]);
  anchor(sword, ANCHOR_HAND, [0, 0.4, 0]);

  anchor(root, ANCHOR_HEAD, [0, 1.3, 0]);
  return { root, height: 1.3, radius: 0.42 };
}
