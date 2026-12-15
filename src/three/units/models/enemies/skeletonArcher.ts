import * as THREE from 'three';
import { anchor, ANCHOR_HAND, ANCHOR_HEAD, geo, glow, group, mirrored, node, part, type ModelSpec } from '../kit';
import type { ModelPose } from '../types';
import { cloth, hardware, panel } from '../heroes/surfaces';
import { bone, joint } from './colossusBone';
import { BRASS, TAU, deathMask } from './relics';

const wine = '#812539',
  scarlet = '#c04446',
  leather = '#472931',
  ice = '#42e6ff';
export function skeletonArcher(color: string): ModelSpec {
  const root = new THREE.Group();
  mirrored((s) => {
    const knee = [s * 0.127, 0.249, 0.041 + s * 0.054] as const;
    bone(
      root,
      [
        [s * 0.087, 0.469, 0, 0.037],
        [s * 0.103, 0.36, 0.023, 0.025],
        [...knee, 0.041],
      ],
      { tint: color },
    );
    joint(root, [...knee], [0.046, 0.043, 0.044]);
    for (const d of [-1, 1])
      bone(
        root,
        [
          [...knee, 0.022],
          [s * 0.14 + d * 0.019, 0.142, s * 0.06, 0.014],
          [s * 0.155, 0.064, s * 0.066 - 0.028, 0.022],
        ],
        { tint: color },
      );
    joint(root, [s * 0.155, 0.04, s * 0.066], [0.046, 0.038, 0.072]);
    for (let i = -1; i <= 1; i++) joint(root, [s * 0.163 + i * 0.03, 0.019, 0.073 + s * 0.066], [0.017, 0.018, 0.052], color);
  });
  const body = node(root, 'ranger', [0, 0.45, 0]);
  for (let i = 0; i < 10; i++) joint(body, [0, i * 0.045, -0.037], [0.042, 0.031, 0.042], color);
  mirrored((s) => {
    joint(body, [s * 0.082, 0.01, 0], [0.072, 0.061, 0.06]);
    for (let i = 0; i < 4; i++) {
      const y = 0.303 - 0.047 * i,
        r = 0.139 - 0.009 * i;
      bone(
        body,
        [
          [0, y, -0.063, 0.015],
          [s * r, y, -0.009, 0.018],
          [s * r * 0.69, y - 0.025, 0.092, 0.016],
          [s * 0.009, y - 0.054, 0.119 - i * 0.009, 0.012],
        ],
        { rib: true, tint: color },
      );
    }
    joint(body, [s * 0.175, 0.346, 0], [0.053, 0.056, 0.055]);
  });
  cloth(body, geo.cyl(0.125, 0.155, 0.076, 14), leather, [0, 0.04, 0]);
  hardware(body, geo.torus(0.037, 0.009, TAU, 10), BRASS, [0, 0.04, 0.144]);
  cloth(
    body,
    geo.tube(
      [
        [-0.157, 0.394, -0.08],
        [-0.146, 0.342, 0.107],
        [0.013, 0.17, 0.127],
        [0.127, 0.064, 0.049],
      ],
      0.022,
      14,
      6,
    ),
    leather,
  );
  const cape = node(body, 'mantle', [0, 0.373, -0.097]);
  panel(
    cape,
    (u, v) => [
      (u - 0.5) * (0.4 + 0.192 * v),
      -v * (0.49 + 0.089 * Math.cos(17 * u) + 0.066 * Math.sin(34 * u)),
      -0.035 - v * 0.181 + 0.043 * Math.sin(u * 25),
    ],
    36,
    9,
    wine,
    (u) => 0.81 + 0.21 * Math.sin(u * 25),
  );
  const head = node(body, 'cowl', [0, 0.529, 0.035]);
  cloth(head, geo.sphere(0.18, 20, 14), wine, [0, 0.023, -0.087], undefined, [1.06, 1.11, 1.15]);
  const skull = group(head, [0, 0, 0.041]);
  skull.scale.setScalar(0.193);
  deathMask(skull, ice);
  mirrored((s) => {
    bone(
      head,
      [
        [0, 0.155, 0.179, 0.027],
        [s * 0.14, 0.106, 0.117, 0.045],
        [s * 0.169, -0.028, 0.047, 0.046],
        [s * 0.148, -0.169, 0.06, 0.038],
      ],
      { tint: scarlet },
    );
    bone(
      head,
      [
        [0, 0.14, 0.204, 0.008],
        [s * 0.137, 0.089, 0.158, 0.009],
        [s * 0.157, -0.075, 0.092, 0.009],
      ],
      { tint: BRASS },
    );
  });
  hardware(head, geo.octa(0.039), BRASS, [0, 0.146, 0.205], undefined, [0.61, 1.3, 0.44]);
  for (let i = 0; i < 2; i++)
    cloth(
      body,
      geo.torus(0.166 + i * 0.021, 0.044, TAU, 20),
      i ? wine : scarlet,
      [0, 0.398 - i * 0.043, 0],
      [1.51, 0, i ? 0.14 : -0.12],
    );
  const quiver = group(body, [-0.151, 0.27, -0.216], [0.065, 0, 0.51]);
  cloth(quiver, geo.cyl(0.081, 0.058, 0.36, 12), leather);
  for (const s of [-1, 1]) hardware(quiver, geo.cyl(0.083, 0.082, 0.031, 12), BRASS, [0, s * 0.156, 0]);
  for (let i = -1; i <= 1; i++) {
    const shaft = group(quiver, [i * 0.041, 0.242, 0.012 * i], [0, 0, -0.141 * i]);
    joint(shaft, [0, 0.03, 0], [0.009, 0.15, 0.009]);
    joint(shaft, [0, 0.128, 0], [0.026, 0.074, 0.021], scarlet);
  }
  const bow = node(body, 'weapon');
  hardware(bow, geo.cyl(0.027, 0.027, 0.179, 9), leather);
  mirrored((s) => {
    bone(
      bow,
      [
        [0, s * 0.078, 0, 0.035],
        [0, s * 0.181, 0.036, 0.038],
        [0, s * 0.343, -0.078, 0.024],
        [0, s * 0.452, -0.162, 0.014],
        [0, s * 0.511, -0.126, 0.003],
      ],
      { tint: color },
    );
    hardware(bow, geo.cyl(0.043, 0.043, 0.03, 8), BRASS, [0, s * 0.104, 0.012]);
    part(bow, geo.octa(0.033), glow(ice, 1.64), [0, s * 0.18, 0.073], undefined, [0.71, 1.8, 0.78]);
    const string = node(bow, 'cord' + s);
    joint(string, [0, 0.5, 0], [0.004, 0.52, 0.004], '#f8daaf');
    const upper = node(body, 'upper' + s),
      lower = node(body, 'lower' + s);
    bone(
      upper,
      [
        [0, 0, 0, 0.037],
        [0, 0.5, 0, 0.024],
        [0, 1, 0, 0.033],
      ],
      { tint: color },
    );
    for (const i of [-1, 1])
      bone(
        lower,
        [
          [0, 0, 0, 0.023],
          [i * 0.017, 0.45, 0, 0.016],
          [i * 0.011, 1, 0, 0.018],
        ],
        { tint: color },
      );
    joint(lower, [0, 0.68, 0], [0.046, 0.245, 0.043], leather);
  });
  const draw = node(bow, 'draw');
  for (const hand of [draw, bow]) for (let i = -1; i <= 1; i++) joint(hand, [0, i * 0.026, 0], [0.044, 0.015, 0.047], color);
  const arrow = node(draw, 'spiritArrow');
  joint(arrow, [0, 0, 0.265], [0.009, 0.009, 0.285], color);
  part(arrow, geo.octa(0.035), glow(ice, 1.64), [0, 0, 0.539], undefined, [1, 0.72, 2]);
  anchor(bow, ANCHOR_HAND, [0, 0.044, 0.073]);
  anchor(root, ANCHOR_HEAD, [0, 1.2, 0]);
  return { root, height: 1.2, radius: 0.32, bindPose };
}

