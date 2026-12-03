/** Abyssal Choirister (Act III warband elite): a hovering eldritch high-cantor with a cathedral organ-pipe shard halo and magenta sceptre. */

import * as THREE from 'three';
import { anchor, ANCHOR_HAND, ANCHOR_HEAD, geo, glow, group, idle, mat, metal, mirrored, node, PAL, part, type ModelSpec } from '../kit';
import { eyes } from './common';

export function abyssalChoirister(color: string): ModelSpec {
  const root = new THREE.Group();
  const vestment = mat('#140f1f', { roughness: 0.82, flat: true });
  const velvet = mat('#3b0764', { roughness: 0.7, flat: true });
  const giltBrass = metal('#caa24d');
  const boneMask = mat(PAL.bone, { roughness: 0.38 });
  const resonance = glow(color, 3.2);

  // Hovering body & layered liturgical vestments suspended cleanly above y = 0.18.
  const body = idle(node(root, 'choirister', [0, 0.18, 0]), { bob: 0.03, bobSpeed: 2.0 });
  part(
    body,
    geo.lathe(
      [
        [0.12, 0.02],
        [0.28, 0.22],
        [0.21, 0.62],
        [0.25, 1.0],
        [0.15, 1.18],
      ],
      12,
    ),
    vestment,
  );
  mirrored((s) => part(body, geo.cone(0.035, 0.18, 5), velvet, [s * 0.14, 0.11, -0.06], [Math.PI, 0, s * 0.15]));
  part(body, geo.box(0.16, 0.82, 0.04), velvet, [0, 0.56, 0.21], [-0.08, 0, 0]);
  part(body, geo.torus(0.21, 0.025, Math.PI * 2, 14), giltBrass, [0, 1.12, 0], [Math.PI / 2, 0, 0]);
  part(body, geo.octa(0.065), resonance, [0, 0.96, 0.23]);
  part(body, geo.cape(0.48, 0.96, 0.16, 1.38, 0.05), velvet, [0, 1.1, -0.11]);

  mirrored((s) => {
    part(body, geo.dome(0.14, 10, 6), vestment, [s * 0.25, 1.1, 0], [0, 0, s * -0.35]);
    part(body, geo.torus(0.135, 0.018, Math.PI, 10), giltBrass, [s * 0.25, 1.1, 0], [Math.PI / 2, 0, s * -0.35]);
  });

  // Cathedral organ-pipe & levitating shard halo fanned behind the back.
  part(body, geo.torus(0.32, 0.022, Math.PI * 1.15, 16), giltBrass, [0, 1.06, -0.18], [0, 0, -Math.PI * 0.075]);
  part(body, geo.cyl(0.036, 0.032, 0.56, 8), giltBrass, [0, 1.15, -0.2]);
  part(body, geo.cone(0.042, 0.1, 6), resonance, [0, 1.43, -0.2]);
  mirrored((s) => {
    part(body, geo.cyl(0.03, 0.026, 0.5, 8), giltBrass, [s * 0.11, 1.12, -0.2], [0, 0, s * -0.14]);
    part(body, geo.octa(0.038), resonance, [s * 0.15, 1.39, -0.2]);
    part(body, geo.cyl(0.026, 0.022, 0.42, 8), giltBrass, [s * 0.22, 1.06, -0.19], [0, 0, s * -0.28]);
    part(body, geo.octa(0.034), resonance, [s * 0.28, 1.28, -0.19]);
    part(body, geo.cone(0.035, 0.22, 4), resonance, [s * 0.38, 1.12, -0.16], [0, 0, s * -0.55]);
  });

  const halo = idle(node(body, 'halo', [0, 1.26, -0.14]), { spin: 1.1 });
  part(halo, geo.torus(0.22, 0.014, Math.PI * 2, 16), resonance);

  // Tall cantor cowl & singing bone mask with resonant hollow mouth.
  part(body, geo.cone(0.14, 0.28, 8), vestment, [0, 1.34, 0.01], [-0.1, 0, 0]);
  part(body, geo.sphere(0.105, 12, 10), boneMask, [0, 1.26, 0.05], [0, 0, 0], [0.88, 1.12, 0.92]);
  part(body, geo.torus(0.026, 0.008, Math.PI * 2, 10), giltBrass, [0, 1.21, 0.142]);
  part(body, geo.sphere(0.02, 8, 6), resonance, [0, 1.21, 0.136]);
  eyes(body, [0, 1.28, 0.14], color, 0.036, 0.016);

  // Left arm (+x): conducting hand holding a resonant chord-shard.
  const left = group(body, [0.26, 1.04, 0.05], [-0.62, 0, 0.22]);
  part(left, geo.cyl(0.045, 0.065, 0.36, 7), vestment, [0, -0.17, 0]);
  part(left, geo.octa(0.05), resonance, [0, -0.4, 0.05]);

  // Right arm ('weapon' at -x): glowing magenta tuning-fork choir sceptre.
  const weapon = node(body, 'weapon', [-0.27, 1.06, 0.06], [-0.48, 0, -0.14]);
  part(weapon, geo.cyl(0.045, 0.065, 0.34, 7), vestment, [0, -0.16, 0]);
  const sceptre = group(weapon, [0, -0.34, 0.05], [0.85, 0, 0]);
  part(sceptre, geo.cyl(0.02, 0.024, 0.92, 8), giltBrass, [0, 0.22, 0]);
  part(sceptre, geo.torus(0.09, 0.018, Math.PI * 1.3, 12), giltBrass, [0, 0.72, 0], [0, 0, Math.PI * 0.85]);
  mirrored((s) => part(sceptre, geo.cyl(0.014, 0.016, 0.22, 6), giltBrass, [s * 0.085, 0.84, 0]));
  part(sceptre, geo.octa(0.075), resonance, [0, 0.8, 0]);

  anchor(sceptre, ANCHOR_HAND, [0, 0.78, 0]);
  anchor(root, ANCHOR_HEAD, [0, 1.66, 0]);
  return { root, height: 1.66, radius: 0.46 };
}
