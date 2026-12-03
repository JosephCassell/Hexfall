/** Crimson Matriarch (Act II Elite): hovering vampire elder with bat-pinions, golden tiara, and orbiting blood gems. */

import * as THREE from 'three';
import { anchor, ANCHOR_HAND, ANCHOR_HEAD, geo, glow, group, idle, mat, metal, mirrored, node, PAL, part, type ModelSpec } from '../kit';
import { eyes } from './common';

export function crimsonMatriarch(color: string): ModelSpec {
  const root = new THREE.Group();
  const velvet = mat('#4c0519', { roughness: 0.55, flat: true });
  const obsidian = mat('#18181b', { roughness: 0.45, metalness: 0.3 });
  const pale = mat('#ffe4e6', { roughness: 0.35 });
  const gold = metal(PAL.gold);
  const ruby = glow(color, 3.0);

  // Hovering aristocratic gown & high collar (kept cleanly above y = 0.12).
  const body = idle(node(root, 'matriarch', [0, 0.14, 0]), { bob: 0.035, bobSpeed: 2.0 });
  part(body, geo.lathe([[0.24, 0.04], [0.19, 0.46], [0.14, 0.78], [0.19, 1.06], [0.11, 1.18]], 12), obsidian);
  part(body, geo.cape(0.46, 1.0, 0.14, 1.35, 0.04), velvet, [0, 1.12, -0.08]);
  part(body, geo.torus(0.16, 0.025, Math.PI * 1.2, 12), velvet, [0, 1.18, -0.03], [0.4, 0, Math.PI * 0.9]);

  // Sweeping crimson bat-wings.
  mirrored((s) => {
    const wg = group(body, [s * 0.16, 1.06, -0.1], [0, s * -0.22, s * -0.38]);
    part(wg, geo.box(0.56, 0.05, 0.04), obsidian, [s * 0.28, 0, 0]);
    part(wg, geo.cone(0.22, 0.44, 4), velvet, [s * 0.3, -0.2, -0.01], [Math.PI, 0, s * 0.12]);
  });

  // Pale noble visage & spiked golden tiara.
  const head = group(body, [0, 1.28, 0.02]);
  part(head, geo.sphere(0.11, 12, 10), pale, [0, 0, 0], [0, 0, 0], [0.92, 1.06, 0.95]);
  part(head, geo.torus(0.105, 0.015, Math.PI * 2, 12), gold, [0, 0.07, 0], [Math.PI / 2, 0, 0]);
  part(head, geo.cone(0.03, 0.11, 4), ruby, [0, 0.14, 0.09]);
  eyes(head, [0, 0.01, 0.1], color, 0.038, 0.018);

  // Orbiting sanguine shards.
  const ring = idle(node(body, 'covenOrbs', [0, 0.96, 0]), { spin: 1.6 });
  for (let i = 0; i < 3; i++) {
    const a = (i * Math.PI * 2) / 3;
    part(ring, geo.octa(0.05), ruby, [Math.cos(a) * 0.34, 0, Math.sin(a) * 0.34]);
  }

  // Right arm ('weapon' at -x) wielding a crimson-bladed rapier sceptre.
  const weapon = node(body, 'weapon', [-0.22, 1.06, 0.06], [-0.45, 0, -0.15]);
  part(weapon, geo.cyl(0.036, 0.03, 0.36, 7), obsidian, [0, -0.18, 0]);
  const blade = group(weapon, [0, -0.34, 0.04], [0.85, 0, 0]);
  part(blade, geo.torus(0.06, 0.014, Math.PI * 2, 10), gold, [0, 0.04, 0]);
  part(blade, geo.cone(0.032, 0.72, 4), ruby, [0, 0.42, 0]);

  anchor(weapon, ANCHOR_HAND, [0, -0.22, 0.22]);
  anchor(root, ANCHOR_HEAD, [0, 1.62, 0]);
  return { root, height: 1.62, radius: 0.48 };
}
