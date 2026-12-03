/** Tomb Warden: hulking iron-caged corpse carrying an iron reliquary coffin on its back and swinging burial shackles. */

import * as THREE from 'three';
import { anchor, ANCHOR_HAND, ANCHOR_HEAD, geo, glow, group, mat, metal, mirrored, node, PAL, part, type ModelSpec, type Vec2 } from '../kit';
import { eyes, limb } from './common';

export function tombWarden(color: string): ModelSpec {
  const root = new THREE.Group();
  const iron = metal('#334155');
  const steel = metal(color);
  const flesh = mat('#78716c', { roughness: 0.78, flat: true });
  const leather = mat(PAL.darkLeather, { roughness: 0.82 });
  const soul = glow('#38bdf8', 2.6);

  // Heavy shackled boots & legs.
  mirrored((s) => {
    part(root, geo.box(0.13, 0.065, 0.2), iron, [s * 0.15, 0.0325, 0.03]);
    limb(root, [s * 0.15, 0.52, 0], [0, 0, 0], 0.46, 0.068, '#78716c');
    part(root, geo.torus(0.072, 0.016, Math.PI * 2, 10), iron, [s * 0.15, 0.16, 0], [Math.PI / 2, 0, 0]);
  });

  // Hulking hunched torso bound in iron bands & crossed leather straps.
  part(root, geo.box(0.34, 0.14, 0.24), leather, [0, 0.54, 0]);
  part(root, geo.sphere(0.25, 12, 10), flesh, [0, 0.84, 0.03], [0.18, 0, 0], [1.12, 1.15, 0.95]);
  for (const y of [0.68, 0.84, 0.98]) {
    part(root, geo.torus(0.245, 0.018, Math.PI * 2, 14), iron, [0, y, 0.03], [Math.PI / 2 + 0.15, 0, 0], [1.1, 0.95, 1]);
  }
  mirrored((s) => {
    part(root, geo.box(0.055, 0.46, 0.26), leather, [s * 0.11, 0.84, 0.03], [0, 0, s * 0.35]);
    part(root, geo.dome(0.125, 10, 6), steel, [s * 0.28, 1.0, 0.02], [0, 0, s * -0.35]);
  });

  // Caged gibbet-helm trapping the head.
  part(root, geo.sphere(0.105, 10, 8), flesh, [0, 1.14, 0.08]);
  eyes(root, [0, 1.15, 0.175], '#38bdf8', 0.038, 0.018);
  part(root, geo.cyl(0.13, 0.13, 0.035, 10), iron, [0, 1.05, 0.08]);
  part(root, geo.cyl(0.135, 0.135, 0.03, 10), iron, [0, 1.24, 0.08]);
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3;
    part(root, geo.box(0.018, 0.2, 0.018), iron, [Math.cos(a) * 0.125, 1.145, 0.08 + Math.sin(a) * 0.125]);
  }
  part(root, geo.cone(0.03, 0.09, 5), iron, [0, 1.29, 0.08]);

  // Iron coffin / reliquary strapped across the back.
  const coffinOutline: Vec2[] = [
    [-0.14, -0.44],
    [0.14, -0.44],
    [0.22, 0.12],
    [0.13, 0.44],
    [-0.13, 0.44],
    [-0.22, 0.12],
  ];
  const coffin = group(root, [0, 0.98, -0.2], [0.14, 0, 0]);
  part(coffin, geo.slab(coffinOutline, 0.2, 0.01), steel);
  for (const y of [-0.28, 0.08, 0.3]) {
    part(coffin, geo.box(0.45, 0.04, 0.23), iron, [0, y, 0]);
  }
  part(coffin, geo.box(0.16, 0.22, 0.03), soul, [0, 0.12, -0.1]);
  part(coffin, geo.box(0.12, 0.16, 0.03), soul, [0, 0.28, 0.1]);
  part(coffin, geo.box(0.035, 0.14, 0.035), iron, [0, 0.5, 0]);
  part(coffin, geo.box(0.1, 0.035, 0.035), iron, [0, 0.51, 0]);

  // Left arm (+x) trailing an open grave shackle chain.
  const leftArm = group(root, [0.3, 0.96, 0.04], [-0.45, 0, 0.18]);
  part(leftArm, geo.cyl(0.068, 0.058, 0.42, 7), flesh, [0, -0.2, 0]);
  part(leftArm, geo.cyl(0.072, 0.068, 0.12, 8), iron, [0, -0.36, 0]);
  for (let i = 0; i < 4; i++) {
    part(leftArm, geo.torus(0.038, 0.012, Math.PI * 2, 8), iron, [0, -0.46 - i * 0.055, 0.02], [0, (i % 2) * 1.57, 0]);
  }
  part(leftArm, geo.torus(0.06, 0.016, Math.PI * 1.7, 10), iron, [0, -0.71, 0.02], [0, 0, -Math.PI * 0.35]);

  // Right arm ('weapon' at -x) swinging a spiked burial-weight on heavy chains.
  const weapon = node(root, 'weapon', [-0.3, 0.96, 0.04], [-0.65, 0, -0.18]);
  part(weapon, geo.cyl(0.068, 0.058, 0.42, 7), flesh, [0, -0.2, 0]);
  part(weapon, geo.cyl(0.074, 0.068, 0.12, 8), iron, [0, -0.36, 0]);

  const chain = group(weapon, [0, -0.42, 0.02], [0.35, 0, 0]);
  for (let i = 0; i < 4; i++) {
    part(chain, geo.torus(0.04, 0.013, Math.PI * 2, 8), iron, [0, -0.05 - i * 0.06, 0], [0, (i % 2) * 1.57, 0]);
  }
  part(chain, geo.sphere(0.095, 8, 7), iron, [0, -0.35, 0]);
  part(chain, geo.torus(0.1, 0.015, Math.PI * 2, 10), soul, [0, -0.35, 0], [Math.PI / 2, 0, 0]);
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2;
    part(chain, geo.cone(0.024, 0.08, 4), steel, [Math.cos(a) * 0.11, -0.35, Math.sin(a) * 0.11], [0, 0, -Math.cos(a) * 1.57]);
  }
  part(chain, geo.cone(0.028, 0.09, 5), steel, [0, -0.46, 0], [Math.PI, 0, 0]);

  anchor(weapon, ANCHOR_HAND, [0, -0.44, 0.04]);
  anchor(root, ANCHOR_HEAD, [0, 1.48, 0]);
  return { root, height: 1.48, radius: 0.44 };
}
