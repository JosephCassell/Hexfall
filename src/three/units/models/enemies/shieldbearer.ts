import * as THREE from 'three';
import { anchor, ANCHOR_HAND, ANCHOR_HEAD, geo, glow, group, mirrored, node, part, type ModelSpec } from '../kit';
import type { ModelPose } from '../types';
import { cloth, hardware } from '../heroes/surfaces';
import { bone, joint } from './colossusBone';
import { BRASS, TAU, deathMask } from './relics';
import { guardFrame, iron, trim } from './cryptGuard';

const blue = '#244477',
  jade = '#49ffe1';
function tower(arm: THREE.Group) {
  const shield = group(arm, [-0.043, -0.22, 0.314], [0, 0.18, 0]);
  const shape = geo.slab(
    [
      [-0.205, 0.284],
      [0, 0.362],
      [0.205, 0.284],
      [0.21, -0.18],
      [0.157, -0.263],
      [0, -0.361],
      [-0.157, -0.263],
      [-0.21, -0.18],
    ],
    0.045,
    0.01,
  );
  hardware(shield, shape, BRASS);
  hardware(shield, shape, iron, [0, 0, 0.023], undefined, [0.93, 0.94, 0.8]);
  cloth(shield, shape, blue, [0, 0, 0.037], undefined, [0.81, 0.86, 0.51]);
  hardware(
    shield,
    geo.slab(
      [
        [0, 0.308],
        [0.046, 0.184],
        [0.026, -0.21],
        [0, -0.304],
        [-0.026, -0.21],
        [-0.046, 0.184],
      ],
      0.017,
      0.004,
    ),
    trim,
    [0, 0, 0.064],
  );
  mirrored((s) => {
    for (let i = 0; i < 3; i++) {
      const y = 0.126 - 0.071 * i;
      hardware(
        shield,
        geo.slab(
          [
            [0, 0],
            [s * 0.122, 0.073],
            [s * 0.099, 0.014],
            [0, -0.04],
          ],
          0.018,
          0.004,
        ),
        i === 1 ? BRASS : trim,
        [s * 0.04, y - 0.085, 0.065],
      );
    }
    for (let i = 0; i < 5; i++) hardware(shield, geo.sphere(0.013, 8, 5), trim, [s * 0.182, 0.239 - i * 0.103, 0.048]);
  });
  hardware(shield, geo.torus(0.099, 0.017, TAU, 20), BRASS, [0, 0, 0.085]);
  hardware(shield, geo.cyl(0.091, 0.091, 0.037, 20), iron, [0, 0, 0.079], [Math.PI / 2, 0, 0]);
  const badge = group(shield, [0, 0.015, 0.106]);
  badge.scale.setScalar(0.109);
  deathMask(badge, jade);
  part(shield, geo.octa(0.033), glow(jade, 1.85), [0, -0.191, 0.084], undefined, [0.56, 1.32, 0.52]);
  anchor(shield, ANCHOR_HAND, [0, 0, 0.167]);
}
export function shieldbearer(color: string): ModelSpec {
  const root = new THREE.Group();
  const body = node(root, 'sentinel', [0, 0.435, 0]);
  guardFrame(root, body, color, false);
  cloth(body, geo.cape(0.36, 0.54, 0.15, 1.53, 0.036), blue, [0, 0.399, -0.142], [0.163, 0, 0]);
  const head = node(body, 'helm', [0, 0.539, 0.033]);
  const skull = group(head);
  skull.scale.setScalar(0.194);
  deathMask(skull, jade);
  hardware(head, geo.dome(0.169, 20, 10), iron, [0, 0.044, -0.012]);
  hardware(head, geo.torus(0.169, 0.015, TAU, 24), trim, [0, 0.052, -0.012], [Math.PI / 2, 0, 0]);
  hardware(head, geo.octa(0.044), BRASS, [0, 0.052, 0.16], undefined, [0.69, 1.47, 0.36]);
  part(head, geo.octa(0.021), glow(jade, 1.85), [0, 0.057, 0.176]);
  for (let i = 0; i < 11; i++) {
    const a = -0.5 + i * 0.19;
    const plume = group(head, [0, 0.042, 0], [-a, 0, 0]);
    cloth(plume, geo.cyl(0.032, 0.024, 0.104, 6), i % 2 ? '#188a97' : '#1b687e', [0, 0.246, 0]);
    hardware(plume, geo.box(0.057, 0.044, 0.047), BRASS, [0, 0.175, 0]);
  }
  mirrored((s) => {
    hardware(
      head,
      geo.slab(
        [
          [-0.037, 0],
          [0.037, 0],
          [0.031, -0.103],
          [0, -0.146],
          [-0.03, -0.096],
        ],
        0.019,
        0.004,
      ),
      iron,
      [s * 0.132, 0.045, 0.083],
      [0, s * 0.88, 0],
    );
    const shoulder = group(body, [s * 0.191, 0.363, 0], [0, 0, -s * 0.29]);
    joint(shoulder, [0, 0, 0], [0.082, 0.073, 0.072]);
    hardware(shoulder, geo.dome(0.108, 12, 6), iron);
    hardware(shoulder, geo.torus(0.106, 0.011, TAU, 12), trim, undefined, [Math.PI / 2, 0, 0]);
  });
  const arm = node(body, 'weapon', [0.192, 0.354, 0]);
  bone(
    arm,
    [
      [0, 0, 0, 0.038],
      [0.066, -0.21, 0.083, 0.041],
      [-0.04, -0.217, 0.262, 0.029],
    ],
    { tint: color },
  );
  joint(arm, [-0.041, -0.215, 0.262], [0.049, 0.059, 0.048]);
  tower(arm);
  const off = node(body, 'sentryArm', [-0.192, 0.35, 0]);
  bone(
    off,
    [
      [0, 0, 0, 0.038],
      [-0.074, -0.191, 0.044, 0.039],
      [-0.082, -0.24, 0.228, 0.029],
    ],
    { tint: color },
  );
  hardware(off, geo.cyl(0.058, 0.05, 0.103, 8), iron, [-0.079, -0.221, 0.153], [1.83, 0, 0]);
  const sword = group(off, [-0.082, -0.24, 0.23], [0.39, 0, 0.23]);
  hardware(sword, geo.cyl(0.024, 0.024, 0.19, 9), BRASS);
  hardware(
    sword,
    geo.slab(
      [
        [-0.041, 0],
        [0.041, 0],
        [0.025, 0.292],
        [0, 0.371],
        [-0.033, 0.288],
      ],
      0.021,
      0.005,
    ),
    color,
    [0, 0.082, 0],
  );
  hardware(sword, geo.box(0.167, 0.029, 0.052), trim, [0, 0.087, 0]);
  for (let i = -1; i <= 1; i++) joint(sword, [0, 0.027 * i, 0.018], [0.046, 0.016, 0.024]);
  anchor(root, ANCHOR_HEAD, [0, 1.31, 0]);
  return { root, height: 1.31, radius: 0.34, bindPose };
}
function bindPose(root: THREE.Group) {
  const find = (n: string) => root.getObjectByName(n)!;
  const body = find('sentinel'),
    head = find('helm'),
    arm = find('weapon'),
    off = find('sentryArm');
  const pose = ({ time, step = 0, cast, strike }: ModelPose) => {
    const brace = cast * (1 - strike),
      sway = 0.032 * Math.sin(time * 2.2);
    body.rotation.set(
      0.033 + sway + 0.097 * brace + 0.24 * strike,
      -0.07 + 0.2 * brace - 0.28 * strike,
      0.05 * step * Math.sin(time * 10),
    );
    body.position.z = 0.068 * strike - 0.038 * brace;
    head.rotation.y = -body.rotation.y + 0.09 * Math.sin(time);
    arm.rotation.x = 0.047 + 0.14 * brace - 0.47 * strike - sway;
    arm.position.z = 0.041 * strike - 0.041 * brace;
    off.rotation.x = -0.24 * brace + 0.44 * strike + sway;
  };
  pose({ time: 0, dt: 0, cast: 0, strike: 0, windingUp: false, bloodied: false });
  return pose;
}
