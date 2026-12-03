/** Starshard Marksman: hovering astral sentinel with a starlight halo, silver-and-indigo robes, and a crescent energy bow. */

import * as THREE from 'three';
import { anchor, ANCHOR_HAND, ANCHOR_HEAD, geo, glow, group, idle, mat, metal, mirrored, node, part, type ModelSpec } from '../kit';
import { eyes } from './common';

export function starshardArcher(color: string): ModelSpec {
  const root = new THREE.Group();
  const indigoRobe = mat('#1e1b4b', { roughness: 0.72, flat: true });
  const astralCloth = mat('#3730a3', { roughness: 0.65, flat: true });
  const silver = metal('#cbd5e1');
  const starGlow = glow(color, 3.0);
  const cyanStar = glow('#7dd3fc', 2.6);

  // Hovering body kept cleanly above y = 0.14.
  const body = idle(node(root, 'sentinel', [0, 0.18, 0]), { bob: 0.028, bobSpeed: 2.1 });
  part(
    body,
    geo.lathe(
      [
        [0.05, 0.02],
        [0.16, 0.22],
        [0.13, 0.54],
        [0.18, 0.82],
        [0.12, 0.96],
      ],
      12,
    ),
    indigoRobe,
  );
  part(body, geo.box(0.14, 0.56, 0.03), astralCloth, [0, 0.5, 0.15], [-0.06, 0, 0]);
  part(body, geo.cape(0.38, 0.76, 0.14, 1.3, 0.05), astralCloth, [0, 0.88, -0.1]);
  part(body, geo.torus(0.14, 0.018, Math.PI * 2, 12), silver, [0, 0.56, 0], [Math.PI / 2, 0, 0]);
  part(body, geo.octa(0.048), starGlow, [0, 0.76, 0.17]);

  // Silver shoulder crescents & floating starshard quiver.
  mirrored((s) => {
    part(body, geo.dome(0.1, 10, 6), silver, [s * 0.2, 0.88, 0], [0, 0, s * -0.4]);
    part(body, geo.octa(0.035), cyanStar, [s * 0.23, 0.95, 0]);
  });
  part(body, geo.cyl(0.045, 0.038, 0.34, 8), silver, [0.12, 0.8, -0.16], [0.22, 0, -0.22]);
  for (let i = 0; i < 3; i++) {
    part(body, geo.cone(0.018, 0.12, 4), cyanStar, [0.09 + i * 0.03, 1.0, -0.19], [0.22, 0, -0.22]);
  }

  // Smooth silver sentinel mask & pointed crest.
  const head = group(body, [0, 1.05, 0.02]);
  part(head, geo.sphere(0.105, 12, 10), silver, [0, 0, 0], [0, 0, 0], [0.88, 1.08, 0.95]);
  part(head, geo.cone(0.075, 0.17, 6), indigoRobe, [0, 0.12, -0.01], [-0.12, 0, 0]);
  eyes(head, [0, 0.01, 0.098], color, 0.034, 0.016);

  // Spinning starlight halo behind the mask.
  const halo = idle(node(body, 'halo', [0, 1.1, -0.09]), { spin: 1.1 });
  part(halo, geo.torus(0.16, 0.012, Math.PI * 2, 18), silver);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    part(halo, geo.octa(0.03), starGlow, [Math.cos(a) * 0.16, Math.sin(a) * 0.16, 0]);
  }

  // Left arm (+x) bracing forward toward the bow.
  const left = group(body, [0.19, 0.84, 0.05], [-1.15, 0, 0.22]);
  part(left, geo.cyl(0.038, 0.032, 0.36, 7), silver, [0, -0.18, 0]);

  // Right arm ('weapon' at -x) wielding the crescent energy bow & nocked starshard arrow.
  const weapon = node(body, 'weapon', [-0.18, 0.82, 0.08], [0, 0.14, 0]);
  part(weapon, geo.cyl(0.038, 0.032, 0.34, 7), silver, [0, -0.04, 0.14], [-1.35, 0, -0.15]);
  const bow = group(weapon, [0.1, -0.06, 0.28], [0, 0, -0.08]);
  part(
    bow,
    geo.tube(
      [
        [0, -0.36, -0.06],
        [0, -0.22, 0.05],
        [0, 0, 0.09],
        [0, 0.22, 0.05],
        [0, 0.36, -0.06],
      ],
      0.02,
      20,
      6,
    ),
    silver,
  );
  mirrored((s) => {
    part(bow, geo.cone(0.028, 0.12, 4), starGlow, [0, s * 0.39, -0.08], [s * -0.45, 0, s === 1 ? 0 : Math.PI]);
  });
  part(bow, geo.cyl(0.005, 0.005, 0.72, 4), cyanStar, [0, 0, -0.06]);
  // Nocked starlight arrow pointing +z.
  part(bow, geo.cyl(0.008, 0.008, 0.44, 6), starGlow, [0, 0, 0.1], [Math.PI / 2, 0, 0]);
  part(bow, geo.cone(0.026, 0.1, 4), cyanStar, [0, 0, 0.34], [Math.PI / 2, 0, 0]);

  anchor(bow, ANCHOR_HAND, [0, 0, 0.34]);
  anchor(root, ANCHOR_HEAD, [0, 1.44, 0]);
  return { root, height: 1.44, radius: 0.36 };
}
