/** Oblivion Knight (Act III elite): a towering horned deathless void-champion with thorn pauldrons, tattered crimson cape, and upward-angled greatsword. */

import * as THREE from 'three';
import { anchor, ANCHOR_HAND, ANCHOR_HEAD, geo, glow, group, idle, mat, metal, mirrored, node, part, type ModelSpec } from '../kit';
import { eyes } from './common';

export function oblivionKnight(color: string): ModelSpec {
  const root = new THREE.Group();
  const voidPlate = mat('#14121d', { roughness: 0.38, metalness: 0.55, flat: true });
  const darkSteel = metal('#475569');
  const silverEdge = metal('#cbd5e1');
  const crimsonCape = mat('#5c1124', { roughness: 0.82, flat: true });
  const oblivion = glow(color, 3.2);

  // Spiked sabatons, heavy greaves, and bladed poleyns.
  mirrored((s) => {
    part(root, geo.box(0.15, 0.08, 0.25), voidPlate, [s * 0.18, 0.045, 0.04]);
    part(root, geo.cone(0.035, 0.1, 4), darkSteel, [s * 0.18, 0.045, 0.19], [Math.PI / 2, 0, 0]);
    part(root, geo.cyl(0.095, 0.085, 0.48, 8), voidPlate, [s * 0.18, 0.31, 0]);
    part(root, geo.octa(0.085), darkSteel, [s * 0.18, 0.54, 0.04]);
    part(root, geo.cone(0.03, 0.12, 4), silverEdge, [s * 0.18, 0.58, 0.1], [0.9, 0, 0]);
    part(root, geo.cyl(0.11, 0.095, 0.28, 8), darkSteel, [s * 0.18, 0.68, 0]);
  });

  // Deathless cuirass, void-heart core, front tabard, and tattered crimson cloak.
  part(
    root,
    geo.lathe(
      [
        [0.19, 0.62],
        [0.28, 0.74],
        [0.22, 0.94],
        [0.3, 1.24],
        [0.2, 1.38],
      ],
      10,
    ),
    voidPlate,
  );
  part(root, geo.box(0.18, 0.54, 0.04), crimsonCape, [0, 0.54, 0.2], [-0.06, 0, 0]);
  part(root, geo.cape(0.62, 1.16, 0.18, 1.42, 0.08), crimsonCape, [0, 1.3, -0.15]);
  part(root, geo.torus(0.24, 0.028, Math.PI * 2, 12), darkSteel, [0, 0.86, 0], [Math.PI / 2, 0, 0]);
  part(root, geo.octa(0.085), oblivion, [0, 1.12, 0.24]);

  // Spiked thorns pauldrons.
  mirrored((s) => {
    part(root, geo.dome(0.19, 10, 6), voidPlate, [s * 0.37, 1.26, 0], [0, 0, s * -0.35]);
    part(root, geo.torus(0.185, 0.02, Math.PI, 10), darkSteel, [s * 0.37, 1.26, 0], [Math.PI / 2, 0, s * -0.35]);
    part(root, geo.cone(0.042, 0.24, 4), darkSteel, [s * 0.4, 1.44, 0], [0, 0, s * -0.28]);
    part(root, geo.cone(0.035, 0.2, 4), silverEdge, [s * 0.46, 1.36, 0.06], [0.25, 0, s * -0.65]);
    part(root, geo.cone(0.035, 0.2, 4), silverEdge, [s * 0.44, 1.38, -0.08], [-0.3, 0, s * -0.55]);
  });

  // Towering horned greathelm rising to height ~1.68.
  part(root, geo.cyl(0.125, 0.135, 0.24, 8), voidPlate, [0, 1.44, 0.03]);
  part(root, geo.cone(0.13, 0.1, 8), darkSteel, [0, 1.59, 0.03]);
  part(root, geo.box(0.035, 0.18, 0.05), silverEdge, [0, 1.44, 0.15]);
  eyes(root, [0, 1.46, 0.155], color, 0.048, 0.019);
  mirrored((s) => {
    part(
      root,
      geo.tube(
        [
          [s * 0.11, 1.47, 0.02],
          [s * 0.23, 1.54, -0.02],
          [s * 0.19, 1.63, 0.06],
        ],
        0.03,
        10,
        6,
      ),
      darkSteel,
    );
    part(root, geo.cone(0.026, 0.08, 5), silverEdge, [s * 0.18, 1.65, 0.08], [0.35, 0, s * 0.2]);
  });

  const embers = idle(node(root, 'embers', [0, 1.46, -0.18]), { bob: 0.025, bobSpeed: 1.9 });
  part(embers, geo.octa(0.045), oblivion, [0, 0.1, 0]);
  mirrored((s) => part(embers, geo.octa(0.032), oblivion, [s * 0.2, -0.02, 0]));

  // Left arm (+x): spiked void-claw gauntlet.
  const left = group(root, [0.38, 1.2, 0.04], [-0.45, 0, 0.18]);
  part(left, geo.cyl(0.065, 0.055, 0.48, 7), voidPlate, [0, -0.22, 0]);
  part(left, geo.octa(0.065), darkSteel, [0, -0.48, 0.03]);
  part(left, geo.octa(0.045), oblivion, [0, -0.52, 0.07]);

  // Right arm ('weapon' at -x): colossal beveled void greatsword angled cleanly upward.
  const weapon = node(root, 'weapon', [-0.4, 1.2, 0.06], [-0.65, 0, -0.14]);
  part(weapon, geo.cyl(0.068, 0.058, 0.48, 7), voidPlate, [0, -0.22, 0]);
  part(weapon, geo.sphere(0.068, 8, 6), darkSteel, [0, -0.48, 0]);
  part(weapon, geo.octa(0.055), oblivion, [0, -0.48, -0.12]);
  part(weapon, geo.cyl(0.028, 0.03, 0.28, 6), darkSteel, [0, -0.48, 0.04], [Math.PI / 2, 0, 0]);
  part(weapon, geo.box(0.38, 0.055, 0.075), darkSteel, [0, -0.48, 0.2]);
  mirrored((s) => part(weapon, geo.cone(0.038, 0.14, 4), silverEdge, [s * 0.23, -0.48, 0.24], [0.4, 0, s * (-Math.PI / 2)]));
  part(weapon, geo.box(0.18, 0.042, 0.24), voidPlate, [0, -0.48, 0.35]);
  part(
    weapon,
    geo.slab(
      [
        [-0.075, 0],
        [0.075, 0],
        [0.088, 0.82],
        [0, 1.1],
        [-0.088, 0.82],
      ],
      0.028,
      0.006,
    ),
    silverEdge,
    [0, -0.48, 0.24],
    [Math.PI / 2, 0, 0],
  );
  part(weapon, geo.box(0.052, 0.042, 0.78), oblivion, [0, -0.48, 0.72]);

  anchor(weapon, ANCHOR_HAND, [0, -0.48, 0.56]);
  anchor(root, ANCHOR_HEAD, [0, 1.68, 0]);
  return { root, height: 1.68, radius: 0.48 };
}