function bindPose(root: THREE.Group) {
  const find = (n: string) => root.getObjectByName(n)!;
  const body = find('ranger'),
    head = find('cowl'),
    cape = find('mantle'),
    bow = find('weapon'),
    draw = find('draw'),
    arrow = find('spiritArrow');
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
    tip: new THREE.Vector3(0, s * 0.452, -0.162),
    shoulder: new THREE.Vector3(s * 0.175, 0.346, 0),
    elbow: new THREE.Vector3(),
  }));
  const pose = ({ time, step = 0, cast, strike, shotProgress }: ModelPose) => {
    const phase = shotProgress ?? 0,
      smooth = THREE.MathUtils.smoothstep;
    const aim = shotProgress === undefined ? Math.max(cast, strike) : smooth(phase, 0, 0.35) * (1 - smooth(phase, 0.53, 1));
    const release = smooth(phase, 0.35, 0.43) * (1 - smooth(phase, 0.61, 0.9));
    body.rotation.x = 0.02 * Math.sin(time * 2.1) + 0.12 * step;
    head.rotation.y = -0.19 * Math.sin(time) * (1 - aim);
    cape.rotation.x = 0.07 * Math.sin(time * 3) - 0.25 * step;
    bow.position.set(0.246 - 0.244 * aim, 0.152 + 0.185 * aim, 0.407 + 0.062 * aim);
    bow.rotation.set(0, 1.26 - 0.86 * aim, -0.42 * (1 - aim), 'ZXY');
    draw.position.set(0, 0.046, -0.262 - 0.091 * aim + 0.191 * release);
    arrow.visible = phase < 0.35;
    grip.copy(draw.position).applyQuaternion(bow.quaternion).add(bow.position);
    for (const { s, upper, lower, cord, tip, shoulder, elbow } of arms) {
      span(cord, draw.position, tip);
      if (s === 1) elbow.set(0.319 - 0.131 * aim, 0.205 + 0.122 * aim, 0.14 + 0.061 * aim);
      else elbow.set(-0.284 - 0.014 * aim, 0.176 + 0.19 * aim, 0.118 - 0.161 * aim);
      span(upper, shoulder, elbow);
      span(lower, elbow, s === 1 ? bow.position : grip);
    }
  };
  pose({ time: 0, dt: 0, cast: 0, strike: 0, windingUp: false, bloodied: false });
  return pose;
}
