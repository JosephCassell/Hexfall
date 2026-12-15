import * as THREE from 'three';
import { anchor, ANCHOR_HAND, ANCHOR_HEAD, geo, glow, group, mirrored, node, part, type ModelSpec } from '../kit';
import type { ModelPose } from '../types';
import { cloth, hardware, panel, piping, type Pattern } from '../heroes/surfaces';
import { bone, joint } from './colossusBone';
import { TAU } from './relics';

const shell = '#302044',
  veil = '#582292',
  ivory = '#f7dbbe',
  light = '#ff45ba';

function mask(body: THREE.Group, color: string) {
  const head = node(body, 'mask', [0, 0.487, 0.125]);
  cloth(head, geo.sphere(0.207, 16, 12), veil, [0, 0.014, -0.021], undefined, [1, 1.06, 1.19]);
  joint(head, [0, 0, 0.109], [0.186, 0.185, 0.122], '#120d22');
  hardware(head, geo.torus(0.181, 0.016, TAU, 20), color, [0, 0, 0.122]);
  mirrored((s) => {
    bone(
      head,
      [
        [s * 0.104, 0.115, -0.008, 0.078],
        [s * 0.171, 0.203, -0.048, 0.052],
        [s * 0.21, 0.288, -0.144, 0.001],
      ],
      { tint: shell },
    );
    hardware(head, geo.octa(0.069), color, [s * 0.163, 0.177, 0.009], [-0.51, 0, -s * 0.46], [0.54, 1.34, 0.45]);
    const brow: Pattern = (u, v) => [
      s * (0.012 + 0.148 * u),
      0.022 + 0.078 * u + v * (0.123 - 0.089 * u),
      0.235 - 0.065 * u * u - 0.04 * v,
    ];
    panel(head, brow, 10, 4, ivory, (_u, v) => 1 - 0.27 * v, true);
    part(
      head,
      geo.octa(0.056),
      glow(light, 2),
      [s * 0.081, 0.009, 0.214],
      [0, s * 0.36, s * 0.41],
      [1.14, 0.345, 0.32],
    );
    bone(
      head,
      [
        [s * 0.126, -0.034, 0.181, 0.044],
        [s * 0.092, -0.091, 0.206, 0.035],
        [s * 0.046, -0.191, 0.222, 0.002],
      ],
      { horn: true, tint: ivory },
    );
    for (let i = 0; i < 3; i++)
      part(
        head,
        geo.octa(0.023),
        glow(light, 2),
        [s * (0.039 + 0.028 * i), -0.082 + 0.008 * i, 0.224 - 0.012 * i],
        [0, 0, -s * 0.45],
        [0.22, 1.11, 0.34],
      );
  });
  hardware(head, geo.octa(0.056), shell, [0, 0.076, 0.223], undefined, [0.88, 2.18, 0.43]);
  part(head, geo.octa(0.031), glow(light, 2), [0, 0.093, 0.244], undefined, [0.74, 1.68, 0.37]);
}

function talon(body: THREE.Group, s: number, color: string) {
  const arm = node(body, s < 0 ? 'weapon' : 'claw', [s * 0.248, 0.327, 0.008]);
  bone(
    arm,
    [
      [0, 0, 0, 0.102],
      [s * 0.108, -0.219, -0.064, 0.066],
      [s * 0.13, -0.311, 0.085, 0.083],
      [s * 0.113, -0.394, 0.206, 0.046],
    ],
    { tint: shell },
  );
  hardware(arm, geo.sphere(0.127, 10, 7), shell, undefined, undefined, [1, 1.22, 1]);
  for (let i = 0; i < 3; i++)
    hardware(
      arm,
      geo.octa(0.065),
      i === 1 ? color : veil,
      [s * (0.051 + i * 0.04), 0.106 - 0.041 * i, -0.029],
      [-0.56, 0, -s * (0.46 + i * 0.25)],
      [1, 2.54, 0.8],
    );
  const blade = group(arm, [s * 0.116, -0.362, 0.18], [-0.63, s * 0.184, 0]);
  hardware(blade, geo.cyl(0.092, 0.066, 0.146, 10), veil, [0, 0.058, 0]);
  hardware(blade, geo.cyl(0.09, 0.096, 0.032, 10), ivory, [0, 0.112, 0]);
  joint(blade, [0, -0.036, 0.039], [0.067, 0.081, 0.079], shell);
  const edge: Pattern = (u, v) => [
    s * (0.039 + 0.092 * Math.sin(Math.PI * v) + 0.106 * u * (1 - v) - 0.11 * v * v),
    0.102 - 0.374 * v - 0.067 * u * (1 - v),
    0.043 + 0.326 * v,
  ];
  panel(blade, edge, 6, 18, color, (u) => 0.52 + 0.67 * u, true);
  piping(blade, (t) => edge(0, t), ivory, 0.013);
  part(
    blade,
    geo.tube(
      Array.from({ length: 17 }, (_, i) => edge(1, i / 16)),
      0.014,
      16,
      5,
    ),
    glow(light, 2),
  );
  if (s < 0) {
    anchor(blade, ANCHOR_HAND, [0, -0.13, 0.247]);
    const tear = node(blade, 'rift', [0, -0.121, 0.267]);
    part(tear, geo.torus(0.123, 0.012, TAU, 6), glow(light, 2), undefined, undefined, [0.73, 1.74, 1]);
  }
}

