/** Riftbreaker Hulk (Act III): colossal four-armed abyssal crusher with glowing violet fissure veins and stone gauntlets. */

import * as THREE from 'three';
import { anchor, ANCHOR_HAND, ANCHOR_HEAD, geo, glow, group, mat, metal, mirrored, node, part, type ModelSpec } from '../kit';
import { eyes } from './common';

export function riftbreakerHulk(color: string): ModelSpec {
  const root = new THREE.Group();
  const basalt = mat('#1e1b4b', { roughness: 0.72, flat: true });
  const plate = metal('#312e81');
  const darkStone = mat('#0f172a', { roughness: 0.8, flat: true });
  const rift = glow(color, 3.0);

  // Pillar-thick legs & hooves.
  mirrored((s) => {
    part(root, geo.box(0.18, 0.1, 0.24), darkStone, [s * 0.18, 0.05, 0.03]);
    part(root, geo.cyl(0.11, 0.095, 0.44, 8), basalt, [s * 0.18, 0.3, 0]);
  });

  // Broad hunched abyssal torso with glowing rift-core fissures.
  part(root, geo.lathe([[0.26, 0.46], [0.36, 0.78], [0.42, 1.12], [0.26, 1.36]], 10), basalt);
  part(root, geo.octa(0.13), rift, [0, 0.94, 0.3]);
  mirrored((s) => {
    part(root, geo.dome(0.18, 8, 6), plate, [s * 0.36, 1.18, 0], [0, 0, s * -0.4]);
    part(root, geo.cone(0.06, 0.24, 4), rift, [s * 0.32, 1.36, -0.06], [-0.25, 0, s * -0.25]);
  });

  // Low-set armored skull & glowing eyes.
  part(root, geo.box(0.24, 0.22, 0.24), plate, [0, 1.32, 0.16]);
  eyes(root, [0, 1.33, 0.29], '#f0abfc', 0.055, 0.024);

  // Upper secondary arms (+x and -x) + lower left crushing gauntlet (+x).
  mirrored((s) => {
    const upper = group(root, [s * 0.38, 1.2, -0.04], [-0.35, 0, s * 0.45]);
    part(upper, geo.cyl(0.075, 0.065, 0.38, 7), basalt, [0, -0.18, 0]);
    part(upper, geo.box(0.18, 0.2, 0.2), plate, [0, -0.4, 0.04]);
  });
  const lowerLeft = group(root, [0.36, 0.96, 0.08], [-0.55, 0, 0.2]);
  part(lowerLeft, geo.cyl(0.085, 0.075, 0.4, 7), basalt, [0, -0.18, 0]);
  part(lowerLeft, geo.box(0.22, 0.24, 0.24), darkStone, [0, -0.42, 0.04]);

  // Primary right smashing arm ('weapon' at -x).
  const weapon = node(root, 'weapon', [-0.36, 0.98, 0.08], [-0.55, 0, -0.2]);
  part(weapon, geo.cyl(0.09, 0.08, 0.4, 7), basalt, [0, -0.18, 0]);
  part(weapon, geo.box(0.24, 0.26, 0.26), darkStone, [0, -0.42, 0.06]);
  part(weapon, geo.octa(0.08), rift, [0, -0.42, 0.18]);

  anchor(weapon, ANCHOR_HAND, [0, -0.42, 0.18]);
  anchor(root, ANCHOR_HEAD, [0, 1.62, 0]);
  return { root, height: 1.62, radius: 0.52 };
}
