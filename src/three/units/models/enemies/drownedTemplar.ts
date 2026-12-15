import * as THREE from 'three';
import { anchor, ANCHOR_HAND, ANCHOR_HEAD, geo, glow, group, mirrored, node, part, type ModelSpec } from '../kit';
import type { ModelPose } from '../types';
import { cloth, hardware, panel, piping, type Pattern } from '../heroes/surfaces';
import { bone, joint, BONE } from './colossusBone';
import { BRASS, TAU } from './relics';

const abyss = '#142537',
  sea = '#217b78',
  frost = '#5cffff',
  edge = '#dfba7e';

function shells(p: THREE.Group) {
  for (const [x, y, z, r] of [
    [0, 0, 0, 0.044],
    [0.047, -0.012, 0.04, 0.03],
    [-0.033, -0.017, 0.048, 0.023],
  ]) {
    const shell = group(p, [x, y, z], [0.5, 0, -x * 9]);
    joint(shell, [0, 0, 0], [r, r, r], BONE);
    hardware(shell, geo.cyl(r * 0.61, r * 0.72, r * 0.37, 7), abyss, [0, r * 0.78, 0]);
  }
}

function helm(body: THREE.Group, color: string) {
  const head = node(body, 'helm', [0, 0.533, 0.044]);
  hardware(
    head,
    geo.lathe(
      [
        [0.001, -0.14],
        [0.129, -0.105],
        [0.162, 0.041],
        [0.151, 0.142],
        [0.093, 0.18],
        [0.001, 0.19],
      ],
      12,
    ),
    color,
  );
  hardware(head, geo.cyl(0.167, 0.158, 0.064, 12), abyss, [0, 0.015, 0]);
  hardware(head, geo.cyl(0.17, 0.168, 0.021, 12), edge, [0, 0.058, 0]);
  hardware(head, geo.box(0.055, 0.14, 0.047), abyss, [0, -0.038, 0.142]);
  part(head, geo.box(0.021, 0.137, 0.021), glow(frost, 1.65), [0, -0.03, 0.165]);
  mirrored((s) => {
    piping(head, (t) => [s * 0.032, 0.055 + 0.127 * t, 0.167 - 0.076 * t * t], edge, 0.009);
    part(head, geo.box(0.137, 0.022, 0.024), glow(frost, 1.65), [s * 0.061, 0.013, 0.147], [0, s * 0.4, s * 0.14]);
    for (let i = 0; i < 3; i++)
      hardware(
        head,
        geo.box(0.012, 0.048, 0.014),
        abyss,
        [s * (0.053 + 0.024 * i), -0.056, 0.134 - 0.014 * i],
        [0.24, s * 0.57, s * 0.19],
      );
    bone(
      head,
      [
        [s * 0.131, 0.091, 0, 0.057],
        [s * 0.219, 0.137, -0.022, 0.044],
        [s * 0.25, 0.226, -0.058, 0.027],
        [s * 0.23, 0.307, -0.086, 0.002],
      ],
      { tint: '#98d7cf', horn: true },
    );
    hardware(head, geo.sphere(0.063, 9, 6), BRASS, [s * 0.158, 0.103, 0]);
  });
  hardware(head, geo.octa(0.047), edge, [0, 0.108, 0.156], undefined, [1, 1.85, 0.51]);
  part(head, geo.octa(0.028), glow(frost, 1.65), [0, 0.108, 0.174], undefined, [1, 1.72, 0.46]);
}

function tideblade(arm: THREE.Group) {
  const blade = node(arm, 'tideblade', [0, -0.342, 0.238]);
  anchor(blade, ANCHOR_HAND, [0, 0, 0]);
  cloth(blade, geo.cyl(0.025, 0.026, 0.31, 10), abyss);
  hardware(blade, geo.octa(0.052), edge, [0, -0.167, 0]);
  hardware(
    blade,
    geo.lathe(
      [
        [0.001, 0.098],
        [0.086, 0.212],
        [0.064, 0.743],
        [0.001, 0.928],
      ],
      4,
    ),
    '#b8e7eb',
    undefined,
    undefined,
    [1, 1, 0.42],
  );
  hardware(blade, geo.octa(0.073), colorSteel, [0, 0.464, 0.015], undefined, [0.78, 4.12, 0.38]);
  part(blade, geo.octa(0.027), glow(frost, 1.65), [0, 0.474, 0.039], undefined, [0.78, 12, 0.28]);
  mirrored((s) => {
    piping(blade, (t) => [s * (0.086 - 0.022 * t), 0.212 + 0.531 * t, 0], edge, 0.008);
    hardware(blade, geo.octa(0.055), edge, [s * 0.094, 0.151, 0], [0, 0, s * 0.99], [0.77, 2.25, 0.69]);
  });
  hardware(blade, geo.octa(0.081), BRASS, [0, 0.151, 0.029]);
  part(blade, geo.octa(0.046), glow(frost, 1.65), [0, 0.151, 0.085]);
  const surge = node(blade, 'rime');
  mirrored((s) =>
    part(surge, geo.octa(0.045), glow(frost, 1.65), [s * 0.093, 0.526, 0], [0, 0, s * 0.064], [0.69, 9.6, 0.5]),
  );
}
const colorSteel = '#185677';

