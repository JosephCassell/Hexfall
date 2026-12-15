import * as THREE from 'three';
import { anchor, ANCHOR_HAND, ANCHOR_HEAD, geo, glow, group, mirrored, node, part, type ModelSpec } from '../kit';
import type { ModelPose } from '../types';
import { hardware, panel, piping, type Pattern } from '../heroes/surfaces';
import { bone, joint } from './colossusBone';
import { TAU } from './relics';

const shell = '#451954',
  shadow = '#170f31',
  fang = '#ffebc7',
  pulse = '#ff275f';

function fin(body: THREE.Group, s: number, color: string) {
  const wing = node(body, 'fin' + s, [s * 0.133, 0.042, 0.016]);
  // Scalloped trailing edge retreats between each pair of rays.
  const membrane: Pattern = (u, v) => {
    const width = 0.551 * (1 - u ** 3);
    return [
      s * 0.512 * u,
      0.319 * u * u + 0.066 * Math.sin(6 * u) - v * 0.25 * (1 - u) + 0.031 * v * Math.sin(6 * Math.PI * u),
      0.159 - 0.153 * u - 0.341 * u * u - v * width * (0.85 + 0.15 * Math.cos(6 * Math.PI * u)),
    ];
  };
  panel(wing, membrane, 56, 10, '#ac286c', (u, v) => 0.87 + 0.24 * Math.cos(u * 6 * Math.PI) - 0.51 * v);
  piping(wing, (t) => membrane(t, 1), color, 0.009, 52);
  for (const u of [0, 0.333, 0.667]) piping(wing, (t) => membrane(u, t), shell, 0.017);
  bone(
    wing,
    [
      ...Array.from({ length: 6 }, (_, i): [number, number, number, number] => [
        ...membrane(i / 5, 0),
        0.061 - 0.011 * i,
      ]),
    ],
    { tint: shell },
  );
  for (let i = 1; i <= 3; i++) {
    const [x, y, z] = membrane(i * 0.217, 0);
    part(
      wing,
      geo.octa(0.027),
      glow(color, 1.86),
      [x, y + 0.025, z + 0.027],
      [0, s * 0.526, s * 0.26],
      [1.46, 0.58, 0.73],
    );
  }
}

function jaws(body: THREE.Group, color: string) {
  const mouth = node(body, 'weapon', [0, -0.038, 0.232], [-0.225, 0, 0]);
  joint(mouth, [0, 0, 0], [0.163, 0.146, 0.068], shadow);
  hardware(mouth, geo.torus(0.153, 0.026, TAU, 18), shell);
  part(mouth, geo.torus(0.111, 0.009, TAU, 22), glow(pulse, 1.6), [0, 0, 0.046]);
  const throat = node(mouth, 'throat', [0, 0, 0.069]);
  part(throat, geo.torus(0.058, 0.009, TAU, 12), glow(color, 1.86));
  for (let i = 0; i < 14; i++) {
    const tooth = group(mouth, [0, 0, 0.052], [0, 0, (i * TAU) / 14]);
    bone(
      tooth,
      [
        [0, 0.151, -0.03, 0.023],
        [0, 0.126, 0.019, 0.017],
        [0, i % 2 ? 0.084 : 0.068, 0.039, 0.001],
      ],
      { tint: fang },
    );
  }
  mirrored((s) => {
    const hook = node(mouth, 'fang' + s, [s * 0.147, -0.041, 0]);
    bone(
      hook,
      [
        [0, 0, 0, 0.049],
        [s * 0.046, -0.062, 0.108, 0.032],
        [s * 0.014, -0.081, 0.192, 0.02],
        [-s * 0.077, -0.046, 0.237, 0.002],
      ],
      { horn: true, tint: fang },
    );
    hardware(hook, geo.octa(0.059), shell, [s * 0.017, 0, 0.044], undefined, [1, 0.98, 1.41]);
  });
  anchor(mouth, ANCHOR_HAND, [0, 0, 0.211]);
}

