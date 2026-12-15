import * as THREE from 'three';
import { anchor, ANCHOR_HAND, ANCHOR_HEAD, geo, glow, group, mirrored, node, part, type ModelSpec } from '../kit';
import type { ModelPose } from '../types';
import { cloth, hardware, panel, type Pattern } from '../heroes/surfaces';
import { bone, joint, BONE } from './colossusBone';
import { BRASS, TAU } from './relics';

const hide = '#45272a',
  iron = '#393342',
  mane = '#672623',
  gold = '#ffb74a';

function mask(body: THREE.Group, skin: string) {
  const head = node(body, 'brow', [0, 0.59, 0.185]);
  joint(head, [0, 0.05, 0], [0.242, 0.261, 0.226], skin);
  joint(head, [0, -0.112, 0.085], [0.196, 0.143, 0.178], skin);
  joint(head, [0, -0.113, 0.211], [0.149, 0.044, 0.057], hide);
  joint(head, [0, -0.155, 0.19], [0.144, 0.055, 0.077], '#914734');
  mirrored((s) => {
    bone(
      head,
      [
        [s * 0.17, 0.045, 0, 0.08],
        [s * 0.272, 0.073, 0.002, 0.049],
        [s * 0.335, 0.139, -0.037, 0.004],
      ],
      { tint: skin },
    );
    hardware(head, geo.torus(0.049, 0.011, TAU, 14), BRASS, [s * 0.254, 0.002, 0.021]);
    bone(
      head,
      [
        [s * 0.109, -0.155, 0.238, 0.04],
        [s * 0.136, -0.09, 0.273, 0.029],
        [s * 0.151, -0.018, 0.265, 0.002],
      ],
      { horn: true },
    );
    joint(head, [s * 0.107, 0.182, 0.153], [0.134, 0.066, 0.08], '#89432e', [0, s * 0.35, s * 0.36]);
    for (let i = 0; i < 3; i++)
      joint(head, [s * (0.122 + 0.023 * i), 0.01 - 0.022 * i, 0.193 - 0.019 * i], [0.043, 0.009, 0.012], BONE, [
        0,
        s * 0.64,
        s * 0.52,
      ]);
  });
  for (let i = 0; i < 6; i++)
    bone(
      head,
      [
        [0, 0.246 - 0.025 * i, 0.074 - 0.049 * i, 0.076],
        [0, 0.344 - 0.021 * i, 0.031 - 0.052 * i, 0.055],
        [0, 0.402 - 0.027 * i, -0.036 - 0.061 * i, 0.002],
      ],
      { tint: i % 2 ? mane : '#a3371e' },
    );
  const eye = node(head, 'burningEye', [0, 0.065, 0.21], [-0.15, 0, 0]);
  joint(eye, [0, 0, 0], [0.153, 0.132, 0.063], hide);
  joint(eye, [0, 0, 0.022], [0.124, 0.104, 0.066], BONE);
  part(eye, geo.sphere(0.082, 20, 12), glow('#ff850b', 1.65), [0, 0, 0.055], undefined, [1, 1, 0.59]);
  joint(eye, [0, 0, 0.102], [0.029, 0.065, 0.011], '#240f16');
  part(eye, geo.sphere(0.017), glow('#fff7ce'), [0.029, 0.029, 0.112]);
  const flare = node(eye, 'gaze', [0, 0, 0.127]);
  part(flare, geo.octa(0.1), glow(gold), undefined, undefined, [3.1, 0.19, 0.17]);
  part(flare, geo.torus(0.148, 0.008, TAU, 28), glow(gold));
}

