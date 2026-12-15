import * as THREE from 'three';
import { anchor, ANCHOR_HAND, ANCHOR_HEAD, geo, glow, group, mirrored, node, part, type ModelSpec } from '../kit';
import type { ModelPose } from '../types';
import { cloth, hardware, panel, piping, type Pattern } from '../heroes/surfaces';

import { TAU } from './relics';

const blue = '#4146b8',
  night = '#1b214c',
  gold = '#ffce78',
  ice = '#5afcff';

function diadem(body: THREE.Group, color: string) {
  const head = node(body, 'diadem', [0, 0.499, 0.005]);
  hardware(head, geo.sphere(0.147, 16, 12), night, undefined, undefined, [1, 1.21, 1]);
  const halo = node(head, 'zodiac', [0, 0.075, -0.146]);
  hardware(halo, geo.torus(0.254, 0.014, TAU, 36), gold);
  for (let i = 0; i < 12; i++) {
    const a = (i * TAU) / 12;
    part(
      halo,
      geo.octa(0.026),
      glow(ice, 1.75),
      [0.254 * Math.sin(a), 0.254 * Math.cos(a), 0],
      [0, 0, -a],
      [0.57, i % 3 ? 1.08 : 2.14, 0.56],
    );
  }
  mirrored((s) => {
    const wing: Pattern = (u, v) => [
      s * (0.032 + 0.124 * u + 0.067 * v),
      0.014 - 0.136 * u + v * (0.158 + 0.216 * u),
      0.162 - 0.072 * u - 0.133 * v * v,
    ];
    panel(head, wing, 10, 8, color, (u) => 1 - 0.29 * u, true);
    piping(head, (t) => wing(1, t), gold, 0.012);
    piping(head, (t) => wing(t, 0), gold, 0.012);
    part(
      head,
      geo.octa(0.043),
      glow(ice, 1.75),
      [s * 0.061, -0.056, 0.157],
      [0, s * 0.27, s * 0.237],
      [1.02, 0.41, 0.42],
    );
  });
  hardware(head, geo.octa(0.061), gold, [0, 0.071, 0.151], undefined, [1, 2.51, 0.56]);
  part(head, geo.octa(0.041), glow(ice, 1.75), [0, 0.069, 0.184], undefined, [0.76, 1.67, 0.44]);
}

function crescent(body: THREE.Group, color: string) {
  const bow = node(body, 'weapon');
  hardware(bow, geo.cyl(0.024, 0.024, 0.212, 10), gold);
  mirrored((s) => {
    const limb: Pattern = (u, v) => [
      0.008 * Math.sin(u * Math.PI),
      s * (0.077 + 0.404 * v),
      0.146 * Math.sin(v * 3.46) - 0.143 * v + 0.1 * (u - 0.5) * Math.sin(Math.PI * v),
    ];
    panel(bow, limb, 6, 24, blue, (u) => 0.53 + 0.64 * u, true);
    for (const u of [0, 1]) piping(bow, (t) => limb(u, t), color, 0.014, 26);
    hardware(bow, geo.octa(0.044), gold, [0, s * 0.113, 0.024], undefined, [1, 1.67, 1]);
    part(bow, geo.octa(0.046), glow(ice, 1.75), [0, s * 0.29, 0.067], [s * -0.47, 0, 0], [0.73, 2.25, 0.82]);
    const cord = node(bow, 'cord' + s);
    part(cord, geo.cyl(0.005, 0.005, 1, 5), glow(ice, 1.75), [0, 0.5, 0]);
    const upper = node(body, 'upper' + s),
      lower = node(body, 'lower' + s);
    hardware(upper, geo.cyl(0.052, 0.067, 1, 10), night, [0, 0.5, 0]);
    hardware(upper, geo.sphere(0.067, 10, 6), blue, [0, 0.918, 0], undefined, [1, 0.26, 1]);
    hardware(lower, geo.cyl(0.044, 0.074, 1, 10), color, [0, 0.5, 0]);
    for (const y of [0.165, 0.799])
      hardware(lower, geo.cyl(0.081 - 0.03 * y, 0.081 - 0.03 * y, 0.105, 10), gold, [0, y, 0]);
    hardware(lower, geo.sphere(0.064, 10, 6), night, [0, 1, 0], undefined, [1, 0.275, 1]);
  });
  const draw = node(bow, 'draw');
  const arrow = node(draw, 'starlight');
  part(arrow, geo.cyl(0.012, 0.012, 0.657, 8), glow(ice, 1.75), [0, 0, 0.326], [1.57, 0, 0]);
  part(arrow, geo.octa(0.053), glow(color, 1.61), [0, 0, 0.655], undefined, [1, 1, 2]);
  anchor(bow, ANCHOR_HAND, [0, 0.069, 0.267]);
}

