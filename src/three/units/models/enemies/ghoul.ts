/** Ghoul: a low, spring-legged hunter with a striped crest and paired raking claws. */
import * as THREE from 'three';
import { anchor, ANCHOR_HAND, ANCHOR_HEAD, geo, glow, group, mirrored, node, part, type ModelSpec } from '../kit';
import type { ModelPose } from '../types';
import { bone, joint } from './colossusBone';

const HIDE = '#385344';
const BELLY = '#899862';
const ARMOR = '#202538';
const MANE = '#38334a';
const GUM = '#88213c';
const IVORY = '#fff1c9';
const THROAT = '#1c0f20';

function haunch(root: THREE.Group, s: number) {
  const leg = node(root, 'haunch' + s, [s * 0.111, 0.334, -0.224]);
  // Knee points forward and the hock folds back under the hip.
  joint(leg, [s * 0.055, -0.043, 0.054], [0.092, 0.113, 0.151], HIDE, [0.44, s * 0.4, 0]);
  bone(
    leg,
    [
      [s * 0.061, -0.042, 0.072, 0.094],
      [s * 0.117, -0.101, 0.168, 0.072],
      [s * 0.127, -0.137, 0.112, 0.058],
      [s * 0.119, -0.192, -0.051, 0.043],
      [s * 0.118, -0.233, -0.069, 0.036],
      [s * 0.117, -0.287, 0.054, 0.038],
    ],
    { tint: BELLY },
  );
  joint(leg, [s * 0.123, -0.11, 0.177], [0.079, 0.077, 0.081], ARMOR);
  joint(leg, [s * 0.121, -0.204, -0.067], [0.049, 0.054, 0.058], MANE);
  const paw = group(leg, [s * 0.117, -0.291, 0.073], [0, s * 0.31, 0]);
  joint(paw, [0, 0, 0], [0.073, 0.045, 0.09], HIDE);
  for (let i = -1; i <= 1; i++) {
    const x = i * 0.041;
    joint(paw, [x, -0.006, 0.056], [0.029, 0.035, 0.059], ARMOR);
    bone(
      paw,
      [
        [x, 0, 0.079, 0.02],
        [x * 1.14, -0.01, 0.112, 0.015],
        [x * 1.31, -0.036, 0.143, 0],
      ],
      { tint: IVORY },
    );
  }
}

function spine(body: THREE.Group, color: string) {
  joint(body, [0, 0.007, 0.009], [0.163, 0.139, 0.19], HIDE);
  joint(body, [0, 0.048, 0.157], [0.14, 0.131, 0.203], BELLY, [-0.32, 0, 0]);
  joint(body, [0, 0.132, 0.267], [0.227, 0.186, 0.206], HIDE, [-0.32, 0, 0]);
  mirrored((s) => {
    joint(body, [s * 0.142, 0.174, 0.313], [0.13, 0.134, 0.168], MANE, [0.2, s * 0.43, 0]);
    for (let i = 0; i < 4; i++) {
      const z = 0.088 + 0.061 * i;
      const y = 0.066 + 0.021 * i;
      bone(
        body,
        [
          [s * 0.056, y + 0.099, z, 0.018],
          [s * (0.141 + 0.024 * i), y + 0.043, z - 0.016, 0.024],
          [s * (0.128 + 0.019 * i), y - 0.034, z - 0.056, 0.019],
          [s * 0.091, y - 0.074, z - 0.061, 0.004],
        ],
        { tint: i === 3 ? color : ARMOR },
      );
    }
  });
  // The ridge rises towards the shoulders, leaving the face clear in the overhead view.
  for (let i = 0; i < 6; i++) {
    const z = -0.084 + i * 0.073;
    const y = 0.111 + i * 0.037;
    const height = 0.078 + i * 0.022;
    joint(body, [0, y, z], [0.076, 0.055, 0.082], ARMOR);
    bone(
      body,
      [
        [0, y, z, 0.056],
        [0, y + height * 0.56, z - 0.05, 0.035],
        [0, y + height, z - 0.136, 0.001],
      ],
      { tint: color, rib: true },
    );
  }
}