function maul(hand: THREE.Group) {
  const club = node(hand, 'maul');
  cloth(club, geo.cyl(0.052, 0.041, 0.71, 10), hide, [0, 0.21, 0]);
  hardware(club, geo.octa(0.071), BRASS, [0, -0.155, 0]);
  for (const y of [-0.09, 0.105, 0.27, 0.34]) hardware(club, geo.cyl(0.063, 0.061, 0.034, 10), BRASS, [0, y, 0]);
  const rock = group(club, [0, 0.55, 0]);
  hardware(
    rock,
    geo.lathe(
      [
        [0.001, -0.223],
        [0.153, -0.195],
        [0.211, -0.117],
        [0.198, 0.136],
        [0.129, 0.21],
        [0.001, 0.223],
      ],
      8,
    ),
    iron,
  );
  for (const y of [-0.119, 0.115]) hardware(rock, geo.cyl(0.216, 0.218, 0.048, 8), '#a26c44', [0, y, 0]);
  for (let i = 0; i < 8; i++) {
    const facet = group(rock, undefined, [0, ((i + 0.5) * TAU) / 8, 0]);
    hardware(facet, geo.octa(0.073), '#716171', [0, 0, 0.19], undefined, [0.9, 1.44, 0.55]);
    part(facet, geo.octa(0.038), glow('#ff850b', 1.65), [0, 0, 0.226], undefined, [0.73, 1.68, 0.36]);
  }
  anchor(hand, ANCHOR_HAND, [0, 0, 0.06]);
}

export function cyclops(color: string): ModelSpec {
  const root = new THREE.Group();
  const body = node(root, 'chest', [0, 0.65, -0.045]);
  joint(body, [0, 0.25, 0], [0.391, 0.419, 0.29], color);
  joint(body, [0, 0.432, -0.075], [0.45, 0.251, 0.277], color);
  mask(body, color);
  mirrored((s) => {
    const leg = node(root, 'foot' + s, [s * 0.214, 0.48, 0]);
    bone(
      leg,
      [
        [0, 0, 0, 0.144],
        [s * 0.024, -0.2, 0.046, 0.113],
        [s * 0.046, -0.392, 0, 0.094],
      ],
      { tint: color },
    );
    joint(leg, [s * 0.046, -0.399, 0.058], [0.139, 0.081, 0.173], color);
    for (let i = -1; i <= 1; i++) joint(leg, [s * 0.046 + i * 0.074, -0.427, 0.188], [0.05, 0.053, 0.081], color);
    cloth(leg, geo.cyl(0.144, 0.118, 0.147, 11), hide, [s * 0.036, -0.293, 0.025]);
    hardware(leg, geo.cyl(0.15, 0.148, 0.03, 11), BRASS, [s * 0.036, -0.238, 0.031]);
    joint(body, [s * 0.19, 0.351, 0.157], [0.23, 0.151, 0.157], color);
    const arm = node(body, s < 0 ? 'weapon' : 'fist', [s * 0.445, 0.403, 0]);
    joint(arm, [0, 0, 0], [0.209, 0.211, 0.218], color);
    bone(
      arm,
      [
        [0, 0, 0, 0.173],
        [0, -0.283, 0.017, 0.125],
        [-s * 0.04, -0.46, 0.16, 0.12],
        [-s * 0.097, -0.561, 0.279, 0.104],
      ],
      { tint: color },
    );
    const cuff = group(arm, [-s * 0.058, -0.472, 0.177], [-0.81, 0, -s * 0.31]);
    cloth(cuff, geo.cyl(0.157, 0.126, 0.18, 12), iron);
    for (const y of [-0.08, 0.08])
      hardware(cuff, geo.cyl(0.154 + y * 0.2, 0.154 + y * 0.2, 0.031, 12), BRASS, [0, y, 0]);
    const hand = group(arm, [-s * 0.102, -0.576, 0.302]);
    joint(hand, [0, 0, 0], [0.134, 0.124, 0.117], color);
    for (let i = -1; i <= 1; i++) joint(hand, [0, i * 0.058, 0.086], [0.097, 0.038, 0.055], color);
    joint(hand, [-s * 0.09, 0.044, 0.073], [0.047, 0.075, 0.059], '#a36145');
    if (s < 0) maul(hand);
  });
  // A shaggy mantle over one shoulder and a tooth necklace.
  joint(body, [0.419, 0.487, 0], [0.274, 0.229, 0.259], hide);
  for (let i = 0; i < 14; i++) {
    const a = (i * TAU) / 14,
      x = Math.sin(a),
      z = Math.cos(a);
    bone(
      body,
      [
        [0.42 + 0.119 * x, 0.61, 0.128 * z, 0.088],
        [0.42 + 0.217 * x, 0.521, 0.213 * z, 0.081],
        [0.42 + 0.295 * x, 0.345 + 0.043 * Math.sin(5 * a), 0.268 * z, 0.003],
      ],
      { tint: i % 2 ? '#613630' : hide },
    );
  }
  for (let i = -3; i <= 3; i++) {
    const x = 0.081 * i,
      y = 0.243 + 0.013 * i * i;
    hardware(body, geo.sphere(0.03), BRASS, [x, y, 0.326]);
    bone(
      body,
      [
        [x, y, 0.325, 0.032],
        [x, y - 0.058, 0.347, 0.022],
        [x * 0.92, y - 0.126 + 0.021 * Math.abs(i), 0.334, 0.002],
      ],
      { horn: true },
    );
  }
  for (let i = 0; i < 14; i++) {
    const flap = group(root, [0, 0.638, 0], [0, (i * TAU) / 14, 0]);
    const cut: Pattern = (u, v) => [
      (u - 0.5) * 0.161,
      -v * (0.284 - 0.09 * Math.abs(u - 0.5) - 0.06 * (i % 2)),
      0.302 + 0.062 * v + 0.012 * Math.sin(u * Math.PI),
    ];
    panel(flap, cut, 6, 5, i % 2 ? hide : mane, (u) => 0.72 + 0.33 * Math.sin(u * Math.PI));
  }
  cloth(root, geo.cyl(0.34, 0.348, 0.11, 16), iron, [0, 0.631, 0]);
  hardware(root, geo.torus(0.074, 0.022, TAU, 10), BRASS, [0, 0.63, 0.359]);
  part(root, geo.octa(0.057), glow('#ff850b', 1.65), [0, 0.63, 0.37]);
  anchor(root, ANCHOR_HEAD, [0, 1.65, 0]);
  return { root, height: 1.65, radius: 0.56, bindPose };
}