export function starshardArcher(color: string): ModelSpec {
  const root = new THREE.Group(),
    body = node(root, 'sentinel', [0, 0.614, 0]);
  cloth(
    body,
    geo.lathe(
      [
        [0.002, -0.274],
        [0.153, -0.168],
        [0.122, 0.064],
        [0.207, 0.296],
        [0.119, 0.36],
        [0.001, 0.36],
      ],
      16,
    ),
    night,
  );
  const train = node(body, 'comet');
  for (let i = 0; i < 10; i++) {
    const fold = group(train, undefined, [0, (i * TAU) / 10, 0]);
    const strip: Pattern = (u, v) => [
      (u - 0.5) * (0.118 + 0.067 * v),
      0.076 - v * (0.465 + 0.092 * Math.sin(Math.PI * u) - 0.094 * (i % 2)),
      0.126 + 0.152 * v * v + 0.019 * Math.sin(Math.PI * u),
    ];
    panel(fold, strip, 10, 10, i % 2 ? night : blue, (u) => 0.65 + 0.38 * Math.sin(Math.PI * u));
    piping(fold, (u) => strip(u, 1), i % 2 ? gold : color, 0.011);
    hardware(fold, geo.octa(0.032), color, strip(0.5, 0.813), undefined, [0.72, 1.96, 0.51]);
  }
  hardware(body, geo.cyl(0.155, 0.165, 0.062, 16), gold, [0, 0.05, 0]);
  mirrored((s) => {
    hardware(body, geo.sphere(0.124, 12, 8), color, [s * 0.196, 0.294, 0], undefined, [1, 0.7, 1.17]);
    for (let i = 0; i < 3; i++)
      hardware(
        body,
        geo.octa(0.063),
        i === 1 ? blue : color,
        [s * (0.243 + 0.043 * i), 0.364 - i * 0.041, -0.053],
        [-0.56, 0, -s * 0.84],
        [1, 2.197, 0.63],
      );
    piping(body, (t) => [s * 0.185 * t, 0.115 + 0.186 * t, 0.172 + 0.042 * Math.sin(4 * t)], gold, 0.014);
  });
  hardware(body, geo.octa(0.081), color, [0, 0.241, 0.194], undefined, [1, 1.51, 0.51]);
  part(body, geo.octa(0.052), glow(ice, 1.75), [0, 0.241, 0.229], undefined, [0.77, 1.52, 0.43]);
  diadem(body, color);
  crescent(body, color);
  anchor(root, ANCHOR_HEAD, [0, 1.48, 0]);
  return { root, height: 1.48, radius: 0.36, bindPose };
}

function bindPose(root: THREE.Group) {
  const find = (s: string) => root.getObjectByName(s)!;
  const body = find('sentinel'),
    head = find('diadem'),
    halo = find('zodiac'),
    train = find('comet'),
    bow = find('weapon'),
    draw = find('draw'),
    arrow = find('starlight');
  const up = new THREE.Vector3(0, 1, 0),
    dir = new THREE.Vector3(),
    grip = new THREE.Vector3();
  function span(link: THREE.Object3D, a: THREE.Vector3, b: THREE.Vector3) {
    link.position.copy(a);
    dir.subVectors(b, a);
    link.scale.y = dir.length();
    link.quaternion.setFromUnitVectors(up, dir.normalize());
  }
  const arms = [-1, 1].map((s) => ({
    s,
    upper: find('upper' + s),
    lower: find('lower' + s),
    cord: find('cord' + s),
    tip: new THREE.Vector3(0, s * 0.481, -0.189),
    shoulder: new THREE.Vector3(s * 0.196, 0.277, 0),
    elbow: new THREE.Vector3(),
  }));
  const pose = ({ time, cast, strike, step = 0, shotProgress }: ModelPose) => {
    const smooth = THREE.MathUtils.smoothstep,
      p = shotProgress ?? 0;
    const aim = shotProgress === undefined ? Math.max(cast, strike) : smooth(p, 0, 0.35) * (1 - smooth(p, 0.53, 1));
    const release = smooth(p, 0.35, 0.43) * (1 - smooth(p, 0.61, 0.9));
    body.rotation.x = 0.028 * Math.sin(time * 2);
    head.rotation.set(-0.133, -0.12 * (1 - aim), 0.05 * Math.sin(time));
    train.rotation.set(0.09 + 0.32 * step, 0.107 * Math.sin(2 * time), 0);
    halo.rotation.z = time * 0.37 + aim * 0.78;
    bow.position.set(0.221 - 0.186 * aim, 0.109 + 0.208 * aim, 0.443 + 0.103 * aim);
    bow.rotation.set(0, 0.89 * (1 - aim), -0.48 * (1 - aim), 'ZXY');
    draw.position.set(0, 0.069, -0.296 - 0.103 * aim + 0.201 * release);
    arrow.visible = p < 0.35;
    grip.copy(draw.position).applyQuaternion(bow.quaternion).add(bow.position);
    for (const { s, upper, lower, cord, tip, shoulder, elbow } of arms) {
      span(cord, draw.position, tip);
      elbow.set(s * (0.304 - 0.105 * aim), 0.088 + 0.208 * aim, s > 0 ? 0.222 : 0.117 - 0.21 * aim);
      span(upper, shoulder, elbow);
      span(lower, elbow, s > 0 ? bow.position : grip);
    }
  };
  pose({ time: 0, dt: 0, cast: 0, strike: 0, windingUp: false, bloodied: false });
  return pose;
}
