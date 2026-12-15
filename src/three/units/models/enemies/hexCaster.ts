import * as THREE from 'three';
import { anchor, ANCHOR_HAND, ANCHOR_HEAD, geo, glow, group, mirrored, node, part, type ModelSpec } from '../kit';
import type { ModelPose } from '../types';
import { cloth, hardware, panel } from '../heroes/surfaces';
import { bone, joint } from './colossusBone';
import { BRASS, TAU } from './relics';

const plum = '#57205e',
  silk = '#922c85',
  midnight = '#231633',
  gold = '#ffcc72',
  spark = '#ff96fa';

function vestments(root: THREE.Group) {
  // A single pleated skirt, with a split second layer and a pointed embroidered stole.
  panel(
    root,
    (u, v) => {
      const a = u * TAU,
        r = 0.148 + 0.148 * v * v + 0.021 * v * Math.cos(a * 12);
      return [r * Math.sin(a), 0.634 * (1 - v) + 0.012 * v * (1 + Math.sin(6 * a)), r * Math.cos(a)];
    },
    96,
    12,
    midnight,
    (u) => 0.91 + 0.23 * Math.cos(u * TAU * 12),
  );
  for (let i = 0; i < 10; i++) {
    const fold = group(root, undefined, [0, ((i + 0.5) * TAU) / 10, 0]);
    const length = 0.34 + 0.114 * Math.sin(((i + 0.5) * Math.PI) / 10);
    panel(
      fold,
      (u, v) => [
        (u - 0.5) * (0.115 + 0.061 * v),
        0.589 - v * (length - 0.1 * Math.abs(u - 0.5)),
        0.167 + 0.086 * v * v + 0.015 * Math.sin(Math.PI * u),
      ],
      8,
      8,
      i % 2 ? plum : silk,
      (u) => 0.78 + 0.22 * Math.sin(Math.PI * u),
    );
    hardware(fold, geo.octa(0.023), BRASS, [0, 0.63 - length, 0.267], undefined, [0.73, 1.57, 0.41]);
  }
  cloth(
    root,
    geo.slab(
      [
        [-0.069, 0.557],
        [0.069, 0.557],
        [0.089, 0.164],
        [0, 0.051],
        [-0.089, 0.164],
      ],
      0.016,
      0.005,
    ),
    plum,
    [0, 0, 0.32],
    [-0.24, 0, 0],
  );
  mirrored((s) =>
    hardware(
      root,
      geo.tube(
        [
          [s * 0.067, 0.553, 0.21],
          [s * 0.087, 0.161, 0.297],
          [0, 0.053, 0.323],
        ],
        0.008,
        14,
        5,
      ),
      BRASS,
    ),
  );
  for (let i = 0; i < 3; i++)
    part(root, geo.octa(0.029), glow(spark, 1.35), [0, 0.18 + i * 0.116, 0.3 - i * 0.028], undefined, [0.69, 1.53, 0.55]);
  hardware(root, geo.cyl(0.194, 0.201, 0.066, 18), BRASS, [0, 0.566, 0]);
  hardware(root, geo.torus(0.047, 0.013, TAU, 6), gold, [0, 0.565, 0.217]);
}
function veil(body: THREE.Group, color: string) {
  const hood = node(body, 'veil', [0, 0.402, 0.032]);
  cloth(hood, geo.sphere(0.194, 20, 14), plum, [0, 0.034, -0.029], undefined, [1, 1.07, 1.03]);
  bone(
    hood,
    [
      [0, 0.076, -0.04, 0.169],
      [0, 0.19, -0.078, 0.121],
      [0.015, 0.278, -0.129, 0.056],
      [0.045, 0.32, -0.241, 0.002],
    ],
    { tint: plum },
  );
  joint(hood, [0, 0, 0.085], [0.156, 0.174, 0.106], '#100a20');
  mirrored((s) => {
    bone(
      hood,
      [
        [0, 0.18, 0.163, 0.032],
        [s * 0.136, 0.092, 0.127, 0.046],
        [s * 0.166, -0.059, 0.09, 0.042],
        [s * 0.129, -0.164, 0.132, 0.026],
      ],
      { tint: silk },
    );
    hardware(
      hood,
      geo.tube(
        [
          [0, 0.167, 0.194],
          [s * 0.121, 0.085, 0.169],
          [s * 0.151, -0.042, 0.13],
          [s * 0.122, -0.161, 0.151],
        ],
        0.011,
        20,
        6,
      ),
      gold,
    );
    part(
      hood,
      geo.sphere(0.038, 12, 7),
      glow(spark, 1.7),
      [s * 0.066, 0.014, 0.181],
      [0, s * 0.28, s * 0.36],
      [1.09, 0.48, 0.47],
    );
    hardware(
      hood,
      geo.slab(
        [
          [0, 0],
          [s * 0.13, 0.058],
          [s * 0.105, -0.022],
          [0, -0.102],
        ],
        0.014,
        0.003,
      ),
      BRASS,
      [0, -0.046, 0.201],
      [0, s * 0.42, 0],
    );
  });
  hardware(hood, geo.octa(0.055), gold, [0, 0.128, 0.2], undefined, [0.65, 1.58, 0.43]);
  part(hood, geo.octa(0.03), glow(color, 2), [0, 0.123, 0.225], undefined, [0.62, 1.48, 0.4]);
  const halo = node(body, 'ward', [0, 0.416, -0.18]);
  hardware(halo, geo.torus(0.308, 0.013, TAU, 6), BRASS);
  part(halo, geo.torus(0.283, 0.006, TAU, 6), glow(color, 1.7));
  for (let i = 0; i < 6; i++) {
    const ray = group(halo, undefined, [0, 0, (i * TAU) / 6]);
    hardware(ray, geo.octa(0.044), gold, [0.31, 0, 0], undefined, [1.58, 0.68, 0.46]);
    part(ray, geo.octa(0.019), glow(spark, 1.35), [0.318, 0, 0.02]);
  }
}

