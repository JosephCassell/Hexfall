/** Lantern Wraith: hovering drowned specter swinging an iron cage-lantern of pale corpse-light. */

import * as THREE from 'three';
import { anchor, ANCHOR_HAND, ANCHOR_HEAD, geo, glow, group, idle, mat, metal, node, part, type ModelSpec } from '../kit';
import { eyes } from './common';

export function lanternWraith(color: string): ModelSpec {
  const root = new THREE.Group();
  const shroud = mat('#0c4a6e', { roughness: 0.65, flat: true });
  const deep = mat('#082f49', { roughness: 0.75, flat: true });
  const iron = metal('#475569');
  const corpseLight = glow(color, 3.2);

  // Floating spectral body kept well above y = 0.14.
  const body = idle(node(root, 'specter', [0, 0.18, 0]), { bob: 0.04, bobSpeed: 2.2 });
  part(body, geo.lathe([[0.06, 0.02], [0.2, 0.28], [0.16, 0.66], [0.19, 0.92], [0.1, 1.08]], 10), shroud);
  part(body, geo.cape(0.42, 0.88, 0.14, 1.35, 0.06), deep, [0, 0.98, -0.06]);

  // Cowl & glowing spectral eyes.
  part(body, geo.cone(0.15, 0.28, 8), deep, [0, 1.12, -0.01], [0.15, 0, 0]);
  part(body, geo.sphere(0.095, 10, 8), mat('#020617'), [0, 1.06, 0.03]);
  eyes(body, [0, 1.06, 0.11], '#e0f2fe', 0.035, 0.018);

  // Left claw (+x) trailing mist.
  const left = group(body, [0.2, 0.88, 0.04], [-0.5, 0, 0.25]);
  part(left, geo.cone(0.055, 0.36, 6), shroud, [0, -0.18, 0], [Math.PI, 0, 0]);

  // Right arm ('weapon' at -x) holding an extended rod & swinging corpse-lantern.
  const weapon = node(body, 'weapon', [-0.2, 0.9, 0.06], [-0.55, 0, -0.12]);
  part(weapon, geo.cyl(0.035, 0.045, 0.32, 6), shroud, [0, -0.16, 0]);
  part(weapon, geo.cyl(0.015, 0.018, 0.56, 6), iron, [0, -0.24, 0.18], [1.1, 0, 0]);
  const cage = group(weapon, [0, -0.02, 0.44], [0.55, 0, 0]);
  part(cage, geo.cyl(0.07, 0.055, 0.16, 6), iron, [0, -0.12, 0]);
  part(cage, geo.sphere(0.052, 8, 8), corpseLight, [0, -0.12, 0]);
  part(cage, geo.cone(0.085, 0.07, 6), iron, [0, -0.02, 0]);

  anchor(weapon, ANCHOR_HAND, [0, -0.14, 0.44]);
  anchor(root, ANCHOR_HEAD, [0, 1.46, 0]);
  return { root, height: 1.46, radius: 0.36 };
}
