/** Grave Acolyte: hunched robed figure with a lantern staff and a cowl hiding a pale glowing face. */

import * as THREE from 'three';
import { anchor, ANCHOR_HAND, ANCHOR_HEAD, geo, glow, idle, mat, node, PAL, part, type ModelSpec } from '../kit';
import { eyes } from './common';

export function acolyte(color: string): ModelSpec {
  const root = new THREE.Group();
  const robe = mat('#1e2b2e', { roughness: 0.9 });
  const trim = mat(color, { roughness: 0.6 });
  const wood = mat(PAL.wood, { roughness: 0.8 });

  part(root, geo.lathe([[0.24, 0], [0.22, 0.2], [0.17, 0.55], [0.14, 0.78], [0.09, 0.86], [0, 0.87]], 14), robe);
  part(root, geo.torus(0.235, 0.015, Math.PI * 2, 18, 5), trim, [0, 0.03, 0], [Math.PI / 2, 0, 0]);
  part(root, geo.box(0.05, 0.6, 0.02), trim, [0, 0.42, 0.2], [-0.12, 0, 0]);
  // Cowl and face.
  part(root, geo.sphere(0.14, 12, 9), robe, [0, 0.95, -0.01], [0, 0, 0], [1, 1.1, 1.1]);
  part(root, geo.sphere(0.09, 10, 8), mat('#cbd5e1', { roughness: 0.5 }), [0, 0.93, 0.06]);
  eyes(root, [0, 0.94, 0.14], color, 0.032, 0.015);
  // Left hand raised in a blessing.
  part(root, geo.cyl(0.04, 0.035, 0.36, 8), robe, [0.19, 0.68, 0.1], [-0.8, 0, 0.3]);
  part(root, geo.sphere(0.035, 8, 6), mat('#cbd5e1'), [0.24, 0.6, 0.27]);
  // Staff with a hanging lantern (right hand).
  const staff = node(root, 'weapon', [-0.22, 0.62, 0.12], [0.05, 0, 0]);
  part(staff, geo.cyl(0.018, 0.018, 1.1, 6), wood, [0, 0.05, 0]);
  part(staff, geo.torus(0.06, 0.012, Math.PI * 1.2, 10, 4), wood, [0, 0.6, 0.03], [0, Math.PI / 2, 0]);
  const lantern = idle(node(staff, 'lantern', [0, 0.52, 0.08]), { bob: 0.012, bobSpeed: 2.4 });
  part(lantern, geo.cyl(0.035, 0.04, 0.08, 6), mat('#2a2f36', { metalness: 0.7, roughness: 0.4 }));
  part(lantern, geo.sphere(0.028, 8, 6), glow(color, 3));
  anchor(staff, ANCHOR_HAND, [0, 0.52, 0.08]);
  anchor(root, ANCHOR_HEAD, [0, 1.1, 0]);
  return { root, height: 1.1, radius: 0.3 };
}
