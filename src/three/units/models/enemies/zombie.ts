/** The Shambling Zombie carries a colony of shelf fungi on its slumped shoulder. */
import * as THREE from 'three';
import { anchor, ANCHOR_HAND, ANCHOR_HEAD, geo, glow, group, mirrored, node, part, type ModelSpec, type Vec3 } from '../kit';
import type { ModelPose } from '../types';
import { cloth, hardware, panel, type Pattern } from '../heroes/surfaces';
import { bone, joint, BONE } from './colossusBone';

const DUSK = '#456445';
const MOSS = '#92bb69';
const MOUTH = '#291724';
const COAT = '#884038';
const LINEN = '#d9c197';
const PANTS = '#384054';
const TAU = Math.PI * 2;

function fungus(parent: THREE.Group, pos: Vec3, size: number, tilt: number) {
  const cap = group(parent, pos, [0, 0, tilt]);
  cap.scale.setScalar(size);
  joint(cap, [0, 0, 0], [1, 0.28, 0.87], '#ffc061');
  joint(cap, [0, 0.17, 0], [0.96, 0.38, 0.84], '#bf431f');
  joint(cap, [0.2, 0.37, -0.05], [0.61, 0.22, 0.57], '#e16a20');
  for (let i = 0; i < 3; i++) {
    const a = i * 0.8 + 0.62;
    joint(cap, [0.7 * Math.cos(a), 0.41, 0.55 * Math.sin(a)], [0.099, 0.056, 0.086], '#ffe5a1');
  }
}

function skull(body: THREE.Group, skin: string) {
  const head = node(body, 'skull', [0.029, 0.469, 0.054]);
  joint(head, [0, 0.048, -0.016], [0.163, 0.153, 0.154], skin);
  joint(head, [0, -0.014, 0.039], [0.133, 0.109, 0.117], MOSS);
  joint(head, [0, -0.076, 0.082], [0.101, 0.067, 0.077], MOUTH);
  mirrored((s) => {
    joint(head, [s * 0.149, -0.012, 0], [0.03, 0.054, 0.028], DUSK, [0, 0, -s * 0.31]);
    joint(head, [s * 0.103, -0.028, 0.089], [0.046, 0.039, 0.05], skin);
    const socket = group(head, [s * 0.067, 0.033 + s * 0.008, 0.118], [0, s * 0.4, s * -0.14]);
    joint(socket, [0, 0, 0], [0.062, 0.055, 0.033], DUSK);
    joint(socket, [0, -0.003, 0.015], [0.053, 0.047, 0.029], '#202c28');
    part(socket, geo.sphere(s < 0 ? 0.031 : 0.019, 12, 8), glow('#c5ff68', 1.7), [0, -0.003, 0.04]);
    joint(socket, [0, 0.044, 0.021], [0.068, 0.019, 0.024], MOSS, [0, 0, s * -0.17]);
    joint(head, [s * 0.016, -0.022, 0.155], [0.01, 0.018, 0.008], '#27332b', [0, 0, s * 0.33]);
  });
  const jaw = node(head, 'jaw', [0, -0.056, 0.025]);
  joint(jaw, [0, -0.053, 0.064], [0.101, 0.042, 0.075], DUSK);
  joint(jaw, [0, -0.046, 0.096], [0.081, 0.034, 0.06], skin);
  for (const i of [-3, -1, 0, 2, 3]) {
    joint(head, [i * 0.021, -0.061, 0.155 - i * i * 0.002], [0.01, 0.018, 0.011], BONE, [0, 0, i * 0.072]);
  }
  for (const i of [-2, 1, 2]) joint(jaw, [i * 0.023, -0.018, 0.133], [0.011, 0.019, 0.012], BONE);
  // A stitched seam across the forehead follows the curve of the skull.
  bone(
    head,
    [
      [-0.101, 0.126, 0.073, 0.005],
      [-0.043, 0.135, 0.107, 0.006],
      [0.018, 0.118, 0.124, 0.005],
      [0.078, 0.12, 0.096, 0.004],
    ],
    { tint: MOUTH },
  );
  for (let i = -2; i <= 2; i++) {
    const x = i * 0.034 - 0.01;
    const y = 0.127 - 0.005 * i;
    const z = 0.124 - x * x * 3.8;
    joint(head, [x, y, z], [0.004, 0.019, 0.005], LINEN, [-0.55, 0, -0.35]);
  }
  fungus(head, [0.11, 0.146, -0.04], 0.078, -0.6);
  fungus(head, [0.146, 0.092, 0.013], 0.047, -0.29);
  for (let i = 0; i < 5; i++) {
    const x = -0.126 + i * 0.028;
    bone(
      head,
      [
        [x, 0.121, -0.055, 0.021],
        [x - 0.01, 0.181 + i * 0.004, -0.083, 0.014],
        [x - 0.037, 0.209 + (i % 2) * 0.026, -0.11, 0.001],
      ],
      { tint: '#33422f' },
    );
  }
}