export function essenceDevourer(color: string): ModelSpec {
  const root = new THREE.Group(),
    body = node(root, 'devourer', [0, 0.634, 0]);
  joint(body, [0, 0, -0.037], [0.237, 0.197, 0.356], shell);
  const tail = node(body, 'tail', [0, 0, -0.263]);
  bone(
    tail,
    [
      [0, 0, 0, 0.112],
      [0, -0.114, -0.199, 0.064],
      [0, -0.059, -0.411, 0.035],
      [0, 0.133, -0.541, 0.003],
    ],
    { tint: shell },
  );
  for (let i = 0; i < 4; i++)
    hardware(
      tail,
      geo.octa(0.054),
      color,
      [0, -0.056 - 0.041 * Math.sin(i), -0.125 - i * 0.081],
      [-0.79, 0, 0],
      [0.93, 1.71, 0.92],
    );
  mirrored((s) => {
    fin(body, s, color);
    joint(body, [s * 0.117, 0.097, 0.166], [0.129, 0.093, 0.149], shadow, [0, s * 0.39, s * 0.27]);
    part(
      body,
      geo.sphere(0.059, 12, 8),
      glow(color, 1.86),
      [s * 0.136, 0.133, 0.296],
      [0, s * 0.37, s * 0.44],
      [1.19, 0.56, 0.68],
    );
    joint(body, [s * 0.136, 0.133, 0.334], [0.012, 0.029, 0.012], shadow);
    for (let i = 0; i < 3; i++)
      bone(
        body,
        [
          [s * 0.163, 0.092, 0.109 - 0.096 * i, 0.048],
          [s * 0.188, 0.179, 0.021 - 0.096 * i, 0.031],
          [s * 0.201, 0.205, -0.091 - 0.096 * i, 0.001],
        ],
        { tint: i === 1 ? color : shell },
      );
  });
  jaws(body, color);
  const core = node(body, 'bloodshield', [0, 0.187, 0.011]);
  hardware(core, geo.torus(0.089, 0.018, TAU, 10), shadow, undefined, [1.14, 0, 0]);
  part(core, geo.octa(0.081), glow(pulse, 1.6), undefined, undefined, [1, 1.57, 1]);
  const ward = node(core, 'ward');
  for (const r of [0.148, 0.194]) part(ward, geo.torus(r, 0.008, TAU, 18), glow(color, 1.86), undefined, [1.21, 0, 0]);
  anchor(root, ANCHOR_HEAD, [0, 1.08, 0]);
  return { root, height: 1.08, radius: 0.38, bindPose };
}
function bindPose(root: THREE.Group) {
  const find = (s: string) => root.getObjectByName(s)!;
  const body = find('devourer'),
    tail = find('tail'),
    mouth = find('weapon'),
    core = find('bloodshield'),
    ward = find('ward'),
    throat = find('throat');
  const sides = [-1, 1].map((s) => ({ s, wing: find('fin' + s), fang: find('fang' + s) }));
  const pose = ({ time, cast, strike, step = 0, shielded }: ModelPose) => {
    const beat = Math.sin(time * 4.63),
      wind = cast * (1 - strike);
    body.rotation.set(0.052 * beat - 0.229 * wind + 0.148 * strike, 0.096 * Math.sin(time * 2.15), 0.112 * step);
    body.position.z = -0.088 * wind + 0.193 * strike;
    tail.rotation.set(0.236 * beat + 0.419 * strike, 0.433 * Math.sin(time * 3.1), 0);
    mouth.scale.setScalar(1 + 0.284 * wind + 0.124 * strike);
    mouth.position.z = 0.232 + 0.079 * strike;
    throat.scale.setScalar(0.91 + 0.14 * beat + 0.49 * wind);
    core.scale.setScalar(1 + 0.109 * Math.sin(time * 5) + 0.219 * strike);
    ward.visible = !!shielded;
    for (const { s, wing, fang } of sides) {
      wing.rotation.z = s * (0.215 + beat * (0.296 + 0.143 * step) + 0.33 * wind - 0.46 * strike);
      fang.rotation.y = s * (0.079 + 0.52 * wind - 0.27 * strike);
    }
  };
  pose({ time: 0, dt: 0, cast: 0, strike: 0, windingUp: false, bloodied: false });
  return pose;
}
