/** Archer: hooded ranger in a leaf-green cloak, recurve bow (left), quiver of fletched arrows. */

import * as THREE from 'three';
import { anchor, ANCHOR_HAND, ANCHOR_HEAD, geo, mat, mirrored, node, PAL, part, type ModelSpec } from '../kit';
import { arm, boots, face, legs } from './common';

export function archer(color: string, accent: string): ModelSpec {
  const root = new THREE.Group();
  const team = mat(color, { roughness: 0.8 });
  const cloak = mat('#1f4d2e', { roughness: 0.9, doubleSide: true });
  const leather = mat(PAL.leather, { roughness: 0.75 });

  boots(root, PAL.darkLeather, 0.09, 0.26);
  legs(root, '#3d3a2a', 0.09, 0.3, 0.46);
  // Tunic with a flared skirt, belt, pouch and a diagonal quiver strap.
  part(root, geo.lathe([[0.15, 0.36], [0.21, 0.42], [0.19, 0.55]], 14), team);
  part(root, geo.lathe([[0, 0.5], [0.18, 0.5], [0.2, 0.62], [0.18, 0.76], [0.12, 0.85], [0, 0.86]], 14), team, [0, 0, 0], [0, 0, 0], [1, 1, 0.82]);
  part(root, geo.torus(0.18, 0.025, Math.PI * 2, 18), leather, [0, 0.52, 0], [Math.PI / 2, 0, 0], [1, 0.82, 1]);
  part(root, geo.box(0.08, 0.08, 0.05), leather, [-0.14, 0.48, 0.12]);
  part(root, geo.box(0.04, 0.44, 0.02), leather, [0, 0.69, 0.155], [0, 0, 0.75]);
  part(root, geo.box(0.04, 0.44, 0.02), leather, [0, 0.69, -0.155], [0, 0, -0.75]);
  mirrored((s) => part(root, geo.dome(0.08), mat('#2f3b26'), [s * 0.19, 0.8, 0], [0, 0, s * -0.5]));
  arm(root, [0.2, 0.8, 0], [1.25, 0, 0.25], '#2f3b26', PAL.leather);
  arm(root, [-0.2, 0.8, 0], [0.9, 0, -0.35], '#2f3b26', PAL.leather);
  // Head under a deep hood, cloak down the back.
  face(root, [0, 0.96, 0.02]);
  part(root, geo.dome(0.16, 16, 10), cloak, [0, 0.95, -0.035], [-0.35, 0, 0], [1, 1.15, 1.05]);
  part(root, geo.cone(0.09, 0.2, 10), cloak, [0, 1.06, -0.15], [-1.1, 0, 0]);
  part(root, geo.torus(0.13, 0.04, Math.PI * 2, 16), cloak, [0, 0.87, -0.01], [Math.PI / 2, 0, 0]);
  part(root, geo.cape(0.42, 0.68, 0.16, 1.4, 0.04), cloak, [0, 0.88, -0.15]);

  // Quiver with fletched arrows.
  const quiver = new THREE.Group();
  quiver.position.set(0.09, 0.7, -0.19);
  quiver.rotation.set(0.32, 0, 0.28);
  root.add(quiver);
  part(quiver, geo.cyl(0.06, 0.05, 0.4, 10), leather);
  part(quiver, geo.torus(0.06, 0.012, Math.PI * 2, 12), mat(PAL.gold, { metalness: 0.6 }), [0, 0.17, 0], [Math.PI / 2, 0, 0]);
  for (let i = 0; i < 4; i++) {
    const x = (i % 2) * 0.03 - 0.015;
    const z = Math.floor(i / 2) * 0.03 - 0.015;
    part(quiver, geo.cyl(0.006, 0.006, 0.18, 4), mat(PAL.wood), [x, 0.27, z]);
    part(quiver, geo.cone(0.018, 0.06, 3), mat(accent), [x, 0.35, z]);
  }

  // Recurve bow held out in the left hand.
  const bow = node(root, 'weapon', [0.32, 0.68, 0.24], [0, -0.25, -0.12]);
  part(bow, geo.tube([[0, -0.44, 0.03], [0, -0.3, -0.05], [0, -0.06, 0.02], [0, 0.06, 0.02], [0, 0.3, -0.05], [0, 0.44, 0.03]], 0.017, 28, 6), mat(PAL.wood, { roughness: 0.6 }));
  part(bow, geo.cyl(0.024, 0.024, 0.12, 8), leather);
  part(bow, geo.cyl(0.003, 0.003, 0.88, 3), mat('#e5e7eb'), [0, 0, 0.035]);
  mirrored((s) => part(bow, geo.cone(0.012, 0.05, 5), mat(accent), [0, s * 0.45, 0.04], [s > 0 ? 0 : Math.PI, 0, 0]));
  anchor(bow, ANCHOR_HAND, [0, 0, 0.08]);

  anchor(root, ANCHOR_HEAD, [0, 1.16, 0]);
  return { root, height: 1.16, radius: 0.34 };
}
