import * as THREE from 'three';
import { anchor, ANCHOR_HAND, ANCHOR_HEAD, geo, glow, group, mirrored, node, part, type ModelSpec } from '../kit';
import type { ModelPose } from '../types';
import { cloth, hardware, panel } from '../heroes/surfaces';
import { bone, joint } from './colossusBone';
import { BRASS, TAU, deathMask } from './relics';
import { guardFrame, iron, trim } from './cryptGuard';

const oxblood = '#8d2635',
  bronze = '#ab6239',
  amber = '#ff9f27';

function legionary(body: THREE.Group) {
  const head = node(body, 'galea', [0, 0.549, 0.026]);
  const skull = group(head);
  skull.scale.setScalar(0.198);
  deathMask(skull, amber);
  hardware(head, geo.dome(0.156, 18, 9), bronze, [0, 0.059, -0.019]);
  hardware(head, geo.cyl(0.147, 0.227, 0.054, 18), iron, [0, 0.086, -0.019]);
  hardware(head, geo.torus(0.224, 0.012, TAU, 18), trim, [0, 0.059, -0.019], [Math.PI / 2, 0, 0]);
  hardware(head, geo.torus(0.151, 0.013, TAU, 18), BRASS, [0, 0.114, -0.019], [Math.PI / 2, 0, 0]);
  hardware(
    head,
    geo.tube(
      [
        [0, 0.062, 0.196],
        [0, 0.128, 0.125],
        [0, 0.22, -0.019],
        [0, 0.133, -0.16],
        [0, 0.061, -0.229],
      ],
      0.018,
      22,
      7,
    ),
    trim,
  );
  hardware(head, geo.octa(0.048), BRASS, [0, 0.072, 0.208], undefined, [0.79, 1.5, 0.47]);
  part(head, geo.octa(0.024), glow(amber, 1.69), [0, 0.071, 0.231]);
  mirrored((s) => {
    hardware(
      head,
      geo.slab(
        [
          [-0.039, 0.019],
          [0.039, 0.019],
          [0.047, -0.132],
          [0, -0.196],
          [-0.047, -0.121],
        ],
        0.017,
        0.004,
      ),
      bronze,
      [s * 0.138, 0.041, 0.062],
      [0, s * 0.91, 0],
    );
    const pad = group(body, [s * 0.198, 0.37, 0], [0, 0, -s * 0.39]);
    joint(pad, [0, 0, 0], [0.076, 0.081, 0.073]);
    for (let j = 0; j < 2; j++) {
      hardware(pad, geo.dome(0.109 - 0.014 * j, 12, 7), j ? bronze : iron, [0, j * 0.049, 0]);
      hardware(pad, geo.torus(0.107 - 0.014 * j, 0.009, TAU, 12), trim, [0, j * 0.049, 0], [Math.PI / 2, 0, 0]);
    }
  });
  for (let i = 0; i < 2; i++)
    cloth(body, geo.torus(0.156, 0.038, TAU, 20), i ? oxblood : '#b93838', [0, 0.391 - i * 0.048, 0], [1.5, 0, i ? 0.16 : -0.11]);
  const sash = node(body, 'standard', [0, 0.393, -0.14]);
  panel(
    sash,
    (u, v) => [
      (u - 0.5) * (0.303 + 0.13 * v),
      -v * (0.53 + 0.061 * Math.cos(u * 28)),
      -0.047 - 0.181 * v + 0.037 * Math.sin(u * 17),
    ],
    28,
    10,
    oxblood,
    (u) => 0.85 + 0.17 * Math.sin(u * 17),
  );
}
function buckler(body: THREE.Group, color: string) {
  const arm = node(body, 'guardArm', [0.192, 0.338, 0]);
  bone(
    arm,
    [
      [0, 0, 0, 0.039],
      [0.101, -0.196, 0.075, 0.036],
      [0.056, -0.156, 0.268, 0.032],
    ],
    { tint: color },
  );
  joint(arm, [0.056, -0.156, 0.268], [0.051, 0.062, 0.044]);
  const disk = group(arm, [0.056, -0.156, 0.319], [-0.084, 0.32, 0.09]);
  hardware(disk, geo.cyl(0.183, 0.186, 0.04, 24), iron, undefined, [Math.PI / 2, 0, 0]);
  for (const r of [0.092, 0.178]) hardware(disk, geo.torus(r, 0.013, TAU, 24), BRASS, [0, 0, 0.022]);
  for (let i = 0; i < 12; i++) {
    const ray = group(disk, undefined, [0, 0, (i * TAU) / 12]);
    hardware(ray, geo.octa(0.036), i % 2 ? bronze : trim, [0.127, 0, 0.024], undefined, [1.03, 0.47, 0.39]);
  }
  hardware(disk, geo.dome(0.082, 14, 7), bronze, [0, 0, 0.021], [Math.PI / 2, 0, 0]);
  part(disk, geo.octa(0.032), glow(amber, 1.69), [0, 0, 0.103], undefined, [0.76, 1.29, 0.56]);
}