export function drownedTemplar(color: string): ModelSpec {
  const root = new THREE.Group(),
    body = node(root, 'cuirass', [0, 0.62, 0]);
  hardware(
    body,
    geo.lathe(
      [
        [0.01, -0.05],
        [0.191, -0.05],
        [0.25, 0.248],
        [0.224, 0.367],
        [0.134, 0.422],
        [0.001, 0.422],
      ],
      12,
    ),
    color,
    undefined,
    undefined,
    [1.18, 1, 0.88],
  );
  hardware(body, geo.torus(0.182, 0.038, TAU, 16), edge, [0, 0.385, 0], [1.57, 0, 0]);
  helm(body, color);
  const cape = node(body, 'kelp', [0, 0.357, -0.131]);
  const torn: Pattern = (u, v) => [
    (u - 0.5) * (0.53 + 0.289 * v),
    -v * (0.809 + 0.088 * Math.cos(37 * u) + 0.049 * Math.sin(63 * u)),
    -0.213 * v + 0.057 * Math.cos(21 * u) + 0.32 * (u - 0.5) ** 2,
  ];
  panel(cape, torn, 64, 14, sea, (u, v) => 0.87 + 0.22 * Math.cos(21 * u) - 0.51 * v);
  piping(cape, (u) => torn(u, 0.91), BRASS, 0.008, 70);
  for (let i = 0; i < 3; i++)
    hardware(
      body,
      geo.cyl(0.217 + i * 0.012, 0.225 + i * 0.012, 0.076, 12),
      i === 1 ? color : colorSteel,
      [0, 0.008 + i * 0.064, 0],
      undefined,
      [1.11, 1, 0.91],
    );
  hardware(body, geo.octa(0.068), edge, [0, 0.243, 0.225], undefined, [1, 2.56, 0.54]);
  part(body, geo.octa(0.038), glow(frost, 1.65), [0, 0.244, 0.26], undefined, [0.65, 3.8, 0.43]);
  hardware(root, geo.cyl(0.24, 0.257, 0.093, 14), abyss, [0, 0.583, 0]);
  hardware(root, geo.torus(0.051, 0.015, TAU, 10), edge, [0, 0.586, 0.26]);
  const tab: Pattern = (u, v) => [
    (u - 0.5) * (0.183 + 0.069 * v),
    0.559 - v * (0.431 - 0.17 * Math.abs(u - 0.5)),
    0.256 + 0.024 * Math.sin(9 * u) + 0.047 * v,
  ];
  panel(root, tab, 18, 10, sea, (u) => 0.81 + 0.18 * Math.sin(9 * u));
  piping(root, (u) => tab(u, 0.93), edge, 0.009);
  mirrored((s) => {
    piping(body, (t) => [s * t * 0.206, 0.25 + 0.085 * t * t, 0.246 - 0.089 * t * t], edge, 0.019);
    part(
      body,
      geo.octa(0.026),
      glow(frost, 1.65),
      [s * 0.061, 0.259, 0.261],
      [0, s * 0.17, s * 0.12],
      [3.5, 0.69, 0.45],
    );
    piping(root, (t) => tab(s < 0 ? 0 : 1, t), BRASS, 0.009);
    const leg = node(root, 'sabatons' + s, [s * 0.164, 0.524, 0]);
    cloth(leg, geo.cyl(0.104, 0.089, 0.43, 10), abyss, [0, -0.189, 0]);
    hardware(leg, geo.cyl(0.108, 0.081, 0.258, 10), color, [0, -0.303, 0]);
    hardware(leg, geo.octa(0.113), colorSteel, [0, -0.204, 0.092], undefined, [1, 1.32, 0.66]);
    hardware(leg, geo.octa(0.042), edge, [0, -0.204, 0.159]);
    hardware(leg, geo.box(0.157, 0.067, 0.252), abyss, [0, -0.4905, 0.052]);
    for (let i = 0; i < 3; i++)
      hardware(
        leg,
        geo.sphere(0.109, 10, 6),
        i === 1 ? edge : color,
        [0, -0.432 - 0.013 * i, 0.022 + 0.056 * i],
        undefined,
        [1, 0.59, 0.8],
      );
    const shoulder = group(body, [s * 0.313, 0.318, 0], [0, 0, -s * 0.32]);
    for (let i = 0; i < 3; i++) {
      hardware(shoulder, geo.dome(0.18 - i * 0.012, 12, 6), i % 2 ? colorSteel : color, [0, -0.124 + i * 0.066, 0]);
      hardware(shoulder, geo.torus(0.179 - i * 0.012, 0.014, TAU, 16), edge, [0, -0.124 + i * 0.066, 0], [1.57, 0, 0]);
    }
    shells(group(shoulder, [0, 0.132, 0.034]));
    for (let i = 0; i < 3; i++)
      hardware(
        shoulder,
        geo.octa(0.052),
        '#7bdbdd',
        [s * (0.072 + i * 0.034), 0.142 - 0.029 * i, -0.056],
        [-0.37, 0, -s * (0.37 + i * 0.22)],
        [0.88, 2.37, 0.83],
      );
    const arm = node(body, s < 0 ? 'weapon' : 'gauntlet', [s * 0.302, 0.246, 0]);
    bone(
      arm,
      [
        [0, 0, 0, 0.089],
        [s * 0.031, -0.222, 0, 0.076],
        [0, -0.342, 0.238, 0.061],
      ],
      { tint: abyss },
    );
    const cuff = group(arm, [s * 0.017, -0.283, 0.116], [-1.105, 0, 0]);
    hardware(cuff, geo.cyl(0.112, 0.078, 0.192, 10), color);
    hardware(cuff, geo.cyl(0.114, 0.114, 0.031, 10), edge, [0, 0.079, 0]);
    hardware(arm, geo.sphere(0.089, 10, 7), abyss, [0, -0.342, 0.238]);
    for (let i = -1; i <= 1; i++)
      hardware(arm, geo.box(0.119, 0.033, 0.051), colorSteel, [0, -0.342 + i * 0.039, 0.299]);
    if (s < 0) tideblade(arm);
  });
  anchor(root, ANCHOR_HEAD, [0, 1.46, 0]);
  return { root, height: 1.46, radius: 0.4, bindPose };
}

