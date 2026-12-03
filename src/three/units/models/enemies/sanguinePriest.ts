/** Sanguine Priest: crimson-robed deacon with tall cowl, floating blood chalice, and gilded crozier. */

import * as THREE from 'three';
import { anchor, ANCHOR_HAND, ANCHOR_HEAD, geo, glow, group, idle, mat, metal, mirrored, node, PAL, part, type ModelSpec } from '../kit';
import { eyes } from './common';

export function sanguinePriest(color: string): ModelSpec {
  const root = new THREE.Group();
  const robe = mat('#4c0519', { roughness: 0.72, flat: true });
  const trim = metal(PAL.gold);
  const dark = mat('#18181b', { roughness: 0.65 });
  const blood = glow(color, 2.8);

  // Flowing crimson vestments & stole.
  part(root, geo.lathe([[0.22, 0.02], [0.2, 0.36], [0.15, 0.72], [0.18, 0.98], [0.11, 1.08]], 12), robe);
  part(root, geo.box(0.1, 0.72, 0.04), trim, [0, 0.56, 0.16]);
  part(root, geo.cape(0.38, 0.86, 0.1, 1.25, 0.04), dark, [0, 0.98, -0.08]);

  // Tall crimson mitre / cowl & shadowed face.
  part(root, geo.sphere(0.105, 12, 10), dark, [0, 1.14, 0.01]);
  part(root, geo.cone(0.12, 0.28, 6), robe, [0, 1.28, -0.01], [-0.12, 0, 0]);
  part(root, geo.torus(0.105, 0.014, Math.PI * 2, 12), trim, [0, 1.19, 0], [Math.PI / 2, 0, 0]);
  eyes(root, [0, 1.14, 0.098], '#fda4af', 0.036, 0.017);

  // Left arm (+x) + levitating blood orb above a golden chalice.
  const left = group(root, [0.2, 0.94, 0.05], [-0.55, 0, 0.18]);
  part(left, geo.cyl(0.042, 0.055, 0.32, 8), robe, [0, -0.16, 0]);
  part(left, geo.cyl(0.05, 0.02, 0.1, 8), trim, [0, -0.32, 0.08], [0.55, 0, 0]);
  const orb = idle(node(root, 'bloodOrb', [0.22, 0.96, 0.28]), { bob: 0.03, bobSpeed: 2.6, spin: 1.5 });
  part(orb, geo.octa(0.065), blood);

  // Right arm ('weapon' at -x) wielding a hooked sanguine crozier.
  const weapon = node(root, 'weapon', [-0.21, 0.94, 0.04], [-0.3, 0, -0.12]);
  mirrored((s) => part(weapon, geo.torus(0.05, 0.01, Math.PI, 8), trim, [0, -0.32, 0.02], [0, s * 0.4, 0]));
  part(weapon, geo.cyl(0.042, 0.052, 0.32, 8), robe, [0, -0.16, 0]);
  const staff = group(weapon, [0, -0.28, 0.06], [0.3, 0, 0]);
  part(staff, geo.cyl(0.018, 0.02, 1.18, 8), trim, [0, 0.36, 0]);
  part(staff, geo.torus(0.09, 0.018, Math.PI * 1.5, 14), trim, [0, 0.98, 0.02], [0, Math.PI / 2, 0]);
  part(staff, geo.sphere(0.045, 8, 6), blood, [0, 0.98, 0.02]);

  anchor(weapon, ANCHOR_HAND, [0, -0.28, 0.08]);
  anchor(root, ANCHOR_HEAD, [0, 1.42, 0]);
  return { root, height: 1.42, radius: 0.34 };
}
