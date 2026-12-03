/** Cursed Totem: an obsidian-and-bone effigy bound with skulls and orbiting necrotic soul-flames. */

import * as THREE from 'three';
import { anchor, ANCHOR_HAND, ANCHOR_HEAD, geo, glow, idle, mat, mirrored, node, PAL, part, type ModelSpec } from '../kit';
import { skull } from './common';

export function cursedTotem(color: string): ModelSpec {
  const root = new THREE.Group();
  const stone = mat('#292524', { roughness: 0.9, flat: true });
  const wood = mat('#452715', { roughness: 0.85, flat: true });
  const bone = mat(PAL.oldBone, { roughness: 0.7, flat: true });
  const cord = mat(PAL.darkLeather, { roughness: 0.8 });
  const flame = glow(color, 3.0);

  // Hexagonal stone plinth and central carved timber post.
  part(root, geo.cyl(0.32, 0.38, 0.14, 6), stone, [0, 0.07, 0]);
  part(root, geo.cyl(0.22, 0.28, 0.12, 6), stone, [0, 0.2, 0]);
  part(root, geo.cyl(0.1, 0.13, 0.88, 7), wood, [0, 0.68, 0]);

  // Binding cords and crossbeam arms hung with rib-bones.
  part(root, geo.torus(0.12, 0.022, Math.PI * 2, 10), cord, [0, 0.52, 0], [Math.PI / 2, 0, 0]);
  part(root, geo.torus(0.115, 0.022, Math.PI * 2, 10), cord, [0, 0.86, 0], [Math.PI / 2, 0, 0]);
  part(root, geo.cyl(0.045, 0.045, 0.68, 6), wood, [0, 0.84, 0], [0, 0, Math.PI / 2]);
  mirrored((s) => {
    part(root, geo.cone(0.045, 0.22, 5), bone, [s * 0.3, 0.7, 0], [Math.PI, 0, s * 0.12]);
    part(root, geo.octa(0.055), flame, [s * 0.3, 0.94, 0]);
  });

  // Stacked skulls facing out and horned apex skull.
  skull(root, [0, 0.58, 0.13], 0.095, PAL.oldBone, color);
  skull(root, [0, 1.14, 0.04], 0.14, PAL.bone, color);
  mirrored((s) => {
    part(root, geo.tube([[s * 0.1, 1.2, 0.02], [s * 0.24, 1.3, -0.02], [s * 0.3, 1.42, -0.08]], 0.026, 10, 5), bone);
  });

  // Orbiting necrotic runes around the totem.
  const halo = idle(node(root, 'wards', [0, 0.84, 0]), { spin: 1.1, bob: 0.02, bobSpeed: 2.0 });
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    part(halo, geo.octa(0.05), flame, [Math.cos(a) * 0.36, 0, Math.sin(a) * 0.36]);
  }

  const weapon = node(root, 'weapon', [0, 0.9, 0.12]);
  anchor(weapon, ANCHOR_HAND, [0, 0, 0]);
  anchor(root, ANCHOR_HEAD, [0, 1.44, 0]);
  return { root, height: 1.44, radius: 0.38 };
}
