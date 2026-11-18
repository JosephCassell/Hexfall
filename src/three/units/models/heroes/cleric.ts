/** Cleric: white robe with gold hem, team tabard with a sun emblem, mantle, radiant halo, flanged mace and tome. */

import * as THREE from 'three';
import { anchor, ANCHOR_HAND, ANCHOR_HEAD, geo, glow, idle, mat, metal, mirrored, node, PAL, part, type ModelSpec } from '../kit';
import { face } from './common';

export function cleric(color: string, accent: string): ModelSpec {
  const root = new THREE.Group();
  const robe = mat(PAL.white, { roughness: 0.8 });
  const team = mat(color, { roughness: 0.6, metalness: 0.1 });
  const gold = metal(PAL.gold);

  part(root, geo.lathe([[0.33, 0], [0.32, 0.04], [0.26, 0.3], [0.2, 0.6], [0.18, 0.78], [0.14, 0.88], [0, 0.9]], 18), robe);
  part(root, geo.torus(0.325, 0.02, Math.PI * 2, 24), gold, [0, 0.035, 0], [Math.PI / 2, 0, 0]);
  part(root, geo.slab([[-0.09, 0], [0.09, 0], [0.12, -0.62], [0, -0.68], [-0.12, -0.62]], 0.02), team, [0, 0.82, 0.215], [0.13, 0, 0]);
  // Sun emblem on the tabard.
  const rays: [number, number][] = [];
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const r = i % 2 === 0 ? 0.07 : 0.035;
    rays.push([Math.cos(a) * r, Math.sin(a) * r]);
  }
  part(root, geo.slab(rays, 0.012), gold, [0, 0.62, 0.255], [0.13, 0, 0]);
  part(root, geo.torus(0.19, 0.03, Math.PI * 2, 18), gold, [0, 0.55, 0], [Math.PI / 2, 0, 0]);
  // Prayer beads hanging from the belt.
  for (let i = 0; i < 5; i++) part(root, geo.sphere(0.018, 6, 4), mat('#7c2d12'), [-0.14 + i * 0.012, 0.5 - i * 0.04, 0.15]);
  // Mantle over the shoulders and a folded-back hood.
  part(root, geo.lathe([[0.31, 0.7], [0.27, 0.8], [0.18, 0.88], [0.12, 0.9]], 18), team);
  part(root, geo.torus(0.12, 0.045, Math.PI * 2, 16), team, [0, 0.9, -0.03], [Math.PI / 2 + 0.3, 0, 0]);
  mirrored((s) => {
    part(root, geo.cone(0.1, 0.34, 12), robe, [s * 0.25, 0.62, 0.06], [-0.45, 0, s * 0.32]);
    part(root, geo.sphere(0.045, 8, 6), mat(PAL.skin), [s * 0.31, 0.47, 0.15]);
  });
  face(root, [0, 1.0, 0.02]);
  part(root, geo.dome(0.12, 14, 8), mat('#a16207', { roughness: 0.9 }), [0, 1.02, -0.01], [-0.25, 0, 0], [1.02, 1.05, 1.05]);

  // Tome in the left hand.
  part(root, geo.box(0.16, 0.2, 0.05), mat('#7f1d1d', { roughness: 0.7 }), [0.32, 0.5, 0.22], [0.2, -0.3, 0]);
  part(root, geo.box(0.14, 0.18, 0.052), mat('#fef3c7'), [0.325, 0.5, 0.22], [0.2, -0.3, 0]);
  part(root, geo.slab(rays.map(([x, y]) => [x * 0.5, y * 0.5] as [number, number]), 0.01), gold, [0.335, 0.5, 0.25], [0.2, -0.3, 0]);

  // Radiant halo behind the head, slowly turning.
  const halo = idle(node(root, 'halo', [0, 1.22, -0.1], [0.3, 0, 0]), { spin: 0.6 });
  part(halo, geo.torus(0.17, 0.014, Math.PI * 2, 28), glow(accent, 2.2), [0, 0, 0], [Math.PI / 2, 0, 0]);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    part(halo, geo.cone(0.012, 0.07, 4), glow(color, 2), [Math.sin(a) * 0.22, 0, Math.cos(a) * 0.22], [Math.PI / 2, a, 0]);
  }

  // Flanged mace in the right hand.
  const mace = node(root, 'weapon', [-0.32, 0.48, 0.18], [0.6, 0, 0]);
  part(mace, geo.cyl(0.02, 0.022, 0.42, 8), mat(PAL.wood), [0, 0.12, 0]);
  part(mace, geo.cyl(0.026, 0.026, 0.1, 8), mat(PAL.leather), [0, -0.02, 0]);
  part(mace, geo.sphere(0.06, 10, 8), gold, [0, 0.36, 0]);
  for (let i = 0; i < 6; i++) part(mace, geo.box(0.012, 0.11, 0.06), gold, [0, 0.36, 0], [0, (i / 6) * Math.PI, 0], [1, 1, 1.6]);
  part(mace, geo.cone(0.02, 0.06, 6), gold, [0, 0.43, 0]);
  anchor(mace, ANCHOR_HAND, [0, 0.36, 0]);

  anchor(root, ANCHOR_HEAD, [0, 1.36, 0]);
  return { root, height: 1.36, radius: 0.36 };
}
