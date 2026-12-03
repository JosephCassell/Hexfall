/** Void Dreadnought (Act III elite): a massive obsidian-and-steel siege titan with a violet reactor core, bulwark shield, and arm cannon. */

import * as THREE from 'three';
import { anchor, ANCHOR_HAND, ANCHOR_HEAD, geo, glow, group, idle, mat, metal, mirrored, node, part, type ModelSpec } from '../kit';
import { eyes } from './common';

export function voidDreadnought(color: string): ModelSpec {
  const root = new THREE.Group();
  const obsidian = mat('#13111c', { roughness: 0.42, metalness: 0.35, flat: true });
  const hullSteel = metal('#3b4252');
  const brightSteel = metal('#94a3b8');
  const voidPlate = mat('#271a38', { roughness: 0.55, metalness: 0.3, flat: true });
  const reactor = glow(color, 3.2);

  // Siege sabatons, pillar greaves, and armored knee bastions.
  mirrored((s) => {
    part(root, geo.box(0.22, 0.1, 0.32), hullSteel, [s * 0.22, 0.055, 0.04]);
    part(root, geo.dome(0.11, 8, 5), obsidian, [s * 0.22, 0.06, 0.14]);
    part(root, geo.cyl(0.13, 0.15, 0.48, 8), obsidian, [s * 0.22, 0.34, 0]);
    part(root, geo.box(0.18, 0.16, 0.18), hullSteel, [s * 0.22, 0.58, 0.06]);
    part(root, geo.octa(0.035), reactor, [s * 0.22, 0.58, 0.16]);
    part(root, geo.cyl(0.15, 0.13, 0.3, 8), voidPlate, [s * 0.22, 0.72, 0]);
  });

  // Heavy pelvis block & siege apron.
  part(root, geo.box(0.54, 0.16, 0.36), hullSteel, [0, 0.86, 0]);
  part(root, geo.box(0.22, 0.28, 0.06), voidPlate, [0, 0.72, 0.19]);

  // Fortress chassis, reinforced gorget cowl, and twin dorsal exhaust stacks.
  part(root, geo.box(0.68, 0.52, 0.44), obsidian, [0, 1.18, 0]);
  part(root, geo.box(0.58, 0.18, 0.42), hullSteel, [0, 1.46, -0.02]);
  part(root, geo.torus(0.15, 0.032, Math.PI * 2, 14), brightSteel, [0, 1.2, 0.22]);

  mirrored((s) => {
    part(root, geo.cyl(0.065, 0.08, 0.38, 8), hullSteel, [s * 0.2, 1.48, -0.24], [-0.18, 0, 0]);
    part(root, geo.octa(0.05), reactor, [s * 0.2, 1.68, -0.28]);
  });

  // Spinning violet void-reactor core in the chest cavity.
  const core = idle(node(root, 'core', [0, 1.2, 0.22]), { spin: 1.6 });
  part(core, geo.octa(0.11), reactor);
  part(core, geo.torus(0.12, 0.016, Math.PI * 2, 12), brightSteel, [0, 0, 0.02], [0, 0, Math.PI / 4]);

  // Towering bastion pauldrons & dorsal shoulder mortar battery (-x).
  mirrored((s) => {
    part(root, geo.dome(0.24, 10, 6), obsidian, [s * 0.44, 1.34, 0], [0, 0, s * -0.3]);
    part(root, geo.box(0.28, 0.1, 0.34), hullSteel, [s * 0.44, 1.34, 0], [0, 0, s * -0.25]);
    part(root, geo.cone(0.05, 0.2, 4), brightSteel, [s * 0.48, 1.56, 0], [0, Math.PI / 4, s * -0.2]);
  });
  part(root, geo.box(0.18, 0.16, 0.26), voidPlate, [-0.34, 1.6, -0.04], [-0.15, 0, 0]);
  part(root, geo.cyl(0.055, 0.065, 0.28, 8), hullSteel, [-0.34, 1.63, 0.12], [Math.PI / 2 - 0.15, 0, 0]);
  part(root, geo.sphere(0.042, 8, 6), reactor, [-0.34, 1.65, 0.25]);

  // Recessed turret helm & glowing siege visor.
  part(root, geo.cyl(0.13, 0.15, 0.22, 8), obsidian, [0, 1.54, 0.06]);
  part(root, geo.box(0.08, 0.12, 0.24), hullSteel, [0, 1.68, 0.04]);
  part(root, geo.box(0.22, 0.045, 0.06), reactor, [0, 1.54, 0.18]);
  eyes(root, [0, 1.55, 0.205], color, 0.055, 0.02);

  // Left arm (+x): towering fortress bulwark shield.
  const left = group(root, [0.46, 1.28, 0.06], [-0.35, 0.2, 0.12]);
  part(left, geo.box(0.16, 0.44, 0.16), hullSteel, [0, -0.2, 0]);
  part(left, geo.box(0.54, 0.96, 0.09), obsidian, [0.06, -0.34, 0.26], [0, -0.28, 0]);
  part(left, geo.box(0.58, 0.1, 0.12), hullSteel, [0.06, 0.12, 0.26], [0, -0.28, 0]);
  part(left, geo.box(0.58, 0.1, 0.12), hullSteel, [0.06, -0.8, 0.26], [0, -0.28, 0]);
  part(left, geo.box(0.14, 0.72, 0.11), voidPlate, [0.06, -0.34, 0.27], [0, -0.28, 0]);
  part(left, geo.octa(0.09), reactor, [0.06, -0.32, 0.34]);

  // Right arm ('weapon' at -x): heavy void siege arm-cannon.
  const weapon = node(root, 'weapon', [-0.48, 1.28, 0.06], [-0.42, 0, -0.1]);
  part(weapon, geo.box(0.18, 0.38, 0.2), hullSteel, [0, -0.18, 0]);
  const gun = group(weapon, [0, -0.36, 0.08], [0.42, 0, 0]);
  part(gun, geo.box(0.24, 0.24, 0.44), obsidian, [0, 0, 0.14]);
  part(gun, geo.torus(0.11, 0.022, Math.PI * 2, 10), reactor, [0, 0, 0.36]);
  part(gun, geo.torus(0.11, 0.022, Math.PI * 2, 10), reactor, [0, 0, 0.52]);
  part(gun, geo.cyl(0.08, 0.095, 0.52, 10), hullSteel, [0, 0, 0.56], [Math.PI / 2, 0, 0]);
  part(gun, geo.cyl(0.11, 0.1, 0.12, 8), brightSteel, [0, 0, 0.82], [Math.PI / 2, 0, 0]);
  part(gun, geo.sphere(0.068, 8, 6), reactor, [0, 0, 0.86]);

  anchor(gun, ANCHOR_HAND, [0, 0, 0.88]);
  anchor(root, ANCHOR_HEAD, [0, 1.76, 0]);
  return { root, height: 1.76, radius: 0.54 };
}
