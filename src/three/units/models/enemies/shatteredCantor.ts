/** Shattered Cantor (Act III): hovering fractured-porcelain choir priest with orbiting shards and tuning-fork sceptre. */

import * as THREE from 'three';
import { anchor, ANCHOR_HAND, ANCHOR_HEAD, geo, glow, group, idle, mat, metal, mirrored, node, PAL, part, type ModelSpec } from '../kit';
import { eyes } from './common';

export function shatteredCantor(color: string): ModelSpec {
  const root = new THREE.Group();
  const vestment = mat('#2e1065', { roughness: 0.55, flat: true });
  const porcelain = mat(PAL.white, { roughness: 0.28 });
  const silver = metal('#cbd5e1');
  const astral = glow(color, 2.9);

  // Hovering choir robe well above y = 0.14.
  const body = idle(node(root, 'cantor', [0, 0.16, 0]), { bob: 0.035, bobSpeed: 2.1 });
  part(body, geo.lathe([[0.18, 0.04], [0.22, 0.38], [0.15, 0.78], [0.19, 1.06], [0.11, 1.18]], 12), vestment);
  part(body, geo.box(0.09, 0.82, 0.04), silver, [0, 0.62, 0.16]);

  // Porcelain choir mask & silver mitre.
  part(body, geo.sphere(0.105, 12, 10), porcelain, [0, 1.28, 0.02], [0, 0, 0], [0.9, 1.08, 0.95]);
  part(body, geo.cone(0.09, 0.22, 6), silver, [0, 1.44, 0]);
  eyes(body, [0, 1.29, 0.11], '#a855f7', 0.036, 0.017);

  // Orbiting resonant crystal shards around shoulders.
  const ring = idle(node(body, 'shards', [0, 1.18, 0]), { spin: -1.3 });
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2;
    part(ring, geo.octa(0.05), astral, [Math.cos(a) * 0.32, 0.04 * (i % 2), Math.sin(a) * 0.32]);
  }

  // Left arm (+x) raised in song.
  const left = group(body, [0.2, 1.04, 0.04], [-0.7, 0, 0.22]);
  part(left, geo.cyl(0.036, 0.044, 0.32, 7), vestment, [0, -0.16, 0]);

  // Right arm ('weapon' at -x) holding a two-pronged astral tuning-fork sceptre.
  const weapon = node(body, 'weapon', [-0.21, 1.04, 0.04], [-0.35, 0, -0.12]);
  part(weapon, geo.cyl(0.036, 0.044, 0.32, 7), vestment, [0, -0.16, 0]);
  const fork = group(weapon, [0, -0.28, 0.06], [0.45, 0, 0]);
  part(fork, geo.cyl(0.018, 0.02, 0.72, 8), silver, [0, 0.24, 0]);
  part(fork, geo.box(0.14, 0.03, 0.03), silver, [0, 0.6, 0]);
  mirrored((s) => part(fork, geo.box(0.024, 0.26, 0.024), astral, [s * 0.055, 0.74, 0]));

  anchor(weapon, ANCHOR_HAND, [0, -0.1, 0.28]);
  anchor(root, ANCHOR_HEAD, [0, 1.72, 0]);
  return { root, height: 1.72, radius: 0.36 };
}
