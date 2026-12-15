import * as THREE from 'three';
import { anchor, ANCHOR_HAND, ANCHOR_HEAD, geo, glow, group, mirrored, node, part, type ModelSpec } from '../kit';
import type { ModelPose } from '../types';
import { cloth, hardware, panel, piping, type Pattern } from '../heroes/surfaces';
import { bone, joint } from './colossusBone';
import { BRASS, TAU } from './relics';

const ink = '#1c172a',
  hair = '#191126',
  pearl = '#f0dfea',
  wine = '#811839',
  ruby = '#fa163d';

function visage(body: THREE.Group) {
  const head = node(body, 'count', [0, 0.607, 0.051]);
  joint(head, [0, 0.019, 0], [0.144, 0.164, 0.134], pearl);
  joint(head, [0, -0.057, 0.038], [0.116, 0.106, 0.103], pearl);
  joint(head, [0, -0.086, 0.12], [0.074, 0.03, 0.026], '#480d2d');
  joint(head, [0, -0.034, 0.131], [0.019, 0.032, 0.019], '#debccc');
  cloth(head, geo.sphere(0.158, 20, 16), hair, [0, 0.066, -0.049], undefined, [1.03, 1.04, 1]);
  bone(
    head,
    [
      [0, 0.062, 0.142, 0.004],
      [0, 0.137, 0.098, 0.046],
      [0, 0.181, 0.019, 0.049],
      [0, 0.19, -0.131, 0.015],
    ],
    { tint: hair },
  );
  mirrored((s) => {
    bone(
      head,
      [
        [0, 0.061, 0.138, 0.007],
        [s * 0.059, 0.122, 0.096, 0.048],
        [s * 0.122, 0.124, 0.034, 0.051],
        [s * 0.084, 0.139, -0.106, 0.044],
        [s * 0.042, 0.084, -0.237, 0.003],
      ],
      { tint: hair },
    );
    bone(
      head,
      [
        [s * 0.123, 0.094, 0.034, 0.045],
        [s * 0.141, 0.009, 0.016, 0.032],
        [s * 0.125, -0.074, 0.05, 0.004],
      ],
      { tint: hair },
    );
    bone(
      head,
      [
        [s * 0.113, -0.03, 0, 0.037],
        [s * 0.174, 0.003, -0.019, 0.032],
        [s * 0.218, 0.088, -0.039, 0.002],
      ],
      { tint: pearl },
    );
    hardware(head, geo.torus(0.024, 0.006, TAU, 10), BRASS, [s * 0.16, -0.042, 0.008]);
    joint(head, [s * 0.061, 0.002, 0.12], [0.052, 0.032, 0.018], '#2a0f23', [0, s * 0.4, s * 0.32]);
    part(head, geo.sphere(0.022, 12, 7), glow(ruby, 1.77), [s * 0.061, 0.001, 0.134], [0, s * 0.4, s * 0.32], [1.23, 0.72, 0.56]);
    bone(
      head,
      [
        [s * 0.015, 0.019, 0.139, 0.009],
        [s * 0.067, 0.044, 0.121, 0.014],
        [s * 0.122, 0.059, 0.072, 0.002],
      ],
      { tint: hair },
    );
    bone(
      head,
      [
        [s * 0.041, -0.074, 0.143, 0.013],
        [s * 0.037, -0.107, 0.149, 0.009],
        [s * 0.035, -0.132, 0.151, 0.001],
      ],
      { tint: '#fffaf1' },
    );
  });
  const jaw = node(head, 'fangs', [0, -0.109, 0.058]);
  joint(jaw, [0, -0.014, 0.031], [0.079, 0.04, 0.05], pearl);
  anchor(head, ANCHOR_HAND, [0, -0.092, 0.159]);
}