function rags(body: THREE.Group, skin: string) {
  joint(body, [0, 0.342, 0.018], [0.112, 0.124, 0.097], DUSK);
  cloth(
    body,
    geo.lathe(
      [
        [0.154, -0.02],
        [0.145, 0.082],
        [0.193, 0.239],
        [0.189, 0.302],
        [0.097, 0.373],
        [0, 0.375],
      ],
      18,
    ),
    COAT,
    undefined,
    undefined,
    [1, 1, 0.76],
  );
  const hem: Pattern = (u, v) => {
    const a = u * TAU;
    const r = 0.153 + 0.044 * v + 0.009 * Math.sin(11 * a);
    return [r * Math.sin(a), 0.058 - v * (0.158 + 0.041 * Math.sin(9 * a) + 0.019 * Math.cos(17 * a)), r * 0.79 * Math.cos(a)];
  };
  panel(body, hem, 68, 6, COAT, (u, v) => 1 - 0.45 * v + 0.13 * Math.sin(11 * TAU * u));
  cloth(body, geo.cyl(0.165, 0.181, 0.051, 18), '#412b28', [0, 0.029, 0], undefined, [1, 1, 0.85]);
  hardware(body, geo.box(0.081, 0.063, 0.027), '#be8750', [-0.048, 0.025, 0.149], [0, -0.26, 0.16]);
  cloth(body, geo.box(0.051, 0.037, 0.028), '#412b28', [-0.052, 0.025, 0.155], [0, -0.26, 0.16]);
  cloth(body, geo.torus(0.117, 0.026, TAU, 18), '#582530', [0, 0.345, 0.013], [1.34, 0, 0.08], [1.21, 0.97, 1]);
  // Ragged opening across the rib cage.
  joint(body, [0.057, 0.203, 0.125], [0.093, 0.103, 0.029], MOUTH, [0, 0.26, -0.26]);
  for (let i = 0; i < 3; i++) {
    const y = 0.143 + i * 0.048;
    bone(
      body,
      [
        [-0.009, y, 0.147, 0.007],
        [0.032, y + 0.015, 0.163, 0.012],
        [0.09, y + 0.02, 0.151, 0.012],
        [0.131, y + 0.01, 0.112, 0.005],
      ],
      { tint: LINEN },
    );
  }
  cloth(
    body,
    geo.slab(
      [
        [-0.056, -0.042],
        [0.042, -0.051],
        [0.056, 0.049],
        [-0.044, 0.051],
      ],
      0.012,
      0.001,
    ),
    '#be7143',
    [-0.096, 0.184, 0.12],
    [0.11, -0.47, 0.22],
  );
  for (let i = 0; i < 4; i++) cloth(body, geo.box(0.025, 0.006, 0.008), LINEN, [-0.062, 0.146 + 0.021 * i, 0.154], [0, -0.42, 0]);
  cloth(
    body,
    geo.tube(
      [
        [-0.123, 0.313, -0.088],
        [-0.044, 0.192, -0.142],
        [0.119, 0.06, -0.085],
      ],
      0.024,
      14,
      7,
    ),
    '#593127',
  );
  mirrored((s) => joint(body, [s * 0.185, 0.28, 0], [0.09, 0.091, 0.094], skin));
  fungus(body, [-0.206, 0.361, -0.044], 0.107, 0.28);
  fungus(body, [-0.257, 0.312, 0.003], 0.072, 0.16);
  fungus(body, [-0.138, 0.343, -0.104], 0.064, 0.42);
}

