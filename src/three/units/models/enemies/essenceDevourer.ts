/** Essence Devourer (Act III): hovering eldritch manta-leech with swept void-fins and pulsing bloodshield core. */

import * as THREE from 'three';
import { anchor, ANCHOR_HAND, ANCHOR_HEAD, geo, glow, group, idle, mat, mirrored, node, part, type ModelSpec } from '../kit';
import { eyes } from './common';

export function essenceDevourer(color: string): ModelSpec {
  const root = new THREE.Group();
  const carapace = mat('#3b0764', { roughness: 0.45, metalness: 0.25, flat: true });
  const membrane = mat('#701a75', { roughness: 0.6, flat: true });
  const fang = mat('#fbcfe8', { roughness: 0.35 });
  const core = glow(color, 3.2);

  // Hovering predatory ray-body well above y = 0.25.
  const body = idle(node(root, 'devourer', [0, 0.68, 0]), { bob: 0.05, bobSpeed: 3.1 });
  part(body, geo.sphere(0.2, 12, 10), carapace, [0, 0, 0], [0, 0, 0], [1.0, 0.68, 1.45]);
  part(body, geo.octa(0.11), core, [0, 0.08, -0.02]);

  // Swept lateral wings & barbed tail.
  mirrored((s) => {
    const wing = group(body, [s * 0.14, 0.02, 0], [0, s * -0.2, s * -0.15]);
    part(wing, geo.cone(0.18, 0.46, 4), membrane, [s * 0.22, 0, -0.04], [0, 0, s * -Math.PI / 2]);
  });
  part(body, geo.cone(0.06, 0.42, 5), carapace, [0, -0.02, -0.4], [-Math.PI / 2, 0, 0]);
  eyes(body, [0, 0.05, 0.25], '#fce7f3', 0.075, 0.024);

  // Right / front hooked mandibles ('weapon').
  const weapon = node(body, 'weapon', [0, -0.04, 0.24]);
  mirrored((s) => {
    part(weapon, geo.cone(0.032, 0.18, 4), fang, [s * 0.08, -0.02, 0.1], [Math.PI / 2, s * -0.25, 0]);
  });

  anchor(weapon, ANCHOR_HAND, [0, -0.02, 0.16]);
  anchor(root, ANCHOR_HEAD, [0, 1.08, 0]);
  return { root, height: 1.08, radius: 0.38 };
}
