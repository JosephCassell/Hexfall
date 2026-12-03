/** Drowned Templar: barnacle- and rime-crusted heavy plate paladin with a horned greathelm and frost greatsword. */

import * as THREE from 'three';
import { anchor, ANCHOR_HAND, ANCHOR_HEAD, geo, glow, group, mat, metal, mirrored, node, part, type ModelSpec } from '../kit';
import { limb } from './common';

export function drownedTemplar(color: string): ModelSpec {
  const root = new THREE.Group();
  const plate = metal(color);
  const darkIron = metal('#1e293b');
  const barnacle = mat('#94a3b8', { roughness: 0.88, flat: true });
  const kelp = mat('#134e4a', { roughness: 0.78, doubleSide: true });
  const rime = glow('#67e8f9', 2.4);

  // Heavy sabatons & barnacled greaves.
  mirrored((s) => {
    part(root, geo.box(0.11, 0.06, 0.19), darkIron, [s * 0.115, 0.03, 0.03]);
    limb(root, [s * 0.115, 0.5, 0], [0, 0, 0], 0.45, 0.052, '#1e293b');
    part(root, geo.cyl(0.062, 0.055, 0.24, 8), plate, [s * 0.115, 0.2, 0.01]);
  });
  part(root, geo.dome(0.042, 6, 4), barnacle, [-0.15, 0.3, 0.06], [0.4, 0, 0.5]);

  // Waterlogged tabard, kelp-draped cloak & heavy Templar cuirass.
  part(root, geo.lathe([[0.12, 0.38], [0.19, 0.48], [0.16, 0.62]], 10), darkIron);
  part(root, geo.box(0.16, 0.36, 0.025), kelp, [0, 0.36, 0.165]);
  part(root, geo.cape(0.46, 0.78, 0.12, 1.3, 0.06), kelp, [0, 0.96, -0.12]);
  part(root, geo.box(0.34, 0.38, 0.24), plate, [0, 0.78, 0]);
  part(root, geo.box(0.04, 0.24, 0.02), rime, [0, 0.79, 0.125]);
  part(root, geo.box(0.16, 0.04, 0.02), rime, [0, 0.83, 0.125]);

  // Barnacle-encrusted pauldrons & jutting hoarfrost crystals.
  mirrored((s) => {
    part(root, geo.dome(0.12, 10, 6), plate, [s * 0.23, 0.95, 0], [0, 0, s * -0.32]);
    part(root, geo.cyl(0.032, 0.045, 0.05, 6), barnacle, [s * 0.25, 1.05, -0.02], [0.15, 0, s * -0.3]);
  });
  part(root, geo.octa(0.048), rime, [0.27, 1.1, 0.03], [0.2, 0.3, -0.35]);
  part(root, geo.cone(0.03, 0.13, 5), rime, [0.22, 1.12, -0.04], [-0.2, 0, -0.25]);

  // Horned bucket greathelm with glowing frost T-visor.
  part(root, geo.cyl(0.115, 0.125, 0.24, 10), plate, [0, 1.11, 0.01]);
  part(root, geo.box(0.14, 0.022, 0.03), rime, [0, 1.13, 0.12]);
  part(root, geo.box(0.024, 0.11, 0.03), rime, [0, 1.09, 0.12]);
  part(root, geo.cyl(0.03, 0.042, 0.045, 6), barnacle, [-0.06, 1.23, -0.03], [-0.2, 0, 0.3]);
  mirrored((s) => {
    part(root, geo.tube([[s * 0.1, 1.18, 0.01], [s * 0.2, 1.25, 0.04], [s * 0.22, 1.35, 0.1]], 0.024, 8, 6), barnacle);
  });

  // Left arm (+x) bracing toward the hilt.
  limb(root, [0.23, 0.9, 0.02], [-0.65, 0, -0.25], 0.38, 0.042, '#1e293b');

  // Right arm ('weapon' at -x) wielding the rime-infused frost greatsword.
  const weapon = node(root, 'weapon', [-0.24, 0.91, 0.02], [-0.55, 0, -0.12]);
  part(weapon, geo.cyl(0.048, 0.042, 0.4, 7), plate, [0, -0.2, 0]);

  const sword = group(weapon, [0, -0.4, 0.04], [0.88, 0, 0.08]);
  part(sword, geo.cyl(0.02, 0.022, 0.28, 7), darkIron, [0, -0.02, 0]);
  part(sword, geo.octa(0.04), rime, [0, -0.18, 0]);
  part(sword, geo.box(0.32, 0.04, 0.05), darkIron, [0, 0.13, 0]);
  mirrored((s) => part(sword, geo.cone(0.025, 0.07, 4), barnacle, [s * 0.17, 0.16, 0], [0, 0, s * -0.5]));
  part(sword, geo.box(0.065, 0.86, 0.028), plate, [0, 0.58, 0]);
  part(sword, geo.box(0.11, 0.84, 0.016), rime, [0, 0.58, 0]);
  part(sword, geo.cone(0.062, 0.18, 4), rime, [0, 1.09, 0], [0, Math.PI / 4, 0]);
  part(sword, geo.octa(0.045), rime, [0, 0.24, 0.02]);

  anchor(weapon, ANCHOR_HAND, [0, -0.4, 0.06]);
  anchor(root, ANCHOR_HEAD, [0, 1.38, 0]);
  return { root, height: 1.38, radius: 0.38 };
}