function limbs(root: THREE.Group, body: THREE.Group, s: number, skin: string) {
  const leg = node(root, 'limp' + s, [s * 0.093, 0.402, -0.023]);
  bone(
    leg,
    [
      [0, 0, 0, 0.078],
      [s * 0.011, -0.128, 0.018, 0.067],
      [s * 0.028, -0.188, 0.043, 0.061],
    ],
    { tint: PANTS },
  );
  joint(leg, [s * 0.028, -0.188, 0.048], [0.071, 0.074, 0.073], PANTS);
  bone(
    leg,
    [
      [s * 0.028, -0.188, 0.044, 0.059],
      [s * 0.033, -0.273, 0.003, 0.05],
      [s * 0.046, -0.358, -0.021, 0.038],
    ],
    { tint: s < 0 ? skin : PANTS },
  );
  if (s < 0) {
    for (let i = 0; i < 3; i++)
      cloth(
        leg,
        geo.cyl(0.06, 0.057, 0.027, 11),
        LINEN,
        [-0.031, -0.234 - 0.024 * i, 0.023 - i * 0.01],
        [0.37, 0, i * 0.12 - 0.12],
      );
  }
  const foot = group(leg, [s * 0.046, -0.357, 0.006], [0, s * 0.33, 0]);
  joint(foot, [0, 0, 0.019], [0.063, 0.047, 0.099], s < 0 ? DUSK : '#392827');
  if (s < 0) {
    for (let i = -1; i <= 1; i++) joint(foot, [i * 0.029, -0.012, 0.103], [0.019, 0.021, 0.035], skin);
  } else cloth(foot, geo.cyl(0.064, 0.061, 0.072, 12), '#563833', [0, 0.039, -0.026]);
  const arm = node(body, s < 0 ? 'weapon' : 'reach', [s * 0.187, 0.276, 0.024]);
  cloth(arm, geo.cyl(0.084, 0.069, 0.154, 13), COAT, [0, -0.062, 0]);
  bone(
    arm,
    [
      [0, -0.087, 0, 0.061],
      [0, -0.2, 0, 0.049],
      [0, -0.242, 0, 0.05],
    ],
    { tint: skin },
  );
  const elbow = node(arm, 'elbow' + s, [0, -0.224, 0]);
  joint(elbow, [0, 0, 0], [0.055, 0.056, 0.056], DUSK);
  bone(
    elbow,
    [
      [0, 0, 0, 0.045],
      [0, -0.065, 0.008, 0.054],
      [0, -0.19, 0, 0.034],
    ],
    { tint: skin },
  );
  if (s > 0)
    for (let i = 0; i < 3; i++)
      cloth(
        elbow,
        geo.cyl(0.059 - i * 0.004, 0.055 - i * 0.004, 0.033, 10),
        LINEN,
        [0, -0.087 - i * 0.026, 0.007],
        [0.055, 0, i * 0.115 - 0.115],
      );
  const hand = group(elbow, [0, -0.203, 0], [0.52, 0, s * 0.09]);
  joint(hand, [0, -0.014, 0], [0.063, 0.069, 0.036], skin);
  for (let i = -1.5; i <= 1.5; i++) {
    const x = i * 0.026;
    const y = -0.134 + Math.abs(i) * 0.017;
    bone(
      hand,
      [
        [x, -0.045, 0, 0.015],
        [x * 1.17, y + 0.034, -0.006, 0.014],
        [x * 1.27, y, 0.018, 0.009],
      ],
      { tint: MOSS, sides: 6 },
    );
  }
  bone(
    hand,
    [
      [-s * 0.042, -0.008, 0, 0.021],
      [-s * 0.078, -0.037, 0.011, 0.016],
      [-s * 0.08, -0.067, 0.024, 0.009],
    ],
    { tint: skin },
  );
  if (s < 0) anchor(hand, ANCHOR_HAND, [0, -0.093, 0]);
}

function bindPose(root: THREE.Group) {
  const find = (name: string) => root.getObjectByName(name)!;
  const body = find('shamble'),
    head = find('skull'),
    jaw = find('jaw');
  const arms = [find('weapon'), find('reach')];
  const legs = [find('limp-1'), find('limp1')];
  const elbows = [find('elbow-1'), find('elbow1')];
  const pose = ({ time, cast, strike, step = 0 }: ModelPose) => {
    const sway = Math.sin(time * 1.73);
    const drag = step * Math.sin(time * 8);
    body.rotation.set(0.27 + 0.034 * sway + 0.38 * strike - 0.11 * cast, 0.09 * sway, -0.116 + 0.052 * sway + 0.11 * drag);
    head.rotation.set(
      -0.28 - 0.17 * cast - 0.21 * strike + 0.046 * Math.sin(time * 2.7),
      -0.12 * sway,
      -0.27 + 0.09 * sway + 0.22 * strike,
    );
    jaw.rotation.x = 0.18 + 0.09 * sway + 0.53 * cast * (1 - strike) - 0.2 * strike;
    for (let i = 0; i < 2; i++) {
      const s = i * 2 - 1;
      legs[i].rotation.x = s * (0.14 + 0.26 * drag);
      arms[i].rotation.set(-1.43 + s * 0.19 + 0.078 * sway - 0.51 * strike + 0.17 * drag * s, 0, s * (0.15 + 0.19 * cast));
      elbows[i].rotation.x = -0.128 + 0.12 * sway * s - 0.19 * cast;
    }
  };
  pose({ time: 0, dt: 0, cast: 0, strike: 0, windingUp: false, bloodied: false });
  return pose;
}

export function zombie(color: string): ModelSpec {
  const root = new THREE.Group();
  const body = node(root, 'shamble', [0, 0.399, -0.032]);
  rags(body, color);
  skull(body, color);
  mirrored((s) => limbs(root, body, s, color));
  anchor(root, ANCHOR_HEAD, [0, 1.12, 0]);
  return { root, height: 1.12, radius: 0.32, bindPose };
}
