/** Fallen Seraph (Act II boss): a hovering six-winged eclipse angel with a porcelain mask and sanguine spear. */

import * as THREE from 'three';
import { anchor, ANCHOR_HAND, ANCHOR_HEAD, geo, glow, group, idle, mat, metal, mirrored, node, PAL, part, type ModelSpec } from '../kit';
import { eyes } from './common';

export function fallenSeraph(color: string): ModelSpec {
  const root = new THREE.Group();
  const obsidian = mat('#18181b', { roughness: 0.45, metalness: 0.35, flat: true });
  const feather = mat('#3f1d2e', { roughness: 0.7, flat: true });
  const porcelain = mat(PAL.white, { roughness: 0.3 });
  const silver = metal('#cbd5e1');
  const eclipse = glow(color, 3.2);

  // Hovering body & trailing vestments (kept above y = 0.08 so bounds stay cleanly above floor).
  const body = idle(node(root, 'seraph', [0, 0.16, 0]), { bob: 0.035, bobSpeed: 1.9 });
  part(
    body,
    geo.lathe(
      [
        [0.14, 0.04],
        [0.26, 0.38],
        [0.2, 0.78],
        [0.26, 1.16],
        [0.16, 1.34],
      ],
      12,
    ),
    obsidian,
  );
  part(body, geo.cape(0.5, 1.08, 0.16, 1.35, 0.06), feather, [0, 1.22, -0.1]);
  part(body, geo.octa(0.09), eclipse, [0, 1.08, 0.22]);

  // Six razor-feathered seraphic wings (upper, middle, lower pairs).
  const wingPairs: [number, number, number, number][] = [
    [1.32, 0.55, 0.68, 0.28],
    [1.08, 0.15, 0.62, 0.18],
    [0.84, -0.32, 0.5, 0.1],
  ];
  mirrored((s) => {
    for (const [wy, tiltZ, span, sweep] of wingPairs) {
      const wg = group(body, [s * 0.18, wy, -0.12], [0, s * -sweep, s * -tiltZ]);
      part(wg, geo.box(span, 0.07, 0.04), obsidian, [s * (span * 0.5), 0, 0]);
      for (let f = 0; f < 4; f++) {
        const fx = s * (0.14 + f * (span * 0.22));
        part(wg, geo.cone(0.045, 0.34 - f * 0.04, 4), f === 3 ? eclipse : feather, [fx, -0.16, -0.01], [Math.PI, 0, s * 0.14]);
      }
    }
  });

  // Porcelain seraph mask with weeping sanguine eyes & fractured eclipse halo.
  const head = group(body, [0, 1.48, 0.04]);
  part(head, geo.sphere(0.135, 12, 10), porcelain, [0, 0, 0], [0, 0, 0], [0.9, 1.08, 0.95]);
  part(head, geo.dome(0.142, 10, 7), silver, [0, 0.02, -0.02], [-0.2, 0, 0]);
  eyes(head, [0, 0.01, 0.125], color, 0.042, 0.022);

  const halo = idle(node(body, 'halo', [0, 1.62, -0.08]), { spin: 1.2 });
  part(halo, geo.torus(0.24, 0.018, Math.PI * 1.65, 18), eclipse, [0, 0, 0], [0.25, 0, 0.4]);
  part(halo, geo.octa(0.055), eclipse, [0, 0.24, 0]);

  // Left arm (+x) gesturing in judgment.
  const left = group(body, [0.3, 1.2, 0.06], [-0.5, 0, 0.25]);
  part(left, geo.cyl(0.045, 0.038, 0.46, 7), silver, [0, -0.22, 0]);
  part(left, geo.octa(0.055), eclipse, [0, -0.48, 0.04]);

  // Right arm ('weapon' at -x) wielding a twin-pronged sanguine eclipse spear.
  const weapon = node(body, 'weapon', [-0.32, 1.22, 0.08], [-0.45, 0, -0.15]);
  part(weapon, geo.cyl(0.045, 0.038, 0.44, 7), silver, [0, -0.2, 0]);
  part(weapon, geo.cyl(0.022, 0.024, 1.56, 8), silver, [0, -0.22, 0.16], [0.42, 0, 0]);
  part(weapon, geo.torus(0.11, 0.018, Math.PI * 2, 12), eclipse, [0, 0.42, 0.44], [0.42, 0, 0]);
  mirrored((s) => {
    part(weapon, geo.cone(0.036, 0.28, 4), eclipse, [s * 0.06, 0.56, 0.5], [0.42, 0, s * -0.08]);
  });

  anchor(weapon, ANCHOR_HAND, [0, 0.36, 0.4]);
  anchor(root, ANCHOR_HEAD, [0, 1.98, 0]);
  return { root, height: 1.98, radius: 0.62 };
}
