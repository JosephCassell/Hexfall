/** Hex Caster: hooded cultist in layered robes with glowing hex runes and a hovering cursed orb. */

import * as THREE from 'three';
import { anchor, ANCHOR_HAND, ANCHOR_HEAD, geo, glow, idle, mat, mirrored, node, PAL, part, type ModelSpec } from '../kit';
import { eyes } from './common';

export function hexCaster(color: string): ModelSpec {
  const root = new THREE.Group();
  const robe = mat('#3b0a3f', { roughness: 0.9 });
  const robe2 = mat('#2e0631', { roughness: 0.95, doubleSide: true });
  const team = mat(color, { roughness: 0.7 });

  part(root, geo.lathe([[0.3, 0], [0.28, 0.06], [0.22, 0.35], [0.17, 0.62], [0.15, 0.8], [0, 0.82]], 12), robe);
  part(root, geo.lathe([[0.24, 0.3], [0.2, 0.5], [0.17, 0.7]], 12), robe2);
  part(root, geo.slab([[-0.05, 0], [0.05, 0], [0.09, -0.62], [-0.09, -0.62]], 0.02), team, [0, 0.72, 0.2], [0.18, 0, 0]);
  for (let i = 0; i < 3; i++) part(root, geo.octa(0.03), glow(color, 2.2), [0, 0.22 + i * 0.15, 0.255 - i * 0.03], [0.18, 0, 0]);
  part(root, geo.torus(0.17, 0.025, Math.PI * 2, 16), mat(PAL.gold, { metalness: 0.6 }), [0, 0.58, 0], [Math.PI / 2, 0, 0]);
  // Pointed hood, masked face, eyes.
  part(root, geo.lathe([[0.17, 0.8], [0.18, 0.92], [0.13, 1.05], [0.05, 1.18], [0, 1.24]], 12), robe2);
  part(root, geo.sphere(0.1, 10, 8), mat('#0b0010'), [0, 0.92, 0.06]);
  part(root, geo.box(0.12, 0.05, 0.03), mat('#e2e8f0', { metalness: 0.3 }), [0, 0.9, 0.15]);
  eyes(root, [0, 0.95, 0.15], color, 0.04, 0.018);
  // Sleeves; the right hand cups the orb.
  mirrored((s) => part(root, geo.cone(0.09, 0.32, 10), robe, [s * 0.22, 0.6, 0.08], [-0.9, 0, s * 0.4]));
  const hand = node(root, 'weapon', [-0.3, 0.62, 0.26]);
  part(hand, geo.sphere(0.04, 8, 6), mat('#7c6a8a'), [0, -0.08, 0]);
  const orb = idle(node(hand, 'orb', [0, 0.04, 0]), { bob: 0.03, bobSpeed: 3 });
  part(orb, geo.sphere(0.08, 14, 12), glow(color, 2.8));
  const runes = idle(node(orb, 'runes', [0, 0, 0], [0.4, 0, 0.2]), { spin: 2.2 });
  part(runes, geo.torus(0.13, 0.006, Math.PI * 2, 6), glow('#f0abfc', 2), [0, 0, 0], [Math.PI / 2, 0, 0]);
  anchor(hand, ANCHOR_HAND, [0, 0.04, 0]);
  anchor(root, ANCHOR_HEAD, [0, 1.26, 0]);
  return { root, height: 1.26, radius: 0.32 };
}
