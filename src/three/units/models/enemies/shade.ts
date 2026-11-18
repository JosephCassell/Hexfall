/** Shade: a hooded wraith of layered translucent shrouds trailing into a wisp, with long raking claws. */

import * as THREE from 'three';
import { anchor, ANCHOR_HAND, ANCHOR_HEAD, geo, glow, group, idle, mat, mirrored, node, part, type ModelSpec } from '../kit';
import { eyes } from './common';

export function shade(color: string): ModelSpec {
  const root = new THREE.Group();
  const veil = mat(color, { emissive: color, emissiveIntensity: 0.55, transparent: 0.7, roughness: 0.35, doubleSide: true });
  const inner = mat('#1e1b4b', { emissive: '#312e81', emissiveIntensity: 0.4, transparent: 0.85, doubleSide: true });

  // Tail wisp and layered shrouds.
  part(root, geo.tube([[0, 0.55, 0], [0.04, 0.32, -0.06], [-0.05, 0.12, -0.14], [0.02, 0.0, -0.26]], 0.05, 18, 6), veil);
  part(root, geo.lathe([[0.04, 0.3], [0.2, 0.42], [0.27, 0.62], [0.2, 0.85], [0, 0.95]], 14), veil);
  part(root, geo.lathe([[0.02, 0.45], [0.15, 0.55], [0.18, 0.75], [0.12, 0.88], [0, 0.92]], 12), inner);
  part(root, geo.cape(0.46, 0.5, 0.15, 1.5, 0.06), veil, [0, 0.9, -0.08]);
  // Hood with a void face and burning eyes.
  part(root, geo.dome(0.18, 14, 10), inner, [0, 0.96, -0.02], [-0.3, 0, 0], [1, 1.25, 1.1]);
  part(root, geo.cone(0.1, 0.26, 10), inner, [0, 1.12, -0.12], [-1.0, 0, 0]);
  part(root, geo.sphere(0.12, 10, 8), mat('#05030d'), [0, 0.96, 0.04]);
  eyes(root, [0, 0.98, 0.15], '#e0e7ff', 0.05, 0.026);
  // Raking arms with long talons.
  const left = group(root, [0.24, 0.82, 0.04], [-1.0, 0, 0.6]);
  part(left, geo.cone(0.06, 0.42, 6), veil, [0, -0.21, 0], [Math.PI, 0, 0]);
  for (let i = -1; i <= 1; i++) part(left, geo.cone(0.01, 0.16, 3), glow('#c7d2fe', 1.4), [i * 0.025, -0.46, 0], [Math.PI, 0, 0]);
  const right = node(root, 'weapon', [-0.24, 0.82, 0.04], [-1.0, 0, -0.6]);
  part(right, geo.cone(0.06, 0.42, 6), veil, [0, -0.21, 0], [Math.PI, 0, 0]);
  for (let i = -1; i <= 1; i++) part(right, geo.cone(0.01, 0.16, 3), glow('#c7d2fe', 1.4), [i * 0.025, -0.46, 0], [Math.PI, 0, 0]);
  anchor(right, ANCHOR_HAND, [0, -0.5, 0]);
  // Motes circling the wraith.
  const motes = idle(node(root, 'motes', [0, 0.6, 0]), { spin: 1.4 });
  mirrored((s) => part(motes, geo.sphere(0.025, 6, 4), glow(color, 2.4), [s * 0.34, 0, s * 0.1]));
  anchor(root, ANCHOR_HEAD, [0, 1.2, 0]);
  return { root, height: 1.2, radius: 0.34 };
}