export function hexCaster(color: string): ModelSpec {
  const root = new THREE.Group();
  vestments(root);
  const body = node(root, 'cultist', [0, 0.56, 0]);
  cloth(body, geo.cyl(0.195, 0.153, 0.29, 16), plum, [0, 0.129, 0]);
  cloth(body, geo.cyl(0.153, 0.286, 0.123, 16), midnight, [0, 0.209, 0]);
  hardware(body, geo.torus(0.278, 0.012, TAU, 16), BRASS, [0, 0.152, 0], [Math.PI / 2, 0, 0]);
  veil(body, color);
  mirrored((s) => {
    const arm = node(body, s === -1 ? 'weapon' : 'invocation', [s * 0.187, 0.172, 0.019]);
    bone(
      arm,
      [
        [0, 0, 0, 0.086],
        [s * 0.107, -0.171, 0.045, 0.083],
        [s * 0.135, -0.118, 0.247, 0.112],
      ],
      { tint: plum },
    );
    const cuff = group(arm, [s * 0.134, -0.119, 0.227], [-0.28, 0, 0]);
    cloth(cuff, geo.cyl(0.125, 0.083, 0.144, 12), silk, [0, 0, -0.043], [Math.PI / 2, 0, 0]);
    hardware(cuff, geo.torus(0.124, 0.012, TAU, 16), BRASS, [0, 0, 0.032]);
    joint(cuff, [0, 0, 0.076], [0.063, 0.038, 0.085], '#473055');
    for (let i = -1; i <= 1; i++)
      bone(
        cuff,
        [
          [0.032 * i, 0, 0.104, 0.017],
          [0.037 * i, 0.016, 0.165, 0.014],
          [0.035 * i, 0.049, 0.17, 0.006],
        ],
        { tint: '#b8a1c5' },
      );
    hardware(
      body,
      geo.tube(
        [
          [s * 0.183, 0.235, 0.099],
          [s * 0.13, 0.143, 0.228],
          [0, 0.068, 0.19],
        ],
        0.009,
        14,
        5,
      ),
      gold,
    );
  });
  part(body, geo.octa(0.048), glow(color, 2), [0, 0.072, 0.198], undefined, [0.82, 1.39, 0.52]);
  const orb = node(body, 'orb', [-0.326, 0.249, 0.339]);
  part(orb, geo.sphere(0.084, 20, 12), glow(color, 1.72));
  const seal = node(orb, 'sigil');
  for (const r of [0.123, 0.151])
    part(seal, geo.torus(r, 0.006, TAU, 6), glow(spark, 1.35), undefined, [0, 0, r > 0.13 ? 0 : Math.PI / 6]);
  for (let i = 0; i < 6; i++)
    part(seal, geo.octa(0.019), glow(spark, 1.35), [0.151 * Math.cos((i * TAU) / 6), 0.151 * Math.sin((i * TAU) / 6), 0]);
  anchor(orb, ANCHOR_HAND, [0, 0, 0]);
  anchor(root, ANCHOR_HEAD, [0, 1.32, 0]);
  return { root, height: 1.32, radius: 0.36, bindPose };
}
function bindPose(root: THREE.Group) {
  const find = (n: string) => root.getObjectByName(n)!;
  const body = find('cultist'),
    hood = find('veil'),
    arm = find('weapon'),
    off = find('invocation'),
    orb = find('orb'),
    seal = find('sigil'),
    halo = find('ward');
  const pose = ({ time, cast, shotProgress, step = 0 }: ModelPose) => {
    const breath = Math.sin(time * 2.3),
      phase = shotProgress ?? 0;
    const lift =
      shotProgress === undefined
        ? cast
        : THREE.MathUtils.smoothstep(phase, 0, 0.35) * (1 - THREE.MathUtils.smoothstep(phase, 0.47, 1));
    body.rotation.x = 0.033 * breath + 0.1 * step - 0.09 * lift;
    hood.rotation.y = 0.19 * Math.sin(time * 1.56) * (1 - cast);
    halo.rotation.z = 0.16 * time + (cast * Math.PI) / 3;
    arm.rotation.x = -0.413 * lift + 0.044 * breath;
    off.rotation.x = 0.61 - 0.98 * cast + 0.055 * breath;
    orb.position.set(-0.323 + 0.063 * lift, 0.245 + 0.139 * lift + 0.024 * breath, 0.351 + 0.119 * lift);
    orb.scale.setScalar(1 + 0.16 * lift + 0.05 * breath);
    seal.rotation.set(1.08 - 0.82 * lift, 0.23, time * 1.64 + lift * 2);
  };
  pose({ time: 0, dt: 0, cast: 0, strike: 0, windingUp: false, bloodied: false });
  return pose;
}
