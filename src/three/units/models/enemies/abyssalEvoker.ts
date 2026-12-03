/** Abyssal Evoker: void-robed astromancer with a high collar, spinning gravity torus rings, and a singularity staff. */

import * as THREE from 'three';
import { anchor, ANCHOR_HAND, ANCHOR_HEAD, geo, glow, group, idle, mat, metal, mirrored, node, part, type ModelSpec } from '../kit';
import { eyes } from './common';

export function abyssalEvoker(color: string): ModelSpec {
  const root = new THREE.Group();
  const voidRobe = mat('#170d2b', { roughness: 0.85, flat: true });
  const plumTrim = mat('#3b0764', { roughness: 0.72, flat: true });
  const gold = metal('#d4a017');
  const singularity = mat('#05020a', { roughness: 0.15, metalness: 0.85 });
  const riftGlow = glow(color, 3.0);

  // Layered astromancer robes sweeping cleanly above y = 0.02.
  part(
    root,
    geo.lathe(
      [
        [0.32, 0.02],
        [0.28, 0.28],
        [0.19, 0.62],
        [0.22, 0.92],
        [0.15, 1.06],
      ],
      12,
    ),
    voidRobe,
  );
  part(root, geo.lathe([[0.25, 0.34], [0.21, 0.58], [0.23, 0.88]], 10), plumTrim);
  part(root, geo.box(0.14, 0.68, 0.03), plumTrim, [0, 0.48, 0.21], [-0.1, 0, 0]);
  for (let i = 0; i < 3; i++) {
    part(root, geo.octa(0.028), riftGlow, [0, 0.26 + i * 0.18, 0.24 - i * 0.018]);
  }
  part(root, geo.torus(0.2, 0.022, Math.PI * 2, 16), gold, [0, 0.64, 0], [Math.PI / 2, 0, 0]);
  part(root, geo.cape(0.44, 0.88, 0.15, 1.35, 0.04), plumTrim, [0, 1.02, -0.11]);

  // High flared collar & void-shrouded astromancer crown.
  part(root, geo.cyl(0.22, 0.14, 0.24, 10), plumTrim, [0, 1.12, -0.04], [-0.28, 0, 0]);
  part(root, geo.torus(0.21, 0.016, Math.PI * 1.35, 14), gold, [0, 1.22, -0.06], [Math.PI / 2 - 0.28, 0, Math.PI * 0.825]);
  part(root, geo.sphere(0.105, 12, 10), singularity, [0, 1.12, 0.04]);
  part(root, geo.cone(0.09, 0.22, 6), voidRobe, [0, 1.26, 0.02], [-0.08, 0, 0]);
  eyes(root, [0, 1.12, 0.135], '#e9d5ff', 0.036, 0.017);

  // Spinning gravity-well torus rings orbiting behind the shoulders.
  const ring = idle(node(root, 'gravityRing', [0, 1.06, -0.04]), { spin: 1.5 });
  part(ring, geo.torus(0.3, 0.014, Math.PI * 2, 20), gold, [0, 0, 0], [0.55, 0, 0.3]);
  part(ring, geo.torus(0.25, 0.01, Math.PI * 2, 18), riftGlow, [0, 0, 0], [-0.45, 0, -0.35]);
  mirrored((s) => part(ring, geo.octa(0.032), riftGlow, [s * 0.3, 0, 0]));

  // Left arm (+x) conjuring a miniature dark-star singularity.
  const left = group(root, [0.24, 0.92, 0.06], [-0.7, 0, 0.25]);
  part(left, geo.cone(0.085, 0.34, 8), voidRobe, [0, -0.17, 0]);
  part(left, geo.sphere(0.048, 10, 8), singularity, [0, -0.4, 0.04]);
  part(left, geo.torus(0.075, 0.008, Math.PI * 2, 12), riftGlow, [0, -0.4, 0.04], [0.8, 0.3, 0]);

  // Right arm ('weapon' at -x) wielding the singularity staff.
  const weapon = node(root, 'weapon', [-0.26, 0.94, 0.06], [-0.28, 0, -0.1]);
  part(weapon, geo.cone(0.085, 0.32, 8), voidRobe, [0, -0.16, 0]);
  part(weapon, geo.cyl(0.02, 0.024, 1.18, 8), gold, [0, -0.12, 0.1]);
  part(weapon, geo.torus(0.115, 0.016, Math.PI * 1.65, 14), gold, [0, 0.56, 0.1], [0, 0, -Math.PI * 0.325]);
  part(weapon, geo.sphere(0.062, 12, 10), singularity, [0, 0.56, 0.1]);
  part(weapon, geo.torus(0.092, 0.012, Math.PI * 2, 14), riftGlow, [0, 0.56, 0.1], [1.1, 0.3, 0]);

  anchor(weapon, ANCHOR_HAND, [0, 0.56, 0.1]);
  anchor(root, ANCHOR_HEAD, [0, 1.38, 0]);
  return { root, height: 1.38, radius: 0.35 };
}
