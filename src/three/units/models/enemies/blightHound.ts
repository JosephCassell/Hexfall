import * as THREE from 'three';
import { anchor, ANCHOR_HAND, ANCHOR_HEAD, geo, glow, mirrored, node, part, type ModelSpec } from '../kit';
import type { ModelPose } from '../types';
import { bone, joint, BONE, AGED } from './colossusBone';

const sinew = '#893035',
  dark = '#301c2a',
  hide = '#583138',
  blight = '#85ff23';

const ankleOffset = (front: boolean) => (front ? 0.017 : -0.099);

function paws(root: THREE.Group, s: number, front: boolean) {
  const leg = node(root, (front ? 'fore' : 'hind') + s, [s * 0.14, 0.413, front ? 0.207 : -0.229]);
  const ankle = ankleOffset(front);
  const knee = front ? -0.049 : 0.076;
  joint(leg, [0, -0.038, 0], [0.087, 0.136, 0.111], sinew, [front ? 0.26 : -0.46, 0, 0]);
  bone(
    leg,
    [
      [0, 0, 0, 0.073],
      [0, -0.153, knee, 0.06],
      [0, -0.27, ankle, 0.036],
      [0, -0.366, ankle + 0.018, 0.034],
    ],
    { tint: AGED },
  );
  joint(leg, [0, -0.133, knee], [0.064, 0.091, 0.067], hide);
  joint(leg, [0, -0.266, ankle], [0.044, 0.049, 0.042], dark);
  joint(leg, [0, -0.365, ankle + 0.036], [0.069, 0.048, 0.081], dark);
  for (let i = -1; i <= 1; i++) {
    const x = i * 0.042;
    joint(leg, [x, -0.377, ankle + 0.084], [0.026, 0.035, 0.053], hide);
    bone(
      leg,
      [
        [x, -0.372, ankle + 0.114, 0.016],
        [x, -0.379, ankle + 0.143, 0.014],
        [x, -0.403, ankle + 0.158, 0.001],
      ],
      { tint: BONE },
    );
  }
}
function muzzle(body: THREE.Group) {
  const head = node(body, 'weapon', [0, 0.132, 0.349]);
  joint(head, [0, 0.009, 0], [0.154, 0.142, 0.155], AGED);
  joint(head, [0, -0.036, 0.12], [0.11, 0.086, 0.159], BONE, [0.105, 0, 0]);
  joint(head, [0, -0.047, 0.25], [0.082, 0.053, 0.048], dark);
  joint(head, [0, -0.103, 0.124], [0.094, 0.046, 0.14], dark);
  const jaw = node(head, 'jaws', [0, -0.086, 0.024]);
  joint(jaw, [0, -0.041, 0.101], [0.085, 0.033, 0.134], AGED);
  joint(jaw, [0, -0.014, 0.103], [0.065, 0.016, 0.114], sinew);
  mirrored((s) => {
    bone(
      head,
      [
        [s * 0.083, 0.054, -0.044, 0.067],
        [s * 0.135, 0.147, -0.113, 0.046],
        [s * 0.155, 0.222, -0.176, 0.003],
      ],
      { tint: hide },
    );
    bone(
      head,
      [
        [s * 0.105, 0.086, -0.003, 0.031],
        [s * 0.136, 0.142, -0.069, 0.027],
        [s * 0.153, 0.193, -0.132, 0.001],
      ],
      { tint: sinew },
    );
    joint(head, [s * 0.102, -0.041, 0.047], [0.065, 0.075, 0.078], sinew);
    joint(head, [s * 0.089, 0.031, 0.109], [0.061, 0.05, 0.038], dark, [0, s * 0.44, s * 0.37]);
    part(
      head,
      geo.sphere(0.03, 10, 7),
      glow(blight, 1.35),
      [s * 0.092, 0.031, 0.139],
      [0, s * 0.47, s * 0.37],
      [1.12, 0.68, 0.72],
    );
    bone(
      head,
      [
        [s * 0.02, 0.052, 0.141, 0.02],
        [s * 0.108, 0.089, 0.087, 0.034],
        [s * 0.139, 0.099, 0.021, 0.014],
      ],
      { tint: BONE },
    );
    joint(head, [s * 0.037, -0.041, 0.286], [0.019, 0.011, 0.009], '#140d17');
    for (let i = 0; i < 4; i++) {
      const z = 0.222 - i * 0.039,
        x = s * (0.064 + 0.006 * i);
      bone(
        head,
        [
          [x, -0.079, z, 0.019],
          [x * 1.1, -0.117, z, 0.013],
          [x, -0.144 - (i === 0 ? 0.047 : 0), z - 0.021, 0.002],
        ],
        { tint: BONE },
      );
      bone(
        jaw,
        [
          [x, -0.032, z - 0.046, 0.014],
          [x, 0.013, z - 0.039, 0.002],
        ],
        { tint: BONE },
      );
    }
  });
  anchor(head, ANCHOR_HAND, [0, -0.108, 0.282]);
}

