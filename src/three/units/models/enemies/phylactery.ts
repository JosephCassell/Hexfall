/** Phylactery: a soul-jar on a carved plinth, ringed by floating runestones around a pulsing green core. */

import * as THREE from 'three';
import { anchor, ANCHOR_HAND, ANCHOR_HEAD, geo, glow, idle, mat, metal, node, part, type ModelSpec } from '../kit';

export function phylactery(color: string): ModelSpec {
  const root = new THREE.Group();
  const stone = mat('#3b3f4c', { roughness: 0.9, flat: true });
  const gold = metal('#b08d3a');
  const core = glow(color, 3.2);
  const glass = mat('#a7f3d0', { roughness: 0.1, transparent: 0.35 });

  part(root, geo.cyl(0.3, 0.36, 0.18, 6), stone, [0, 0.09, 0]);
  part(root, geo.cyl(0.18, 0.24, 0.3, 6), stone, [0, 0.33, 0]);
  part(root, geo.cyl(0.24, 0.2, 0.06, 6), stone, [0, 0.51, 0]);
  // The jar: gilded base and lid, glowing soul inside.
  part(root, geo.cyl(0.11, 0.13, 0.05, 10), gold, [0, 0.565, 0]);
  part(root, geo.lathe([[0.1, 0], [0.14, 0.08], [0.13, 0.26], [0.07, 0.32], [0.06, 0.36]], 14), glass, [0, 0.59, 0]);
  const soul = idle(node(root, 'soul', [0, 0.73, 0]), { bob: 0.02, bobSpeed: 1.8 });
  part(soul, geo.octa(0.07), core);
  part(root, geo.cyl(0.07, 0.09, 0.05, 10), gold, [0, 0.97, 0]);
  part(root, geo.sphere(0.035, 8, 6), gold, [0, 1.02, 0]);
  // Runestones circling it.
  const ring = idle(node(root, 'runes', [0, 0.72, 0]), { spin: 0.6 });
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    part(ring, geo.box(0.06, 0.1, 0.03), stone, [Math.cos(a) * 0.32, 0, Math.sin(a) * 0.32], [0, -a, 0]);
    part(ring, geo.box(0.02, 0.05, 0.01), core, [Math.cos(a) * 0.335, 0, Math.sin(a) * 0.335], [0, -a + Math.PI / 2, 0]);
  }
  const weapon = node(root, 'weapon', [0, 0.73, 0]);
  anchor(weapon, ANCHOR_HAND, [0, 0, 0]);
  anchor(root, ANCHOR_HEAD, [0, 1.06, 0]);
  return { root, height: 1.06, radius: 0.36 };
}