function bindPose(root: THREE.Group) {
  const find = (name: string) => root.getObjectByName(name)!;
  const chest = find('cuirass'),
    head = find('helm'),
    arm = find('weapon'),
    guard = find('gauntlet'),
    blade = find('tideblade'),
    surge = find('rime'),
    cape = find('kelp'),
    left = find('sabatons1'),
    right = find('sabatons-1');
  const pose = ({ time, step = 0, cast, strike }: ModelPose) => {
    const sway = Math.sin(time * 1.83),
      walk = step * Math.sin(time * 9),
      wind = cast * (1 - strike);
    chest.rotation.set(0.041 + 0.019 * sway + 0.12 * strike, -0.43 * wind + 0.61 * strike, 0.043 * walk);
    head.rotation.set(-0.105, -chest.rotation.y * 0.81, 0.032 * sway);
    arm.rotation.set(-0.26 - 0.91 * wind - 0.62 * strike, -0.17 - 0.27 * wind, -0.21);
    guard.rotation.set(-0.12 + 0.23 * walk - 0.31 * wind, -0.47, 0.16);
    blade.rotation.set(0.61 + 1.14 * wind + 1.84 * strike, 0, 0.095 - 0.66 * strike);
    surge.visible = cast + strike > 0;
    surge.scale.x = 0.73 + 0.58 * Math.max(cast, strike);
    cape.rotation.x = 0.12 + 0.057 * sway + 0.31 * step + 0.24 * strike;
    left.position.y = 0.524 + 0.09 * Math.max(walk, 0);
    right.position.y = 0.524 + 0.09 * Math.max(-walk, 0);
  };
  pose({ time: 0, dt: 0, cast: 0, strike: 0, windingUp: false, bloodied: false });
  return pose;
}
