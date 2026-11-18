/** Mage: long robe with gold hem, bell sleeves, beard, wide-brimmed peaked hat, staff with a floating crystal. */

import * as THREE from 'three';
import { anchor, ANCHOR_HAND, ANCHOR_HEAD, geo, glow, idle, mat, metal, mirrored, node, PAL, part, type ModelSpec } from '../kit';
import { face } from './common';

export function mage(color: string, accent: string): ModelSpec {
  const root = new THREE.Group();
  const robe = mat('#3b1d5c', { roughness: 0.85 });
  const team = mat(color, { roughness: 0.75 });
  const gold = metal(PAL.gold);

  part(root, geo.lathe([[0.35, 0], [0.34, 0.04], [0.27, 0.3], [0.21, 0.55], [0.18, 0.74], [0.15, 0.85], [0, 0.87]], 18), robe);
  part(root, geo.torus(0.34, 0.022, Math.PI * 2, 24), gold, [0, 0.035, 0], [Math.PI / 2, 0, 0]);
  part(root, geo.slab([[-0.06, 0], [0.06, 0], [0.11, -0.52], [-0.11, -0.52]], 0.02), team, [0, 0.6, 0.235], [0.14, 0, 0]);
  part(root, geo.torus(0.2, 0.03, Math.PI * 2, 18), mat(accent, { roughness: 0.6 }), [0, 0.56, 0], [Math.PI / 2, 0, 0]);
  part(root, geo.box(0.05, 0.22, 0.02), mat(accent), [0.1, 0.45, 0.19], [0.1, 0, 0.1]);
  // Rune stitches glowing faintly on the robe.
  for (let i = 0; i < 3; i++) part(root, geo.torus(0.025, 0.006, Math.PI * 2, 10), glow(accent, 1.6), [0, 0.2 + i * 0.1, 0.27 - i * 0.02], [0.14, 0, 0]);
  // Bell sleeves and hands.
  mirrored((s) => {
    part(root, geo.cone(0.11, 0.38, 12), team, [s * 0.24, 0.62, 0.08], [-0.5, 0, s * 0.35]);
    part(root, geo.sphere(0.045, 8, 6), mat(PAL.skin), [s * 0.31, 0.46, 0.18]);
  });
  part(root, geo.lathe([[0.17, 0.82], [0.2, 0.9], [0.18, 1.0]], 16), team);
  face(root, [0, 0.96, 0.02], { brow: '#cbd5e1' });
  part(root, geo.cone(0.075, 0.2, 10), mat('#e5e7eb', { roughness: 0.9 }), [0, 0.83, 0.08], [Math.PI + 0.25, 0, 0]);
  // Hat: wide brim, tall crown with a bent tip, gold band.
  part(root, geo.cyl(0.31, 0.32, 0.02, 24), robe, [0, 1.05, 0]);
  part(root, geo.lathe([[0.15, 1.05], [0.13, 1.18], [0.09, 1.3], [0.05, 1.38]], 16), robe);
  part(root, geo.cone(0.05, 0.2, 10), robe, [0, 1.44, -0.06], [-0.6, 0, 0]);
  part(root, geo.torus(0.145, 0.018, Math.PI * 2, 18), gold, [0, 1.08, 0], [Math.PI / 2, 0, 0]);
  part(root, geo.octa(0.03), glow(accent, 2), [0, 1.1, 0.145]);

  // Staff in the right hand: gnarled shaft, three prongs, floating crystal and orbiting ring.
  const staff = node(root, 'weapon', [-0.32, 0, 0.16]);
  part(staff, geo.tube([[0, 0, 0], [0.015, 0.4, 0], [-0.01, 0.85, 0.01], [0.01, 1.28, 0]], 0.024, 20, 6), mat(PAL.wood, { roughness: 0.85 }));
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    part(staff, geo.tube([[0, 1.26, 0], [Math.sin(a) * 0.07, 1.36, Math.cos(a) * 0.07], [Math.sin(a) * 0.04, 1.46, Math.cos(a) * 0.04]], 0.01, 8, 4), gold);
  }
  const crystal = idle(node(staff, 'crystal', [0, 1.43, 0]), { spin: 1.2, bob: 0.025, bobSpeed: 2.6 });
  part(crystal, geo.octa(0.07), glow(color, 2.8), [0, 0, 0], [0, 0, 0], [0.8, 1.3, 0.8]);
  const ring = idle(node(staff, 'ring', [0, 1.43, 0], [0.5, 0, 0.3]), { spin: -2 });
  part(ring, geo.torus(0.12, 0.006, Math.PI * 1.4, 20), glow(accent, 2), [0, 0, 0], [Math.PI / 2, 0, 0]);
  anchor(staff, ANCHOR_HAND, [0, 1.43, 0]);

  anchor(root, ANCHOR_HEAD, [0, 1.5, 0]);
  return { root, height: 1.5, radius: 0.36 };
}