function maw(body: THREE.Group, color: string) {
  const head = node(body, 'maw', [0, 0.143, 0.454]);
  joint(head, [0, 0.036, -0.006], [0.166, 0.142, 0.169], HIDE);
  joint(head, [0, 0.091, -0.017], [0.137, 0.099, 0.153], ARMOR);
  joint(head, [0, -0.041, 0.071], [0.136, 0.119, 0.123], THROAT);
  joint(head, [0, 0.008, 0.137], [0.13, 0.047, 0.079], GUM);
  joint(head, [0, 0.037, 0.149], [0.119, 0.054, 0.079], BELLY);
  joint(head, [0, 0.047, 0.208], [0.057, 0.036, 0.028], ARMOR);
  const lower = node(head, 'mandible', [0, -0.037, 0.006]);
  joint(lower, [0, -0.069, 0.101], [0.133, 0.051, 0.128], HIDE);
  joint(lower, [0, -0.045, 0.117], [0.116, 0.033, 0.116], GUM);
  joint(lower, [0, -0.031, 0.111], [0.097, 0.024, 0.102], THROAT);
  joint(lower, [0, -0.011, 0.141], [0.053, 0.016, 0.065], '#c34757');
  mirrored((s) => {
    // Swept ears with a contrasting inner membrane.
    bone(
      head,
      [
        [s * 0.095, 0.046, -0.032, 0.065],
        [s * 0.189, 0.13, -0.038, 0.054],
        [s * 0.275, 0.218, -0.113, 0.027],
        [s * 0.311, 0.274, -0.188, 0],
      ],
      { tint: MANE, rib: true },
    );
    bone(
      head,
      [
        [s * 0.133, 0.054, 0.015, 0.018],
        [s * 0.196, 0.139, 0.005, 0.027],
        [s * 0.276, 0.219, -0.093, 0.002],
      ],
      { tint: '#b44858' },
    );
    joint(head, [s * 0.116, 0.017, 0.084], [0.059, 0.069, 0.091], HIDE, [0.31, s * 0.53, 0]);
    const socket = group(head, [s * 0.088, 0.082, 0.136], [0, s * 0.51, s * 0.32]);
    joint(socket, [0, 0, 0], [0.079, 0.054, 0.035], THROAT);
    part(socket, geo.sphere(0.027, 12, 8), glow('#ff2814', 1.7), [0, 0.001, 0.03], undefined, [1.72, 0.69, 0.54]);
    part(socket, geo.sphere(0.012, 9, 6), glow('#ffbb40', 2), [0, 0, 0.044], undefined, [0.57, 1.36, 0.44]);
    bone(
      socket,
      [
        [-0.068 * s, 0.021, 0.018, 0.013],
        [0, 0.043, 0.024, 0.029],
        [s * 0.08, 0.063, -0.011, 0.009],
      ],
      { tint: color },
    );
    bone(
      head,
      [
        [0, 0.093, 0.143, 0.018],
        [s * 0.042, 0.165, 0.068, 0.027],
        [s * 0.067, 0.177, -0.041, 0.016],
        [s * 0.053, 0.148, -0.122, 0.003],
      ],
      { tint: color },
    );
    for (let i = 0; i < 3; i++) {
      const x = s * (0.019 + 0.036 * i);
      const z = 0.206 - 0.006 * i * i;
      bone(
        head,
        [
          [x, -0.008, z, 0.017],
          [x * 1.04, -0.04, z + 0.006, 0.013],
          [x * 0.93, i === 2 ? -0.099 : -0.061, z - 0.012, 0],
        ],
        { tint: IVORY },
      );
      bone(
        lower,
        [
          [x, -0.041, z + 0.002, 0.015],
          [x, -0.015, z, 0.012],
          [x, 0.007, z - 0.009, 0],
        ],
        { tint: IVORY },
      );
    }
    bone(
      lower,
      [
        [s * 0.102, -0.068, 0.139, 0.027],
        [s * 0.132, -0.012, 0.159, 0.021],
        [s * 0.142, 0.056, 0.135, 0],
      ],
      { tint: IVORY },
    );
  });
}

