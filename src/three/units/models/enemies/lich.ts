/** Void Lich (boss): a floating crowned skeleton in tattered robes, skeletal hands and an orbiting void orb. */

import * as THREE from 'three';
import { anchor, ANCHOR_HAND, ANCHOR_HEAD, geo, glow, group, idle, mat, mirrored, node, PAL, part, type ModelSpec } from '../kit';
import { ribcage, skull } from './common';

function claw(p: THREE.Object3D): void {
  part(p, geo.sphere(0.04, 6, 5), mat(PAL.bone), [0, 0, 0]);
  for (let i = -1; i <= 1; i++) part(p, geo.cone(0.011, 0.12, 3), mat(PAL.bone), [i * 0.025, -0.07, 0.02], [Math.PI - 0.3, 0, 0]);
}

export function lich(color: string): ModelSpec {
  const root = new THREE.Group();
  const robe = mat('#1e0b33', { roughness: 0.85, doubleSide: true });
  const trim = glow(color, 1.4);
  const gold = mat(PAL.gold, { metalness: 0.75, roughness: 0.3 });

  // Ragged robe tapering to nothing (it floats), layered mantle.
  part(root, geo.cape(0.6, 0.85, 0.05, 0.55, 0.08), robe, [0, 1.0, 0.12], [0, Math.PI, 0]);
  part(root, geo.cape(0.6, 0.95, 0.12, 0.6, 0.08), robe, [0, 1.0, -0.12]);
  part(root, geo.lathe([[0.04, 0.12], [0.2, 0.5], [0.27, 0.85], [0.24, 1.05], [0.16, 1.2]], 12), robe);
  part(root, geo.torus(0.25, 0.02, Math.PI * 2, 20), trim, [0, 0.95, 0], [Math.PI / 2, 0, 0]);
  ribcage(root, [0, 0.98, 0.05], 0.14, 3, PAL.bone);
  part(root, geo.lathe([[0.36, 1.05], [0.3, 1.2], [0.18, 1.3]], 14), mat('#2e1065', { roughness: 0.8, doubleSide: true }));
  mirrored((s) => {
    for (let i = 0; i < 3; i++) part(root, geo.cone(0.03, 0.22, 4), gold, [s * (0.22 + i * 0.06), 1.28 - i * 0.04, -0.05], [0, 0, s * -(0.6 + i * 0.2)]);
  });
  // Crowned skull.
  skull(root, [0, 1.46, 0.03], 0.13, PAL.bone, color);
  part(root, geo.torus(0.12, 0.02, Math.PI * 2, 16), gold, [0, 1.56, 0.02], [Math.PI / 2, 0, 0]);
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2;
    part(root, geo.cone(0.022, i === 0 ? 0.2 : 0.13, 4), gold, [Math.sin(a) * 0.12, 1.64, Math.cos(a) * 0.12 + 0.02]);
  }
  part(root, geo.octa(0.03), glow(color, 3), [0, 1.62, 0.15]);
  // Sleeves with skeletal hands; the right hand commands the orb.
  mirrored((s) => part(root, geo.cone(0.12, 0.46, 10), robe, [s * 0.3, 1.0, 0.1], [-0.8, 0, s * 0.6]));
  claw(group(root, [0.42, 0.82, 0.3]));
  const hand = node(root, 'weapon', [-0.42, 0.86, 0.3]);
  claw(hand);
  const orb = idle(node(hand, 'orb', [0, 0.18, 0.05]), { bob: 0.04, bobSpeed: 2.2 });
  part(orb, geo.sphere(0.11, 16, 12), glow(color, 3));
  part(orb, geo.sphere(0.06, 10, 8), mat('#0b0420'));
  const shards = idle(node(orb, 'shards'), { spin: 2.4 });
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    part(shards, geo.octa(0.03), glow('#f0abfc', 2.4), [Math.sin(a) * 0.2, (i % 2) * 0.05, Math.cos(a) * 0.2], [0, 0, 0], [0.6, 1.4, 0.6]);
  }
  anchor(hand, ANCHOR_HAND, [0, 0.18, 0.05]);
  anchor(root, ANCHOR_HEAD, [0, 1.84, 0]);
  return { root, height: 1.84, radius: 0.42 };
}