function sarissa(body: THREE.Group, color: string) {
  const arm = node(body, 'weapon', [-0.192, 0.338, 0]);
  bone(
    arm,
    [
      [0, 0, 0, 0.042],
      [-0.122, -0.187, 0.038, 0.037],
      [-0.096, -0.204, 0.269, 0.032],
    ],
    { tint: color },
  );
  hardware(arm, geo.cyl(0.053, 0.047, 0.116, 10), bronze, [-0.109, -0.198, 0.169], [1.64, 0, 0]);
  const shaft = node(arm, 'sarissa', [-0.096, -0.204, 0.269]);
  bone(
    shaft,
    [
      [0, -0.394, 0, 0.024],
      [0, 0.336, 0, 0.026],
      [0, 0.949, 0, 0.019],
    ],
    { tint: color },
  );
  hardware(shaft, geo.octa(0.065), bronze, [0, -0.384, 0], undefined, [0.59, 1.38, 0.59]);
  for (const y of [-0.32, -0.106, 0.103, 0.56, 0.857, 0.922]) hardware(shaft, geo.cyl(0.035, 0.035, 0.033, 9), BRASS, [0, y, 0]);
  cloth(shaft, geo.cyl(0.031, 0.031, 0.185, 10), '#482634');
  for (let i = -1; i <= 1; i++) joint(shaft, [0, i * 0.032, 0.014], [0.052, 0.018, 0.041]);
  hardware(
    shaft,
    geo.slab(
      [
        [0, 0.913],
        [-0.079, 1.042],
        [0, 1.296],
        [0.079, 1.042],
      ],
      0.022,
      0.006,
    ),
    trim,
  );
  hardware(shaft, geo.octa(0.16), iron, [0, 1.09, 0.019], undefined, [0.286, 1, 0.149]);
  part(shaft, geo.octa(0.065), glow(amber, 1.69), [0, 1.059, 0.044], undefined, [0.258, 1, 0.219]);
  mirrored((s) =>
    bone(shaft, [
      [0, 0.917, 0, 0.029],
      [s * 0.079, 0.968, 0, 0.021],
      [s * 0.113, 1.068, 0, 0.003],
    ]),
  );
  const flag = node(shaft, 'pennant', [0, 0.862, 0]);
  panel(
    flag,
    (u, v) => [-0.014 - u * 0.248, -v * 0.139 - 0.058 * u + 0.073 * u * Math.abs(Math.sin(v * Math.PI)), 0.041 * Math.sin(8 * u)],
    16,
    6,
    oxblood,
    (u) => 0.91 + 0.2 * Math.sin(8 * u),
  );
  hardware(flag, geo.octa(0.05), trim, [-0.091, -0.071, 0.041], undefined, [0.75, 1, 0.24]);
  anchor(shaft, ANCHOR_HAND, [0, 0, 0]);
}

export function bonePikeman(color: string): ModelSpec {
  const root = new THREE.Group(),
    body = node(root, 'legion', [0, 0.47, 0]);
  guardFrame(root, body, color, false);
  for (let i = -2; i <= 2; i++) {
    const tab = group(root, [0, 0.466, 0], [0, i * 0.47, 0]);
    cloth(
      tab,
      geo.slab(
        [
          [-0.036, 0],
          [0.036, 0],
          [0.035, -0.139],
          [0, -0.181],
          [-0.035, -0.139],
        ],
        0.014,
        0.004,
      ),
      oxblood,
      [0, 0, 0.151],
      [-0.19, 0, 0],
    );
    hardware(tab, geo.octa(0.021), BRASS, [0, -0.119, 0.188]);
  }
  legionary(body);
  buckler(body, color);
  sarissa(body, color);
  anchor(root, ANCHOR_HEAD, [0, 1.3, 0]);
  return { root, height: 1.3, radius: 0.35, bindPose };
}
function bindPose(root: THREE.Group) {
  const find = (n: string) => root.getObjectByName(n)!;
  const body = find('legion'),
    head = find('galea'),
    arm = find('weapon'),
    pike = find('sarissa'),
    flag = find('pennant'),
    guard = find('guardArm'),
    sash = find('standard');
  const pose = ({ time, cast, strike, step = 0 }: ModelPose) => {
    const brace = cast * (1 - strike),
      sway = 0.026 * Math.sin(time * 2.17);
    body.rotation.set(
      0.043 + sway - 0.104 * brace + 0.26 * strike,
      -0.158 * brace + 0.136 * strike,
      0.052 * step * Math.sin(time * 9),
    );
    head.rotation.x = -body.rotation.x - 0.076;
    head.rotation.y = -body.rotation.y + 0.112 * Math.sin(time);
    arm.rotation.x = -0.131 + 0.381 * brace - 0.57 * strike;
    arm.position.z = -0.039 * brace + 0.062 * strike;
    // Keep the tip level at full extension as the shoulder and torso lean.
    pike.rotation.x = 0.682 + 0.59 * brace + 0.834 * strike - arm.rotation.x - body.rotation.x;
    pike.rotation.z = 0.066 * (1 - strike);
    guard.rotation.x = -0.36 * brace + 0.42 * strike;
    flag.rotation.y = 0.23 * Math.sin(time * 4) - 0.91 * strike;
    sash.rotation.x = 0.083 + 0.061 * Math.sin(time * 3) + 0.29 * step;
  };
  pose({ time: 0, dt: 0, cast: 0, strike: 0, windingUp: false, bloodied: false });
  return pose;
}