export function blightHound(color: string): ModelSpec {
  const root = new THREE.Group();
  const body = node(root, 'packHunter', [0, 0.41, 0]);
  bone(
    body,
    [
      [0, -0.024, -0.344, 0.092],
      [0, 0.01, -0.227, 0.142],
      [0, 0.014, -0.093, 0.117],
      [0, 0.035, 0.096, 0.184],
      [0, 0.043, 0.216, 0.175],
      [0, 0.128, 0.339, 0.116],
    ],
    { tint: sinew, sides: 14 },
  );
  joint(body, [0, 0.064, 0.223], [0.179, 0.186, 0.139], hide);
  mirrored((s) => {
    paws(root, s, true);
    paws(root, s, false);
    for (let i = 0; i < 5; i++) {
      const z = 0.16 - i * 0.064,
        r = 0.19 - i * 0.012;
      bone(
        body,
        [
          [s * 0.018, r + 0.032, z, 0.021],
          [s * r * 0.8, r * 0.78, z - 0.024, 0.019],
          [s * r, 0.009, z - 0.03, 0.016],
          [s * r * 0.67, -r * 0.61, z, 0.013],
          [s * 0.058, -r * 0.68, z + 0.013, 0.004],
        ],
        { rib: true, tint: BONE },
      );
    }
    for (let i = 0; i < 3; i++) {
      const x = s * (0.16 - i * 0.012),
        z = 0.223 - 0.069 * i;
      joint(body, [x, 0.132, z], [0.036, 0.04, 0.039], dark);
      part(body, geo.sphere(0.024, 9, 6), glow(blight, 1.55), [x + s * 0.014, 0.148, z + 0.005]);
    }
  });
  for (let i = 0; i < 8; i++) {
    const z = 0.247 - i * 0.069,
      y = 0.193 - i * 0.012;
    joint(body, [0, y, z], [0.057, 0.05, 0.057], AGED);
    bone(
      body,
      [
        [0, y, z, 0.043],
        [0, y + 0.091 - i * 0.005, z - 0.043, 0.029],
        [0, y + 0.159 - i * 0.012, z - 0.125, 0.002],
      ],
      { tint: i % 2 ? color : hide },
    );
  }
  const tail = node(body, 'whip', [0, 0.01, -0.308]);
  bone(
    tail,
    [
      [0, 0, 0, 0.052],
      [0.015, -0.038, -0.112, 0.042],
      [0.059, 0.044, -0.225, 0.027],
      [0.04, 0.182, -0.287, 0.014],
      [-0.019, 0.21, -0.325, 0.003],
    ],
    { tint: hide },
  );
  for (let i = 0; i < 3; i++)
    joint(tail, [0.053, 0.045 + i * 0.042, -0.226 - i * 0.021], [0.032 - i * 0.004, 0.032, 0.029], AGED);
  muzzle(body);
  anchor(root, ANCHOR_HEAD, [0, 0.836, 0]);
  return { root, height: 0.836, radius: 0.37, bindPose };
}
function bindPose(root: THREE.Group) {
  const find = (n: string) => root.getObjectByName(n)!;
  const body = find('packHunter'),
    head = find('weapon'),
    jaw = find('jaws'),
    tail = find('whip');
  const legs = [find('fore1'), find('hind-1'), find('fore-1'), find('hind1')];
  const pose = ({ time, step = 0, cast, strike }: ModelPose) => {
    const breath = Math.sin(time * 3.46),
      stride = step * Math.sin(time * 14),
      snarl = cast * (1 - strike);
    body.rotation.x = 0.034 * breath + 0.18 * snarl - 0.141 * strike;
    body.position.y = 0.41 + 0.012 * breath + 0.036 * Math.abs(stride) - 0.038 * snarl;
    body.position.z = 0.067 * strike;
    head.rotation.x = -0.112 - 0.34 * snarl + 0.273 * strike;
    head.rotation.y = 0.103 * Math.sin(time * 1.9) * (1 - cast);
    head.position.z = 0.349 + 0.076 * strike;
    jaw.rotation.x = 0.228 + 0.063 * breath + 0.61 * snarl - 0.174 * strike;
    tail.rotation.set(0.24 * breath + 0.27 * step, 0.54 * Math.sin(time * 4.1), 0);
    legs.forEach((leg, i) => {
      const swing = i < 2 ? stride : -stride;
      leg.rotation.x = 0.714 * swing + (i % 2 === 0 ? -0.32 : 0.24) * strike;
      // Project both ends of the paw onto the floor throughout the stride.
      const z = ankleOffset(i % 2 === 0);
      const sin = Math.sin(leg.rotation.x),
        cos = Math.cos(leg.rotation.x);
      const claw = 0.403 * cos + (z + 0.158) * sin;
      const heel = 0.365 * cos + (z + 0.036) * sin + Math.hypot(0.048 * cos, 0.081 * sin);
      const toes = 0.377 * cos + (z + 0.084) * sin + Math.hypot(0.035 * cos, 0.053 * sin);
      leg.position.y = Math.max(0.413, claw + 0.002, heel, toes) + 0.033 * Math.max(0, swing);
    });
  };
  pose({ time: 0, dt: 0, cast: 0, strike: 0, windingUp: false, bloodied: false });
  return pose;
}
