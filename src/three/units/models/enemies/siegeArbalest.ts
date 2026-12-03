/** Siege Arbalest: anchored heavy crossbowman crouching behind an iron-rimmed pavise shield. */

import * as THREE from 'three';
import { anchor, ANCHOR_HAND, ANCHOR_HEAD, geo, glow, group, mat, metal, mirrored, node, PAL, part, type ModelSpec } from '../kit';
import { eyes, limb } from './common';

export function siegeArbalest(color: string): ModelSpec {
  const root = new THREE.Group();
  const armor = metal(color);
  const iron = metal('#334155');
  const wood = mat(PAL.wood, { roughness: 0.78 });
  const cloth = mat('#1e293b', { roughness: 0.8 });
  const rune = glow('#fbbf24', 2.2);

  // Heavy greaves & armored stance.
  mirrored((s) => {
    part(root, geo.box(0.11, 0.06, 0.18), iron, [s * 0.11, 0.03, 0.02]);
    limb(root, [s * 0.11, 0.48, 0], [0, 0, 0], 0.42, 0.048, '#475569');
  });

  // Gambeson skirt & brigandine torso.
  part(root, geo.lathe([[0.16, 0.42], [0.18, 0.56], [0.15, 0.64]], 10), cloth);
  part(root, geo.box(0.32, 0.34, 0.22), armor, [0, 0.76, 0]);
  mirrored((s) => part(root, geo.dome(0.095, 10, 6), iron, [s * 0.2, 0.92, 0], [0, 0, s * -0.35]));

  // Sallet helm with glowing visor slit.
  part(root, geo.cyl(0.11, 0.12, 0.18, 10), armor, [0, 1.06, 0]);
  part(root, geo.dome(0.12, 10, 7), iron, [0, 1.14, -0.01]);
  part(root, geo.box(0.16, 0.025, 0.04), rune, [0, 1.08, 0.11]);
  eyes(root, [0, 1.08, 0.12], '#fde047', 0.038, 0.014);

  // Planted front-left tower pavise shield (+x, +z), kept cleanly above y = 0.02.
  const pavise = group(root, [0.16, 0.48, 0.3], [-0.08, -0.22, 0]);
  part(pavise, geo.box(0.4, 0.86, 0.05), wood);
  part(pavise, geo.box(0.44, 0.9, 0.03), iron, [0, 0, -0.01]);
  part(pavise, geo.octa(0.06), rune, [0, 0.12, 0.035]);

  // Left stabilizing arm.
  limb(root, [0.21, 0.88, 0.02], [-0.75, -0.2, 0.1], 0.34, 0.038, '#475569');

  // Right arm ('weapon' at -x) aiming a heavy steel-prodded siege crossbow.
  const weapon = node(root, 'weapon', [-0.21, 0.88, 0.04], [-0.25, 0, -0.08]);
  part(weapon, geo.cyl(0.038, 0.034, 0.32, 7), iron, [0, -0.15, 0.04], [-0.9, 0, 0]);
  const xbow = group(weapon, [0.02, -0.22, 0.24], [0.25, 0, 0]);
  part(xbow, geo.box(0.07, 0.08, 0.56), wood, [0, 0, 0.12]);
  part(xbow, geo.torus(0.24, 0.022, Math.PI * 0.95, 14), armor, [0, 0.02, 0.34], [Math.PI / 2, 0, Math.PI * 0.025]);
  part(xbow, geo.cyl(0.014, 0.014, 0.42, 6), rune, [0, 0.05, 0.22], [Math.PI / 2, 0, 0]);

  anchor(weapon, ANCHOR_HAND, [0.02, -0.2, 0.44]);
  anchor(root, ANCHOR_HEAD, [0, 1.3, 0]);
  return { root, height: 1.3, radius: 0.4 };
}