export function riftStalker(color: string): ModelSpec {
  const root = new THREE.Group(),
    body = node(root, 'spine', [0, 0.431, -0.125]);
  joint(body, [0, 0.176, 0], [0.196, 0.286, 0.163], shell);
  joint(body, [0, 0.32, -0.032], [0.268, 0.161, 0.189], shell);
  mask(body, color);
  for (let i = 0; i < 3; i++)
    cloth(
      body,
      geo.torus(0.183, 0.042, TAU, 18),
      i === 1 ? color : veil,
      [0, 0.324 + i * 0.032, 0.034],
      [1.32, 0, 0.127 * (i - 1)],
      [1.21, 1, 1],
    );
  mirrored((s) => {
    const leg = node(root, 'stride' + s, [s * 0.147, 0.433, -0.084]);
    bone(
      leg,
      [
        [0, 0, 0, 0.115],
        [s * 0.084, -0.161, 0.163, 0.096],
        [s * 0.128, -0.286, -0.044, 0.059],
        [s * 0.14, -0.367, 0.048, 0.057],
      ],
      { tint: shell },
    );
    hardware(leg, geo.octa(0.096), veil, [s * 0.084, -0.156, 0.22], [0.2, 0, 0], [1, 1.33, 0.77]);
    hardware(leg, geo.octa(0.044), color, [s * 0.084, -0.156, 0.289]);
    joint(leg, [s * 0.142, -0.369, 0.111], [0.089, 0.064, 0.127], shell);
    for (let i = -1; i <= 1; i++)
      hardware(leg, geo.octa(0.033), ivory, [s * 0.142 + 0.049 * i, -0.398, 0.211], [0.21, 0, 0], [1, 0.76, 2.07]);
    talon(body, s, color);
    for (let i = 0; i < 3; i++)
      piping(
        body,
        (t) => [s * t * (0.177 + 0.015 * i), 0.068 + i * 0.062 + 0.081 * t, 0.164 - 0.088 * t * t],
        i === 1 ? color : veil,
        0.019,
      );
    const tail = node(body, 'streamer' + s, [s * 0.086, 0.357, -0.13]);
    const strip: Pattern = (u, v) => [
      s * (0.17 * v + 0.091 * Math.sin(5 * v)) + (u - 0.5) * 0.132 * (1 - v * v),
      -0.436 * v + 0.041 * Math.cos(v * 6 + u * 3),
      -0.432 * v,
    ];
    panel(tail, strip, 6, 18, veil, (u) => 0.66 + 0.37 * u);
    piping(tail, (t) => strip(1, t), color, 0.008);
  });
  anchor(root, ANCHOR_HEAD, [0, 1.22, 0]);
  return { root, height: 1.22, radius: 0.35, bindPose };
}

function bindPose(root: THREE.Group) {
  const find = (s: string) => root.getObjectByName(s)!;
  const body = find('spine'),
    head = find('mask'),
    tear = find('rift');
  const sides = [-1, 1].map((s) => ({
    s,
    leg: find('stride' + s),
    arm: find(s < 0 ? 'weapon' : 'claw'),
    tail: find('streamer' + s),
  }));
  const pose = ({ time, cast, strike, abilityId, step = 0, blink = 0 }: ModelPose) => {
    const sway = Math.sin(time * 2.81),
      walk = step * Math.sin(time * 12);
    const phase = abilityId === 'e_rift_bolt' ? Math.max(cast, strike) : blink;
    const hit = abilityId === 'e_rift_bolt' ? 0 : strike,
      wind = cast * (1 - strike);
    body.rotation.set(0.402 + 0.036 * sway + 0.16 * hit - 0.21 * wind, -0.35 * wind + 0.62 * hit, 0.067 * walk);
    head.rotation.set(-body.rotation.x - 0.198, -body.rotation.y * 0.72, 0.092 * sway);
    tear.visible = phase > 0;
    tear.scale.setScalar(phase);
    for (const { s, leg, arm, tail } of sides) {
      leg.position.y = 0.433 + 0.103 * Math.max(0, s * walk);
      arm.rotation.set(
        -0.39 + 0.15 * s - 0.16 * s * walk - (s < 0 ? 0.92 : 0.39) * wind - (s < 0 ? 1.23 : -0.39) * hit,
        s < 0 ? 0.41 * hit : 0,
        s * (0.21 + 0.42 * wind),
      );
      tail.rotation.x = -0.65 + 0.14 * Math.sin(3 * time + s) - 0.43 * step - 0.3 * hit;
    }
  };
  pose({ time: 0, dt: 0, cast: 0, strike: 0, windingUp: false, bloodied: false });
  return pose;
}
