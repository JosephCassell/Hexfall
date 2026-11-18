/** Necromancer: dark robe with cyan trim, spiked bone collar, skull pauldrons and a skull-topped staff. */

import * as THREE from 'three';
import { anchor, ANCHOR_HAND, ANCHOR_HEAD, geo, glow, idle, mat, mirrored, node, PAL, part, type ModelSpec } from '../kit';
import { eyes, skull } from './common';

export function necromancer(color: string): ModelSpec {
  const root = new THREE.Group();
  const robe = mat('#111827', { roughness: 0.9 });
  const trim = glow(color, 1.2);

  part(root, geo.lathe([[0.32, 0], [0.31, 0.05], [0.24, 0.4], [0.19, 0.7], [0.16, 0.9], [0, 0.92]], 14), robe);
  part(root, geo.torus(0.31, 0.015, Math.PI * 2, 22), trim, [0, 0.05, 0], [Math.PI / 2, 0, 0]);
  part(root, geo.box(0.03, 0.8, 0.02), trim, [0, 0.45, 0.23], [0.12, 0, 0]);
  part(root, geo.cape(0.48, 0.82, 0.12, 1.3, 0.05), mat('#0b1120', { roughness: 0.95, doubleSide: true }), [0, 0.92, -0.14]);
  // Spiked collar of bone.
  for (let i = 0; i < 7; i++) {
    const a = (i / 6 - 0.5) * 2.6;
    part(root, geo.cone(0.03, 0.2, 4), mat(PAL.bone), [Math.sin(a) * 0.18, 0.98, Math.cos(a) * 0.18 - 0.06], [-0.45, 0, -Math.sin(a) * 0.7]);
  }
  mirrored((s) => {
    skull(root, [s * 0.25, 0.86, 0], 0.07, PAL.bone, color);
    part(root, geo.cone(0.09, 0.32, 10), robe, [s * 0.24, 0.66, 0.06], [-0.6, 0, s * 0.35]);
  });
  // Gaunt face in a deep hood.
  part(root, geo.sphere(0.1, 12, 9), mat('#cbd5e1', { roughness: 0.7 }), [0, 1.0, 0.03], [0, 0, 0], [0.9, 1.1, 1]);
  eyes(root, [0, 1.02, 0.12], color, 0.038, 0.018);
  part(root, geo.lathe([[0.15, 0.9], [0.16, 1.02], [0.12, 1.14], [0, 1.2]], 12), mat('#0f172a', { doubleSide: true }), [0, 0, -0.03]);
  // Grimoire hanging at the hip.
  part(root, geo.box(0.12, 0.15, 0.04), mat('#1e293b'), [0.2, 0.45, 0.12], [0, 0.4, 0.1]);
  part(root, geo.octa(0.02), trim, [0.215, 0.45, 0.14]);
  // Staff topped with a skull.
  const staff = node(root, 'weapon', [-0.34, 0, 0.14]);
  part(staff, geo.tube([[0, 0, 0], [0.02, 0.5, 0], [-0.02, 1.0, 0], [0, 1.38, 0]], 0.024, 16, 6), mat('#292524'));
  skull(staff, [0, 1.47, 0], 0.08, PAL.bone, color);
  for (let i = 0; i < 3; i++) part(staff, geo.cone(0.015, 0.12, 4), mat(PAL.bone), [Math.sin(i * 2.1) * 0.06, 1.4, Math.cos(i * 2.1) * 0.06], [0, 0, Math.sin(i * 2.1) * 0.6]);
  const wisp = idle(node(staff, 'wisp', [0, 1.47, 0]), { spin: 2.5 });
  mirrored((s) => part(wisp, geo.sphere(0.018, 6, 4), glow(color, 3), [s * 0.14, 0.02, 0]));
  anchor(staff, ANCHOR_HAND, [0, 1.47, 0.05]);
  anchor(root, ANCHOR_HEAD, [0, 1.56, 0]);
  return { root, height: 1.56, radius: 0.36 };
}
