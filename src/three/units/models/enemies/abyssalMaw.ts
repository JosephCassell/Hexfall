/** Abyssal Maw (Act III final boss): a primordial void-behemoth with a tooth-lined chest maw, magenta eye cluster, dorsal spikes, and lashing tendrils. */

import * as THREE from 'three';
import { anchor, ANCHOR_HAND, ANCHOR_HEAD, geo, glow, group, idle, mat, mirrored, node, PAL, part, type ModelSpec } from '../kit';
import { eyes } from './common';

export function abyssalMaw(color: string): ModelSpec {
  const root = new THREE.Group();
  const carapace = mat('#140d1f', { roughness: 0.48, metalness: 0.25, flat: true });
  const flesh = mat('#2e1035', { roughness: 0.72, flat: true });
  const gullet = mat('#07030c', { roughness: 0.9 });
  const fang = mat(PAL.bone, { roughness: 0.45, flat: true });
  const voidGlow = glow(color, 3.2);

  // Pillar behemoth legs & taloned feet grounded cleanly above y = 0.025.
  mirrored((s) => {
    part(root, geo.sphere(0.16, 10, 8), carapace, [s * 0.28, 0.1, 0.06], [0, 0, 0], [1.1, 0.45, 1.35]);
    for (let c = -1; c <= 1; c++) {
      part(root, geo.cone(0.032, 0.12, 4), fang, [s * 0.28 + c * 0.07, 0.065, 0.25], [Math.PI / 2 + 0.15, 0, c * -0.15]);
    }
    part(root, geo.cyl(0.15, 0.17, 0.48, 8), flesh, [s * 0.28, 0.34, -0.02], [0.12, 0, 0]);
    part(root, geo.sphere(0.18, 10, 8), carapace, [s * 0.28, 0.64, 0.04], [0, 0, 0], [1.05, 1.15, 1.1]);
  });

  // Broad armored hunch & gaping tooth-lined abyssal maw across the front torso.
  part(root, geo.sphere(0.42, 12, 10), flesh, [0, 0.88, -0.02], [0, 0, 0], [1.12, 0.95, 1.02]);
  part(root, geo.sphere(0.5, 14, 10), carapace, [0, 1.28, -0.06], [0.22, 0, 0], [1.18, 1.05, 1.08]);

  part(root, geo.sphere(0.32, 12, 10), gullet, [0, 1.12, 0.24], [0, 0, 0], [0.95, 1.18, 0.55]);
  part(root, geo.octa(0.12), voidGlow, [0, 1.12, 0.28]);
  part(root, geo.torus(0.32, 0.048, Math.PI, 12), flesh, [0, 1.14, 0.32], [0.15, 0, 0]);
  part(root, geo.torus(0.3, 0.045, Math.PI, 12), flesh, [0, 1.1, 0.32], [-0.15, 0, Math.PI]);
  for (let i = -2; i <= 2; i++) {
    const a = (i / 2.4) * (Math.PI * 0.42);
    part(root, geo.cone(0.036, 0.16, 4), fang, [Math.sin(a) * 0.29, 1.14 + Math.cos(a) * 0.27, 0.37], [Math.PI * 0.82, 0, a * 0.7]);
    part(root, geo.cone(0.036, 0.15, 4), fang, [Math.sin(a) * 0.27, 1.1 - Math.cos(a) * 0.25, 0.37], [0.45, 0, -a * 0.7]);
  }

  // Jutting predator upper maw-head & cluster of 11 glowing magenta eyes.
  part(root, geo.dome(0.26, 12, 7), carapace, [0, 1.54, 0.16], [0.28, 0, 0], [1.15, 0.85, 1.25]);
  part(root, geo.box(0.32, 0.1, 0.28), gullet, [0, 1.48, 0.24]);
  part(root, geo.box(0.34, 0.08, 0.28), carapace, [0, 1.4, 0.24], [0.32, 0, 0]);
  mirrored((s) => {
    part(root, geo.cone(0.032, 0.13, 4), fang, [s * 0.12, 1.51, 0.38], [Math.PI * 0.88, 0, s * 0.1]);
    part(root, geo.cone(0.028, 0.11, 4), fang, [s * 0.05, 1.52, 0.4], [Math.PI * 0.88, 0, 0]);
    part(root, geo.cone(0.03, 0.12, 4), fang, [s * 0.1, 1.43, 0.37], [0.25, 0, s * -0.1]);
  });

  part(root, geo.sphere(0.038, 8, 6), voidGlow, [0, 1.66, 0.36]);
  eyes(root, [0, 1.62, 0.39], color, 0.075, 0.028);
  eyes(root, [0, 1.68, 0.33], color, 0.13, 0.024);
  eyes(root, [0, 1.59, 0.36], color, 0.17, 0.02);
  eyes(root, [0, 1.72, 0.24], color, 0.085, 0.02);
  eyes(root, [0, 1.52, 0.44], color, 0.28, 0.024);

  // Towering dorsal void-spikes rising along the hunch to height ~1.96.
  part(root, geo.cone(0.085, 0.44, 5), carapace, [0, 1.74, -0.08], [-0.18, 0, 0]);
  part(root, geo.cone(0.06, 0.38, 4), voidGlow, [0, 1.77, -0.14], [-0.22, 0, 0]);
  part(root, geo.cone(0.075, 0.38, 5), voidGlow, [0, 1.62, -0.34], [-0.55, 0, 0]);
  part(root, geo.cone(0.065, 0.32, 5), carapace, [0, 1.36, -0.48], [-0.85, 0, 0]);
  mirrored((s) => {
    part(root, geo.dome(0.24, 10, 6), carapace, [s * 0.46, 1.38, 0.02], [0, 0, s * -0.4]);
    part(root, geo.cone(0.065, 0.36, 5), voidGlow, [s * 0.32, 1.72, -0.1], [-0.25, 0, s * -0.35]);
    part(root, geo.cone(0.055, 0.3, 5), carapace, [s * 0.52, 1.56, -0.02], [-0.15, 0, s * -0.55]);
  });

  // Lashing abyssal tendrils curling from the flanks & lower spine cleanly above y = 0.14.
  const tendrils = idle(node(root, 'tendrils', [0, 0, 0]), { bob: 0.025, bobSpeed: 2.3 });
  mirrored((s) => {
    part(
      tendrils,
      geo.tube(
        [
          [s * 0.34, 0.96, -0.1],
          [s * 0.58, 0.58, 0.06],
          [s * 0.64, 0.34, 0.28],
          [s * 0.56, 0.48, 0.46],
        ],
        0.042,
        14,
        6,
      ),
      flesh,
    );
    part(tendrils, geo.octa(0.05), voidGlow, [s * 0.56, 0.48, 0.46]);
    part(
      tendrils,
      geo.tube(
        [
          [s * 0.22, 0.72, -0.26],
          [s * 0.44, 0.28, -0.44],
          [s * 0.54, 0.18, -0.24],
          [s * 0.6, 0.32, -0.08],
        ],
        0.038,
        14,
        6,
      ),
      carapace,
    );
    part(tendrils, geo.cone(0.04, 0.14, 4), fang, [s * 0.6, 0.38, -0.04], [0.4, 0, s * -0.3]);
  });

  // Left claw arm (+x) & right rending void-claw ('weapon' at -x).
  const left = group(root, [0.52, 1.32, 0.08], [-0.48, 0, 0.22]);
  part(left, geo.cyl(0.11, 0.095, 0.46, 8), flesh, [0, -0.2, 0]);
  part(left, geo.cyl(0.12, 0.085, 0.42, 8), carapace, [0, -0.52, 0.1], [0.45, 0, 0]);
  for (let c = -1; c <= 1; c++) {
    part(left, geo.cone(0.034, 0.22, 4), fang, [c * 0.055, -0.74, 0.24], [Math.PI * 0.78, 0, c * -0.15]);
  }

  const weapon = node(root, 'weapon', [-0.54, 1.34, 0.1], [-0.58, 0, -0.22]);
  part(weapon, geo.cyl(0.12, 0.1, 0.48, 8), flesh, [0, -0.22, 0]);
  part(weapon, geo.sphere(0.12, 8, 6), carapace, [0, -0.44, 0.02]);
  part(weapon, geo.cyl(0.13, 0.095, 0.46, 8), carapace, [0, -0.62, 0.14], [0.45, 0, 0]);
  for (let c = -1; c <= 1; c++) {
    part(weapon, geo.cone(0.04, 0.28, 4), fang, [c * 0.065, -0.86, 0.3], [Math.PI * 0.76, 0, c * -0.16]);
  }
  part(weapon, geo.octa(0.08), voidGlow, [0, -0.78, 0.28]);

  anchor(weapon, ANCHOR_HAND, [0, -0.8, 0.28]);
  anchor(root, ANCHOR_HEAD, [0, 1.96, 0]);
  return { root, height: 1.96, radius: 0.66 };
}
