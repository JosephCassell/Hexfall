/** Wailing Banshee: translucent spectral apparition with flowing ghostly shrouds, screaming maw and spectral talons. */

import * as THREE from 'three';
import { anchor, ANCHOR_HAND, ANCHOR_HEAD, geo, glow, group, idle, mat, mirrored, node, part, type ModelSpec } from '../kit';
import { eyes } from './common';

export function banshee(color: string): ModelSpec {
  const root = new THREE.Group();
  const spectral = mat(color, { emissive: color, emissiveIntensity: 0.6, transparent: 0.68, roughness: 0.35, doubleSide: true });
  const inner = mat('#042f2e', { emissive: '#115e59', emissiveIntensity: 0.45, transparent: 0.85, doubleSide: true });

  // Floating ethereal tail and wispy shrouds.
  part(root, geo.tube([[0, 0.58, 0], [-0.03, 0.34, -0.05], [0.04, 0.16, -0.12], [-0.02, 0.05, -0.22]], 0.05, 18, 6), spectral);
  part(root, geo.lathe([[0.04, 0.28], [0.18, 0.42], [0.24, 0.64], [0.18, 0.86], [0, 0.94]], 14), spectral);
  part(root, geo.lathe([[0.02, 0.42], [0.13, 0.55], [0.16, 0.74], [0.11, 0.86], [0, 0.9]], 12), inner);
  part(root, geo.cape(0.48, 0.52, 0.14, 1.45, 0.06), spectral, [0, 0.88, -0.08]);
  // Screaming ghostly head: open jaw cavity, glowing spectral eyes, floating hair.
  part(root, geo.dome(0.16, 12, 8), inner, [0, 0.96, -0.01], [-0.2, 0, 0], [1, 1.2, 1.1]);
  part(root, geo.sphere(0.11, 10, 8), inner, [0, 0.95, 0.04]);
  // Hollow wailing mouth.
  part(root, geo.box(0.08, 0.06, 0.05), mat('#021a19'), [0, 0.88, 0.12]);
  eyes(root, [0, 0.97, 0.13], '#5eead4', 0.042, 0.022);
  // Floating hair strands streaming back and up.
  for (let i = -2; i <= 2; i++) {
    part(root, geo.cone(0.022, 0.3, 4), spectral, [i * 0.05, 1.08, -0.08 + Math.abs(i) * 0.02], [-0.7, 0, i * 0.25]);
  }
  // Left ethereal arm.
  const left = group(root, [0.22, 0.82, 0.02], [-0.9, 0, 0.5]);
  part(left, geo.cone(0.055, 0.4, 6), spectral, [0, -0.2, 0], [Math.PI, 0, 0]);
  for (let i = -1; i <= 1; i++) part(left, geo.cone(0.01, 0.14, 3), glow('#5eead4', 1.5), [i * 0.022, -0.42, 0], [Math.PI, 0, 0]);
  // Right ethereal arm (weapon node).
  const arm = node(root, 'weapon', [-0.22, 0.82, 0.02], [-0.9, 0, -0.5]);
  part(arm, geo.cone(0.055, 0.4, 6), spectral, [0, -0.2, 0], [Math.PI, 0, 0]);
  for (let i = -1; i <= 1; i++) part(arm, geo.cone(0.01, 0.14, 3), glow('#5eead4', 1.5), [i * 0.022, -0.42, 0], [Math.PI, 0, 0]);
  anchor(arm, ANCHOR_HAND, [0, -0.44, 0]);
  // Orbiting spectral motes.
  const motes = idle(node(root, 'motes', [0, 0.65, 0]), { spin: 1.8 });
  mirrored((s) => part(motes, geo.sphere(0.025, 6, 4), glow(color, 2.5), [s * 0.32, 0, s * 0.08]));
  anchor(root, ANCHOR_HEAD, [0, 1.2, 0]);
  return { root, height: 1.2, radius: 0.34 };
}