function mantle(body: THREE.Group) {
  const cape = node(body, 'mantle', [0, 0.429, -0.114]);
  // The trailing edge forms a scalloped bat silhouette.
  const cut: Pattern = (u, v) => {
    const a = 2 * u - 1;
    return [
      a * (0.221 + v * 0.318),
      -0.012 - v * (0.977 - 0.229 * a * a - 0.138 * Math.abs(Math.sin(5 * Math.PI * u))),
      -0.056 - v * 0.257 + 0.046 * Math.cos(10 * Math.PI * u) * v + 0.148 * a * a,
    ];
  };
  panel(cape, cut, 60, 14, wine, (u) => 0.84 + 0.23 * Math.cos(u * TAU * 5));
  for (let i = 0; i <= 5; i++) piping(cape, (v) => cut(i / 5, v), i % 5 ? ink : BRASS, i % 5 ? 0.009 : 0.012);
  piping(cape, (u) => cut(u, 1), ink, 0.013, 60);
  mirrored((s) => {
    const collar: Pattern = (u, v) => [
      s * (0.056 + 0.207 * u + 0.085 * v * u),
      0.393 + 0.054 * u + v * (0.177 + 0.158 * u),
      -0.183 + 0.149 * u - 0.117 * v + 0.059 * Math.sin(u * Math.PI),
    ];
    panel(body, collar, 12, 9, '#ae1d43', (u) => 0.74 + 0.35 * u);
    piping(body, (t) => collar(t, 1), BRASS, 0.011);
    piping(body, (t) => collar(1, t), ink, 0.021);
  });
}
export function vampire(color: string): ModelSpec {
  const root = new THREE.Group();
  mirrored((s) => {
    bone(
      root,
      [
        [s * 0.089, 0.59, 0, 0.084],
        [s * 0.083, 0.342, 0.028, 0.063],
        [s * 0.119, 0.108, -0.05, 0.044],
      ],
      { tint: ink },
    );
    cloth(root, geo.cyl(0.076, 0.054, 0.219, 12), hair, [s * 0.103, 0.188, -0.02], [0.292, 0, s * 0.14]);
    hardware(root, geo.cyl(0.078, 0.077, 0.029, 12), BRASS, [s * 0.09, 0.283, 0.01], [0.292, 0, s * 0.14]);
    joint(root, [s * 0.12, 0.074, -0.01], [0.061, 0.068, 0.137], ink, [0.38, s * 0.152, 0]);
  });
  const body = node(root, 'noble', [0, 0.555, 0]);
  cloth(
    body,
    geo.lathe(
      [
        [0.187, -0.059],
        [0.147, 0.132],
        [0.205, 0.385],
        [0.161, 0.462],
        [0, 0.467],
      ],
      18,
    ),
    ink,
  );
  cloth(
    body,
    geo.slab(
      [
        [-0.127, 0.384],
        [0.127, 0.384],
        [0.05, 0.04],
        [0, -0.06],
        [-0.05, 0.04],
      ],
      0.013,
      0.004,
    ),
    wine,
    [0, 0, 0.177],
    [0.13, 0, 0],
  );
  cloth(body, geo.cyl(0.19, 0.201, 0.071, 16), color, [0, 0.013, 0]);
  hardware(body, geo.octa(0.042), BRASS, [0, 0.015, 0.211], undefined, [1.12, 0.82, 0.42]);
  mirrored((s) => {
    hardware(
      body,
      geo.tube(
        [
          [s * 0.15, 0.428, 0.179],
          [s * 0.108, 0.29, 0.237],
          [s * 0.058, 0.052, 0.198],
        ],
        0.009,
        17,
        6,
      ),
      BRASS,
    );
    for (let j = 0; j < 3; j++) hardware(body, geo.sphere(0.012, 8, 6), BRASS, [s * 0.027, 0.081 + j * 0.055, 0.206 + j * 0.007]);
    const arm = node(body, s === -1 ? 'weapon' : 'embrace', [s * 0.191, 0.388, 0]);
    bone(
      arm,
      [
        [0, 0, 0, 0.086],
        [s * 0.119, -0.194, 0.019, 0.065],
        [s * 0.118, -0.333, 0.184, 0.048],
      ],
      { tint: ink },
    );
    cloth(arm, geo.cyl(0.059, 0.081, 0.076, 10), pearl, [s * 0.118, -0.32, 0.171], [-0.88, 0, 0]);
    hardware(arm, geo.cyl(0.064, 0.064, 0.027, 10), BRASS, [s * 0.118, -0.283, 0.131], [-0.88, 0, 0]);
    joint(arm, [s * 0.112, -0.372, 0.226], [0.061, 0.062, 0.046], pearl);
    for (let i = -1; i <= 1; i++)
      bone(
        arm,
        [
          [s * 0.112 + i * 0.032, -0.382, 0.239, 0.017],
          [s * 0.106 + i * 0.041, -0.43, 0.277, 0.013],
          [s * 0.068 + i * 0.038, -0.459, 0.314, 0.002],
        ],
        { tint: pearl },
      );
  });
  for (let j = 0; j < 3; j++)
    cloth(body, geo.octa(0.093 - j * 0.012), pearl, [0, 0.419 - j * 0.059, 0.243], undefined, [1.08, 1, 0.34]);
  hardware(body, geo.torus(0.041, 0.01, TAU, 8), BRASS, [0, 0.379, 0.28]);
  part(body, geo.octa(0.039), glow(ruby, 1.66), [0, 0.379, 0.282], undefined, [0.91, 1.19, 0.59]);
  mantle(body);
  visage(body);
  const shield = node(body, 'bloodshield', [0, 0.155, 0]);
  for (let i = 0; i < 5; i++) {
    const gem = group(shield, undefined, [0, (i * TAU) / 5, 0]);
    part(gem, geo.octa(0.041), glow(ruby, 1.66), [0.376, 0.053 * Math.sin(i * 4), 0], undefined, [0.66, 1.89, 0.74]);
  }
  anchor(root, ANCHOR_HEAD, [0, 1.39, 0]);
  return { root, height: 1.39, radius: 0.353, bindPose };
}
function bindPose(root: THREE.Group) {
  const find = (n: string) => root.getObjectByName(n)!;
  const body = find('noble'),
    head = find('count'),
    jaw = find('fangs'),
    cape = find('mantle'),
    left = find('weapon'),
    right = find('embrace'),
    shield = find('bloodshield');
  const pose = ({ time, step = 0, cast, strike, shielded }: ModelPose) => {
    const breath = Math.sin(time * 2),
      wind = cast * (1 - strike);
    body.rotation.x = 0.027 * breath - 0.201 * wind + 0.549 * strike;
    head.rotation.x = -body.rotation.x * 0.61 - 0.09 - 0.26 * wind + 0.161 * strike;
    head.position.z = 0.051 + 0.149 * strike;
    head.rotation.y = 0.18 * Math.sin(time * 1.5) * (1 - cast);
    jaw.rotation.x = 0.92 * wind + 0.12 * strike;
    cape.rotation.x = 0.127 + 0.067 * breath + 0.26 * step - 0.27 * strike;
    cape.scale.x = 1 + 0.057 * breath + 0.26 * wind;
    left.rotation.set(-0.412 - 0.27 * wind - 0.68 * strike, -0.42 * strike, -0.23 - 0.46 * wind + 0.41 * strike);
    right.rotation.set(-0.182 - 0.41 * wind - 0.87 * strike, 0.42 * strike, 0.17 + 0.49 * wind - 0.35 * strike);
    shield.visible = !!shielded;
    shield.rotation.y = time * 1.77;
    shield.position.y = 0.155 + 0.054 * breath;
  };
  pose({ time: 0, dt: 0, cast: 0, strike: 0, windingUp: false, bloodied: false });
  return pose;
}
