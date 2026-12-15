import * as THREE from 'three';
import { anchor, ANCHOR_HAND, ANCHOR_HEAD, geo, glow, group, mirrored, node, part, type ModelSpec } from '../kit';
import type { ModelPose } from '../types';
import { cloth, hardware, panel, piping, type Pattern } from '../heroes/surfaces';

import { TAU, BRASS } from './relics';

const black = '#1b1c2d',
  wine = '#91273a',
  gold = '#f3c375',
  edge = '#afb9cb',
  amber = '#ff9c24';
function helm(body: THREE.Group, color: string) {
  const head = node(body, 'inquisitor', [0, 0.549, 0.029]);
  hardware(head, geo.cyl(0.159, 0.13, 0.219, 12), black);
  mirrored((s) => {
    const cheek = group(head, [0, -0.019, 0.168], [0, s * 0.543, 0]);
    hardware(
      cheek,
      geo.slab(
        [
          [0, 0.018],
          [s * 0.157, 0.052],
          [s * 0.134, -0.063],
          [0, -0.132],
        ],
        0.017,
        0.005,
      ),
      color,
    );
    for (let j = 0; j < 3; j++)
      hardware(
        cheek,
        geo.box(0.011, 0.071 - j * 0.009, 0.011),
        black,
        [s * (0.034 + 0.031 * j), -0.047 + j * 0.012, 0.012],
        [0, 0, s * 0.115],
      );
    part(cheek, geo.sphere(0.031, 12, 7), glow(amber, 1.9), [s * 0.071, 0.058, -0.003], [0, 0, s * 0.221], [1.51, 0.47, 0.48]);
  });
  hardware(head, geo.octa(0.035), BRASS, [0, -0.045, 0.18], undefined, [0.49, 3.27, 0.42]);
  const hat = group(head, [0, 0.084, -0.016], [-0.088, 0, 0.057]);
  hardware(hat, geo.cyl(0.185, 0.29, 0.044, 22), black);
  hardware(hat, geo.torus(0.284, 0.01, TAU, 22), BRASS, [0, -0.021, 0], [Math.PI / 2, 0, 0]);
  hardware(hat, geo.cyl(0.095, 0.162, 0.171, 12), color, [0, 0.097, 0]);
  cloth(hat, geo.cyl(0.135, 0.159, 0.061, 12), wine, [0, 0.063, 0]);
  hardware(hat, geo.octa(0.068), gold, [0, 0.048, 0.179], undefined, [0.83, 1.49, 0.39]);
  part(hat, geo.octa(0.035), glow(amber, 1.9), [0, 0.046, 0.208], undefined, [0.68, 1.43, 0.36]);
  for (let i = 0; i < 3; i++) {
    const plume: Pattern = (u, v) => [
      0.112 + 0.095 * v + 0.063 * (u - 0.5) * Math.sin(v * Math.PI),
      0.052 + (0.213 - 0.042 * i) * Math.sin(v * 2.18) - 0.028 * Math.abs(u - 0.5),
      -0.024 - v * (0.312 + 0.035 * i),
    ];
    panel(hat, plume, 5, 16, i === 0 ? '#da4d4a' : wine, (u) => 0.8 + 0.36 * Math.sin(u * Math.PI));
  }
}
function sword(arm: THREE.Group) {
  const hilt = node(arm, 'oath', [-0.101, -0.35, 0.217]);
  cloth(hilt, geo.cyl(0.027, 0.027, 0.262, 9), black, [0, -0.026, 0]);
  hardware(hilt, geo.octa(0.052), BRASS, [0, -0.166, 0]);
  hardware(
    hilt,
    geo.slab(
      [
        [-0.168, 0.176],
        [-0.122, 0.084],
        [0, 0.067],
        [0.122, 0.084],
        [0.168, 0.176],
        [0.088, 0.129],
        [0, 0.162],
        [-0.088, 0.129],
      ],
      0.039,
      0.006,
    ),
    gold,
  );
  hardware(
    hilt,
    geo.slab(
      [
        [-0.066, 0.111],
        [-0.075, 0.209],
        [-0.052, 0.644],
        [0, 0.799],
        [0.052, 0.644],
        [0.075, 0.209],
        [0.066, 0.111],
      ],
      0.024,
      0.005,
    ),
    edge,
  );
  hardware(
    hilt,
    geo.slab(
      [
        [0, 0.137],
        [-0.046, 0.225],
        [0, 0.732],
        [0.046, 0.225],
      ],
      0.019,
      0.004,
    ),
    black,
    [0, 0, 0.02],
  );
  hardware(hilt, geo.octa(0.068), black, [0, 0.126, 0.035]);
  part(hilt, geo.octa(0.041), glow(amber, 1.9), [0, 0.126, 0.073]);
  const purge = node(hilt, 'purge');
  purge.visible = false;
  part(purge, geo.octa(0.227), glow(amber, 2.21), [0, 0.441, 0.038], undefined, [0.103, 1, 0.055]);
  mirrored((s) =>
    part(
      purge,
      geo.tube(
        [
          [s * 0.071, 0.22, 0],
          [s * 0.051, 0.64, 0],
          [0, 0.795, 0],
        ],
        0.009,
        16,
        5,
      ),
      glow(amber, 2.21),
    ),
  );
  anchor(hilt, ANCHOR_HAND, [0, 0, 0]);
}