function talons(body: THREE.Group, s: number, color: string) {
  const arm = node(body, s < 0 ? 'weapon' : 'brace', [s * 0.201, 0.119, 0.293]);
  joint(arm, [s * 0.031, -0.012, -0.01], [0.107, 0.115, 0.123], HIDE);
  bone(
    arm,
    [
      [0, 0, 0, 0.089],
      [s * 0.108, -0.092, -0.051, 0.086],
      [s * 0.154, -0.177, -0.066, 0.061],
    ],
    { tint: BELLY },
  );
  const fore = node(arm, 'claws' + s, [s * 0.154, -0.177, -0.066]);
  joint(fore, [0, 0, 0], [0.072, 0.079, 0.084], ARMOR);
  bone(
    fore,
    [
      [0, 0, 0, 0.062],
      [s * 0.023, -0.058, 0.098, 0.086],
      [s * 0.027, -0.124, 0.228, 0.058],
      [s * 0.014, -0.158, 0.319, 0.054],
    ],
    { tint: HIDE },
  );
  for (let i = 0; i < 3; i++) {
    const z = 0.051 + i * 0.062;
    const y = -0.026 - i * 0.029;
    bone(
      fore,
      [
        [s * 0.008, y - 0.02, z + 0.054, 0.037],
        [s * 0.037, y + 0.061, z, 0.034],
        [s * 0.077, y + 0.114 - 0.012 * i, z - 0.078, 0],
      ],
      { tint: i === 0 ? color : ARMOR },
    );
  }
  const palm = group(fore, [s * 0.013, -0.16, 0.312], [0.13, -s * 0.22, 0]);
  joint(palm, [0, 0, 0.034], [0.093, 0.053, 0.084], MANE);
  for (let i = -1; i <= 1; i++) {
    const x = 0.057 * i;
    joint(palm, [x, 0.005, 0.087], [0.038, 0.039, 0.055], BELLY);
    bone(
      palm,
      [
        [x, 0.012, 0.098, 0.027],
        [x * 1.21, 0.021, 0.16, 0.021],
        [x * 1.42, -0.001, 0.21, 0.014],
        [x * 1.5, -0.067, 0.261 - Math.abs(i) * 0.027, 0],
      ],
      { tint: IVORY, sides: 9 },
    );
  }
  if (s < 0) anchor(palm, ANCHOR_HAND, [0, 0, 0.21]);
}

function bindPose(root: THREE.Group) {
  const find = (name: string) => root.getObjectByName(name)!;
  const trunk = find('prowl'),
    head = find('maw'),
    jaw = find('mandible');
  const right = find('weapon'),
    left = find('brace');
  const rake = find('claws-1'),
    front = find('claws1');
  const near = find('haunch-1'),
    far = find('haunch1');
  const pose = ({ time, cast, strike, step = 0 }: ModelPose) => {
    const breath = Math.sin(time * 3.3);
    const stride = step * Math.sin(time * 12);
    trunk.rotation.set(0.014 * breath + 0.044 * cast - 0.08 * strike, 0.25 * strike - 0.09 * cast, 0.058 * stride);
    head.rotation.set(-0.16 + 0.04 * breath - 0.15 * cast, -0.18 * strike + 0.097 * Math.sin(time * 1.6), -0.05 * stride);
    jaw.rotation.x = 0.27 + 0.047 * breath + 0.27 * cast + 0.12 * strike;
    right.rotation.set(-0.09 * stride - 0.38 * cast - 0.79 * strike, -0.27 * cast + 0.26 * strike, -0.1 * stride);
    rake.rotation.set(0.075 * stride - 0.3 * cast + 0.45 * strike, 0.26 * strike, 0);
    left.rotation.x = 0.09 * stride - 0.2 * strike - 0.16 * cast;
    front.rotation.x = -0.076 * stride - 0.17 * cast;
    // Lift each paw on the advancing half of the stride.
    right.position.y = 0.119 + 0.063 * Math.max(0, stride);
    left.position.y = 0.119 + 0.063 * Math.max(0, -stride);
    near.rotation.x = -0.29 * stride;
    near.position.y = 0.334 + 0.058 * Math.max(0, -stride);
    far.position.y = 0.334 + 0.058 * Math.max(0, stride);
    far.rotation.x = 0.29 * stride;
  };
  pose({ time: 0, dt: 0, cast: 0, strike: 0, windingUp: false, bloodied: false });
  return pose;
}

export function ghoul(color: string): ModelSpec {
  const root = new THREE.Group();
  const body = node(root, 'prowl', [0, 0.344, -0.217]);
  mirrored((s) => {
    haunch(root, s);
    talons(body, s, color);
  });
  spine(body, color);
  maw(body, color);
  anchor(root, ANCHOR_HEAD, [0, 0.854, 0]);
  return { root, height: 0.854, radius: 0.36, bindPose };
}