function bindPose(root: THREE.Group) {
  const find = (name: string) => root.getObjectByName(name)!;
  const body = find('chest'),
    head = find('brow'),
    eye = find('burningEye'),
    flare = find('gaze'),
    arm = find('weapon'),
    club = find('maul'),
    fist = find('fist'),
    foot = find('foot1'),
    other = find('foot-1');
  const pose = ({ time, step = 0, abilityId, cast, strike }: ModelPose) => {
    const breath = Math.sin(2 * time),
      walk = Math.sin(8 * time) * step;
    const gaze = abilityId === 'e_cyclops_gaze' ? cast : 0,
      stomp = abilityId === 'e_tremor_stomp' ? cast * (1 - strike) : 0;
    const sweep = abilityId !== 'e_tremor_stomp' && abilityId !== 'e_cyclops_gaze';
    const wind = sweep ? cast * (1 - strike) : 0,
      hit = sweep ? strike : 0;
    body.rotation.set(
      0.103 + 0.022 * breath + 0.15 * strike - 0.095 * wind,
      -0.37 * wind + 0.57 * hit,
      0.066 * walk + 0.104 * stomp,
    );
    head.rotation.set(-0.24 - 0.06 * breath + 0.119 * gaze, -0.63 * body.rotation.y, 0.042 * breath);
    eye.scale.setScalar(1 + 0.24 * gaze);
    flare.visible = gaze > 0;
    flare.scale.setScalar(gaze);
    foot.position.y = 0.48 + 0.24 * stomp + 0.108 * Math.max(0, walk);
    other.position.y = 0.48 + 0.108 * Math.max(0, -walk);
    arm.rotation.set(-0.44 - 0.12 * walk - 0.95 * wind - 0.65 * hit, 0, -0.29 - 0.28 * wind);
    club.rotation.set(0.87 + wind * 1.08 + hit * 1.79, 0, 0.47 - 0.66 * hit);
    fist.rotation.set(-0.13 + 0.13 * walk - 0.45 * stomp, 0, 0.267);
  };
  pose({ time: 0, dt: 0, cast: 0, strike: 0, windingUp: false, bloodied: false });
  return pose;
}