export function spellbane(color: string): ModelSpec {
  const root = new THREE.Group(),
    body = node(root, 'slayer', [0, 0.49, 0]);
  mirrored((s) => {
    const leg = group(root, [s * 0.136, 0, s * 0.058]);
    hardware(leg, geo.cyl(0.069, 0.064, 0.437, 10), black, [0, 0.264, 0]);
    hardware(leg, geo.sphere(0.103, 12, 8), black, [0, 0.066, 0.045], undefined, [0.86, 0.64, 1.49]);
    hardware(leg, geo.cyl(0.087, 0.071, 0.175, 9), color, [0, 0.17, 0]);
    hardware(leg, geo.octa(0.097), color, [0, 0.279, 0.063], undefined, [0.91, 1.23, 0.61]);
    hardware(leg, geo.octa(0.044), BRASS, [0, 0.284, 0.11], undefined, [0.77, 1.27, 0.45]);
    for (const y of [0.106, 0.215]) hardware(leg, geo.cyl(0.086, 0.082, 0.018, 10), BRASS, [0, y, 0]);
  });
  hardware(
    body,
    geo.lathe(
      [
        [0.203, -0.062],
        [0.176, 0.102],
        [0.24, 0.292],
        [0.209, 0.383],
        [0.115, 0.45],
        [0, 0.45],
      ],
      16,
    ),
    color,
  );
  hardware(body, geo.cyl(0.191, 0.212, 0.072, 14), black);
  hardware(body, geo.torus(0.049, 0.011, TAU, 8), BRASS, [0, 0, 0.214]);
  cloth(
    body,
    geo.slab(
      [
        [-0.081, 0],
        [0.081, 0],
        [0.1, -0.224],
        [0, -0.309],
        [-0.1, -0.224],
      ],
      0.013,
      0.004,
    ),
    wine,
    [0, -0.033, 0.201],
    [-0.14, 0, 0],
  );
  hardware(body, geo.octa(0.062), BRASS, [0, -0.207, 0.239], undefined, [0.72, 1.66, 0.24]);
  const cape = node(body, 'mantle', [0, 0.383, -0.243]);
  const cut: Pattern = (u, v) => [
    (u - 0.5) * (0.504 + 0.257 * v),
    -v * (0.723 - 0.122 * Math.abs(u - 0.5) + 0.035 * Math.cos(u * 25)),
    -0.15 * v + 0.027 * Math.sin(u * 29),
  ];
  panel(cape, cut, 40, 10, wine, (u) => 0.85 + 0.2 * Math.cos(u * 29));
  for (const u of [0, 1]) piping(cape, (v) => cut(u, v), BRASS, 0.009);
  helm(body, color);
  mirrored((s) => {
    hardware(
      body,
      geo.tube(
        [
          [s * 0.177, 0.406, 0.117],
          [s * 0.112, 0.329, 0.201],
          [0, 0.247, 0.25],
          [-s * 0.124, 0.115, 0.152],
        ],
        0.019,
        16,
        6,
      ),
      gold,
    );
    const pad = group(body, [s * 0.254, 0.368, 0], [0, 0, -s * 0.39]);
    for (let j = 0; j < 3; j++) {
      const r = 0.162 - 0.017 * j;
      hardware(pad, geo.dome(r, 14, 7), j === 1 ? color : black, [0, 0.051 * j, 0], undefined, [1, 0.747, 1]);
      hardware(pad, geo.torus(r, 0.012, TAU, 14), BRASS, [0, 0.051 * j, 0], [Math.PI / 2, 0, 0]);
    }
    for (let j = -1; j <= 1; j++) hardware(pad, geo.octa(0.026), gold, [j * 0.067, 0.14, 0.118 - j * j * 0.022]);
    const arm = node(body, s === -1 ? 'weapon' : 'gauntlet', [s * 0.255, 0.353, 0]);
    const upper = group(arm, undefined, [-0.21, 0, s * 0.41]);
    hardware(upper, geo.cyl(0.08, 0.063, 0.243, 10), black, [0, -0.107, 0]);
    hardware(arm, geo.sphere(0.078, 10, 7), color, [s * 0.093, -0.202, 0.044]);
    const fore = group(arm, [s * 0.1, -0.204, 0.046], [-0.88, 0, 0]);
    hardware(fore, geo.cyl(0.093, 0.07, 0.192, 10), color, [0, -0.112, 0]);
    for (const y of [-0.055, -0.191]) hardware(fore, geo.cyl(0.093, 0.091, 0.024, 10), BRASS, [0, y, 0]);
    for (let j = -1; j <= 1; j++)
      hardware(arm, geo.sphere(0.059, 10, 6), black, [s * 0.101, -0.35 + 0.037 * j, 0.22], undefined, [1, 0.45, 1.06]);
    if (s === -1) sword(arm);
  });
  hardware(body, geo.torus(0.071, 0.015, TAU, 8), black, [0, 0.25, 0.252]);
  part(body, geo.octa(0.048), glow(amber, 1.9), [0, 0.25, 0.26], undefined, [0.7, 1.3, 0.45]);
  anchor(root, ANCHOR_HEAD, [0, 1.387, 0]);
  return { root, height: 1.387, radius: 0.396, bindPose };
}
function bindPose(root: THREE.Group) {
  const find = (n: string) => root.getObjectByName(n)!;
  const body = find('slayer'),
    head = find('inquisitor'),
    arm = find('weapon'),
    off = find('gauntlet'),
    blade = find('oath'),
    aura = find('purge'),
    cape = find('mantle');
  const pose = ({ time, cast, strike, step = 0, empowered }: ModelPose) => {
    const wind = cast * (1 - strike),
      breath = Math.sin(time * 2.34);
    body.rotation.set(0.026 * breath + 0.173 * strike, -0.362 * wind + 0.324 * strike, 0.035 * step * Math.sin(time * 11));
    head.rotation.set(-0.094 - 0.07 * strike, -body.rotation.y + 0.104 * Math.sin(time), 0);
    arm.rotation.set(-0.22 - 1.41 * wind - 0.782 * strike, 0.089 * strike, -0.126 - 0.328 * wind + 0.493 * strike);
    blade.rotation.set(0.51 + 0.312 * wind + 1.91 * strike, 0, 0.074 - 0.272 * strike);
    off.rotation.x = 0.097 * breath + 0.38 * strike - 0.389 * wind;
    cape.rotation.x = 0.121 + 0.087 * breath + 0.3 * step;
    if (empowered !== undefined) aura.visible = empowered;
  };
  pose({ time: 0, dt: 0, cast: 0, strike: 0, windingUp: false, bloodied: false });
  return pose;
}
