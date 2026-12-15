import * as THREE from 'three';
import { anchor, ANCHOR_HAND, ANCHOR_HEAD, geo, glow, group, mirrored, node, part, type ModelSpec } from '../kit';
import type { ModelPose } from '../types';

import { bone, joint } from './colossusBone';
import { TAU } from './relics';

const crust = '#392932',
  coal = '#211922',
  hide = '#767139',
  heat = '#ff5316';
function blister(parent: THREE.Group, x: number, y: number, z: number, r: number) {
  joint(parent, [x, y, z], [r * 1.26, r * 1.22, r], crust);
  part(parent, geo.sphere(r, 9, 7), glow(heat, 1.55), [x, y + r * 0.21, z + r * 0.32]);
  part(parent, geo.sphere(0.37 * r, 7, 5), glow('#ffbf36', 1.86), [x - r * 0.2, y + r * 0.65, z + r * 1.09]);
}
export function bloater(color: string): ModelSpec {
  const root = new THREE.Group();
  mirrored((s) => {
    bone(
      root,
      [
        [s * 0.143, 0.343, 0, 0.103],
        [s * 0.196, 0.185, 0.025, 0.106],
        [s * 0.21, 0.072, 0, 0.074],
      ],
      { tint: hide },
    );
    joint(root, [s * 0.21, 0.066, 0.039], [0.105, 0.066, 0.142], crust);
    for (let i = -1; i <= 1; i++) joint(root, [s * 0.21 + i * 0.057, 0.04, 0.158], [0.036, 0.039, 0.065], '#aa8656');
  });
  const gut = node(root, 'gut', [0, 0.548, 0.036]);
  joint(gut, [0, 0.05, -0.061], [0.383, 0.449, 0.35], hide);
  joint(gut, [0, -0.039, 0.061], [0.365, 0.332, 0.317], color);
  // Follow the surface of the abdomen, with a charred lip on each molten seam.
  for (let j = 0; j < 7; j++) {
    const points: [number, number, number][] = [];
    for (let i = 0; i < 7; i++) {
      const a = (j * TAU) / 7 + 0.126 * Math.sin(4 * i + j),
        t = 0.19 + i * (0.13 + 0.03 * Math.cos(j));
      points.push([0.36 * Math.cos(a) * Math.sin(t), -0.039 + 0.329 * Math.sin(a) * Math.sin(t), 0.061 + 0.313 * Math.cos(t)]);
    }
    part(gut, geo.tube(points, 0.013, 16, 5), glow(heat, 1.55));
    bone(
      gut,
      points.map(([x, y, z]) => [x, y, z - 0.013, 0.024]),
      { tint: '#652f20' },
    );
  }
  blister(gut, 0, -0.038, 0.366, 0.059);
  for (const [x, y, z, r] of [
    [-0.21, 0.107, 0.272, 0.055],
    [-0.264, 0.035, 0.246, 0.029],
    [0.204, -0.135, 0.296, 0.048],
    [0.265, -0.083, 0.269, 0.025],
    [0.164, 0.13, 0.274, 0.032],
    [-0.131, -0.23, 0.279, 0.034],
  ])
    blister(gut, x, y, z, r);
  for (let i = 0; i < 9; i++) {
    const a = (i * TAU) / 9;
    joint(gut, [0.28 * Math.cos(a), 0.135 + 0.208 * Math.sin(a), -0.236], [0.118, 0.132, 0.089], i % 2 ? crust : '#51343a', [
      0,
      0,
      a,
    ]);
  }
  for (let i = 0; i < 5; i++) joint(gut, [0, -0.11 + i * 0.113, -0.351], [0.073, 0.069, 0.064], crust);
  mirrored((s) => {
    const shoulder = group(gut, [s * 0.278, 0.22, 0]);
    joint(shoulder, [0, 0, 0], [0.177, 0.164, 0.207], crust);
    for (let i = 0; i < 3; i++) {
      const x = (i - 1) * 0.098 * s;
      bone(
        shoulder,
        [
          [x, 0.044, -0.014, 0.077],
          [x + s * 0.044, 0.157, -0.044, 0.056],
          [x + s * 0.09, 0.235 + 0.076 * Math.sin(i * 3 + 1), -0.102, 0.005],
        ],
        { tint: i === 1 ? coal : '#51343a' },
      );
      blister(shoulder, x, 0.096 - 0.05 * i, 0.139, 0.032 + 0.021 * (i % 2));
    }
  });
  const head = node(gut, 'snarl', [0, 0.32, 0.18]);
  joint(head, [0, 0, 0], [0.154, 0.158, 0.146], '#918748');
  joint(head, [0, -0.062, 0.084], [0.142, 0.088, 0.097], coal);
  mirrored((s) => {
    joint(head, [s * 0.062, 0.027, 0.124], [0.061, 0.048, 0.032], coal, [0, 0, s * 0.38]);
    part(head, geo.sphere(0.024), glow('#ffbf36', 1.86), [s * 0.062, 0.024, 0.15], undefined, [1, 0.73, 1]);
    joint(head, [s * 0.074, 0.076, 0.109], [0.087, 0.039, 0.046], hide, [0, 0, s * 0.39]);
    for (let i = 0; i < 3; i++)
      bone(
        head,
        [
          [s * (0.018 + i * 0.033), -0.012, 0.16 - i * 0.006, 0.017],
          [s * (0.017 + i * 0.031), -0.051 - i * 0.011, 0.182 - i * 0.009, 0.003],
        ],
        { tint: '#ffe4a6' },
      );
  });
  const jaw = node(head, 'jaw', [0, -0.087, 0.061]);
  joint(jaw, [0, -0.021, 0.061], [0.136, 0.049, 0.087], hide);
  mirrored((s) =>
    bone(
      jaw,
      [
        [s * 0.097, -0.026, 0.11, 0.029],
        [s * 0.115, 0.027, 0.133, 0.018],
        [s * 0.105, 0.092, 0.136, 0.002],
      ],
      { tint: '#ffda94' },
    ),
  );
  bone(
    gut,
    [
      [0.32, 0.165, 0, 0.123],
      [0.445, -0.036, 0.032, 0.09],
      [0.42, -0.19, 0.123, 0.077],
    ],
    { tint: hide },
  );
  for (let i = -1; i <= 1; i++)
    bone(
      gut,
      [
        [0.424 + i * 0.042, -0.163, 0.111, 0.034],
        [0.447 + i * 0.043, -0.244, 0.165, 0.026],
        [0.404 + i * 0.044, -0.28, 0.181, 0.006],
      ],
      { tint: crust },
    );
  const fist = node(gut, 'weapon', [-0.323, 0.165, 0]);
  bone(
    fist,
    [
      [0, 0, 0, 0.132],
      [-0.145, -0.224, 0.016, 0.115],
      [-0.148, -0.388, 0.062, 0.149],
    ],
    { tint: hide },
  );
  joint(fist, [-0.158, -0.389, 0.066], [0.178, 0.18, 0.169], crust);
  for (let i = -1; i <= 1; i++) {
    joint(fist, [-0.155 + i * 0.093, -0.448, 0.171], [0.059, 0.105, 0.067], coal, [0.16, 0, 0.06 * i]);
    blister(fist, -0.155 + i * 0.093, -0.34, 0.198, 0.038);
  }
  blister(fist, -0.283, -0.271, 0.087, 0.063);
  anchor(fist, ANCHOR_HAND, [-0.155, -0.49, 0.17]);
  anchor(root, ANCHOR_HEAD, [0, 1.09, 0]);
  return { root, height: 1.09, radius: 0.44, bindPose };
}
function bindPose(root: THREE.Group) {
  const find = (n: string) => root.getObjectByName(n)!;
  const gut = find('gut'),
    head = find('snarl'),
    jaw = find('jaw'),
    arm = find('weapon');
  const pose = ({ time, step = 0, cast, strike, bloodied }: ModelPose) => {
    const breath = Math.sin(time * (bloodied ? 4.6 : 2.5)),
      wind = cast * (1 - strike);
    gut.scale.set(1 + 0.024 * breath + 0.06 * strike, 1 - 0.018 * breath - 0.09 * strike, 1 + 0.038 * breath);
    gut.rotation.set(-0.12 * wind + 0.18 * strike, -0.24 * wind + 0.23 * strike, 0.04 * step * Math.sin(time * 10));
    gut.position.z = 0.036 + 0.13 * strike;
    head.rotation.x = 0.05 * breath - 0.17 * wind - 0.2 * strike;
    jaw.rotation.x = 0.16 + 0.117 * breath + 0.62 * cast;
    arm.rotation.set(-0.29 - 2.13 * wind - 0.82 * strike + 0.066 * breath, 0.055, -0.18 - 0.19 * wind + 0.42 * strike);
  };
  pose({ time: 0, dt: 0, cast: 0, strike: 0, windingUp: false, bloodied: false });
  return pose;
}
