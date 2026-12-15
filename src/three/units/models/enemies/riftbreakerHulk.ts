import * as THREE from 'three';
import { anchor, ANCHOR_HAND, ANCHOR_HEAD, geo, glow, group, mirrored, node, part, type ModelSpec } from '../kit';
import type { ModelPose } from '../types';
import { hardware } from '../heroes/surfaces';
import { bone, joint } from './colossusBone';
import { TAU } from './relics';

const rock = '#352749',
  granite = '#65517a',
  iron = '#261b35',
  gold = '#da9252',
  rift = '#c255ff';

function crusher(body: THREE.Group, s: number, upper: boolean, color: string) {
  const arm = node(body, upper ? (s < 0 ? 'weapon' : 'hammer') : 'lower' + s, [
    s * (upper ? 0.423 : 0.318),
    upper ? 0.463 : 0.176,
    upper ? -0.069 : 0.116,
  ]);
  if (!upper) arm.scale.setScalar(0.76);
  joint(arm, [0, 0, 0], [0.221, 0.21, 0.219], rock);
  bone(
    arm,
    [
      [0, 0, 0, 0.149],
      [s * 0.091, -0.278, 0.038, 0.116],
      [s * 0.068, -0.439, 0.164, 0.149],
    ],
    { tint: rock },
  );
  for (let i = 0; i < 3; i++) {
    const angle = s * (0.21 + i * 0.486);
    hardware(
      arm,
      geo.octa(0.121),
      i === 1 ? granite : iron,
      [s * (0.039 + 0.074 * i), 0.155 - 0.032 * i, 0.053],
      [0.42, 0, -angle],
      [0.89, 1.774, 0.94],
    );
    part(
      arm,
      geo.octa(0.047),
      glow(color, 1.94),
      [s * (0.06 + 0.074 * i), 0.176 - 0.032 * i, 0.132],
      [0.46, 0, -angle],
      [0.68, 2.04, 0.42],
    );
  }
  const fist = group(arm, [s * 0.068, -0.462, 0.182], [-0.67, 0, 0]);
  hardware(fist, geo.cyl(0.185, 0.157, 0.226, 8), granite, [0, 0.059, 0]);
  for (const y of [-0.044, 0.151]) hardware(fist, geo.cyl(0.185, 0.19, 0.039, 8), gold, [0, y, 0]);
  for (let i = 0; i < 8; i++) {
    const panel = group(fist, undefined, [0, ((i + 0.5) * TAU) / 8, 0]);
    hardware(panel, geo.box(0.121, 0.163, 0.044), iron, [0, 0.057, 0.161]);
    part(panel, geo.octa(0.034), glow(color, 1.94), [0, 0.057, 0.187], undefined, [1, 2.236, 0.46]);
  }
  joint(fist, [0, -0.139, 0], [0.179, 0.148, 0.153], rock);
  for (let i = -1; i <= 1; i++)
    hardware(fist, geo.cyl(0.062, 0.053, 0.149, 6), granite, [i * 0.103, -0.195, 0.083], [0.39, 0, 0]);
  hardware(fist, geo.octa(0.084), granite, [-s * 0.117, -0.11, 0.118], [0, 0, -s * 0.639], [0.92, 1.47, 0.82]);
  if (upper && s < 0) anchor(fist, ANCHOR_HAND, [0, -0.236, 0.094]);
}

function face(body: THREE.Group, color: string) {
  const head = node(body, 'crag', [0, 0.585, 0.177]);
  joint(head, [0, 0.036, 0], [0.217, 0.213, 0.205], rock);
  hardware(head, geo.cyl(0.157, 0.118, 0.149, 8), granite, [0, -0.093, 0.103]);
  hardware(head, geo.box(0.217, 0.058, 0.051), iron, [0, -0.062, 0.218]);
  mirrored((s) => {
    hardware(head, geo.octa(0.122), granite, [s * 0.113, 0.102, 0.137], [0, s * 0.399, s * 0.367], [1.179, 0.62, 0.72]);
    part(
      head,
      geo.octa(0.067),
      glow(rift, 1.97),
      [s * 0.087, 0.041, 0.192],
      [0, s * 0.41, s * 0.327],
      [1.13, 0.39, 0.48],
    );
    bone(
      head,
      [
        [s * 0.119, -0.133, 0.191, 0.047],
        [s * 0.149, -0.061, 0.236, 0.029],
        [s * 0.164, 0.016, 0.223, 0.001],
      ],
      { tint: '#f3d1a5', horn: true },
    );
    bone(
      head,
      [
        [s * 0.156, 0.099, 0, 0.086],
        [s * 0.263, 0.159, -0.04, 0.063],
        [s * 0.306, 0.254, -0.102, 0.041],
        [s * 0.287, 0.336, -0.144, 0.002],
      ],
      { tint: granite, horn: true },
    );
    hardware(head, geo.cyl(0.071, 0.076, 0.041, 8), gold, [s * 0.264, 0.168, -0.043], [-0.488, 0, -s * 0.536]);
  });
  hardware(head, geo.octa(0.09), iron, [0, 0.157, 0.149], undefined, [0.8, 1.31, 0.544]);
  part(head, geo.octa(0.049), glow(color, 1.94), [0, 0.154, 0.191], undefined, [0.74, 1.5, 0.48]);
}

export function riftbreakerHulk(color: string): ModelSpec {
  const root = new THREE.Group(),
    body = node(root, 'mass', [0, 0.631, -0.063]);
  joint(body, [0, 0.209, 0], [0.363, 0.409, 0.268], rock);
  joint(body, [0, 0.467, -0.095], [0.469, 0.267, 0.286], rock);
  face(body, color);
  mirrored((s) => {
    const leg = node(root, 'leg' + s, [s * 0.191, 0.575, 0]);
    bone(
      leg,
      [
        [0, 0, 0, 0.173],
        [s * 0.071, -0.269, 0.072, 0.146],
        [s * 0.11, -0.483, 0, 0.122],
      ],
      { tint: rock },
    );
    hardware(leg, geo.cyl(0.158, 0.131, 0.221, 9), iron, [s * 0.094, -0.364, 0.047], [0.238, 0, 0]);
    hardware(leg, geo.octa(0.154), granite, [s * 0.073, -0.263, 0.146], undefined, [1, 1.07, 0.68]);
    hardware(leg, geo.octa(0.068), gold, [s * 0.073, -0.259, 0.229], undefined, [0.81, 1.19, 0.51]);
    hardware(leg, geo.cyl(0.144, 0.167, 0.144, 9), rock, [s * 0.108, -0.503, 0.052], undefined, [1, 1, 1.383]);
    for (let i = -1; i <= 1; i++)
      hardware(leg, geo.octa(0.074), granite, [s * 0.11 + i * 0.091, -0.509, 0.216], undefined, [0.88, 0.891, 1.347]);
    joint(body, [s * 0.182, 0.375, 0.138], [0.222, 0.163, 0.162], granite);
    for (let i = 0; i < 3; i++) {
      const y = 0.086 + 0.073 * i;
      part(
        body,
        geo.tube(
          [
            [s * 0.046, y, 0.279],
            [s * 0.152, y + 0.073, 0.253],
            [s * 0.219, y + 0.054, 0.236],
            [s * 0.311, y + 0.131, 0.194],
          ],
          0.013,
          9,
          5,
        ),
        glow(color, 1.94),
      );
    }
    crusher(body, s, true, color);
    crusher(body, s, false, color);
  });
  hardware(body, geo.octa(0.135), iron, [0, 0.269, 0.247], undefined, [1, 1.521, 0.679]);
  part(body, geo.octa(0.093), glow(rift, 1.97), [0, 0.273, 0.314], undefined, [0.86, 1.52, 0.59]);
  hardware(root, geo.cyl(0.325, 0.346, 0.133, 12), iron, [0, 0.583, 0]);
  for (const y of [0.526, 0.647]) hardware(root, geo.torus(0.332, 0.018, TAU, 12), gold, [0, y, 0], [1.57, 0, 0]);
  hardware(root, geo.octa(0.112), gold, [0, 0.574, 0.331], undefined, [1, 1.38, 0.47]);
  const quake = node(root, 'tremor', [0, 0.016, 0]);
  part(quake, geo.torus(0.74, 0.018, TAU, 16), glow(rift, 1.97), undefined, [1.57, 0, 0]);
  anchor(root, ANCHOR_HEAD, [0, 1.62, 0]);
  return { root, height: 1.62, radius: 0.52, bindPose };
}

function bindPose(root: THREE.Group) {
  const find = (s: string) => root.getObjectByName(s)!;
  const body = find('mass'),
    head = find('crag'),
    ring = find('tremor');
  const sides = [-1, 1].map((s) => ({
    s,
    leg: find('leg' + s),
    upper: find(s < 0 ? 'weapon' : 'hammer'),
    lower: find('lower' + s),
  }));
  const pose = ({ time, cast, strike, step = 0, abilityId }: ModelPose) => {
    const walk = step * Math.sin(8 * time),
      breath = Math.sin(2.19 * time);
    const quake = abilityId === 'e_rift_quake',
      wind = cast * (1 - strike),
      hit = quake ? 0 : strike;
    body.rotation.set(
      0.17 + 0.026 * breath - 0.204 * wind + 0.214 * strike,
      quake ? 0 : -0.353 * wind + 0.52 * hit,
      0.052 * walk,
    );
    head.rotation.set(-body.rotation.x - 0.222, -0.736 * body.rotation.y, 0.024 * breath);
    ring.visible = quake && cast + strike > 0;
    ring.scale.setScalar(0.52 + 0.45 * Math.max(cast, strike));
    for (const { s, leg, upper, lower } of sides) {
      leg.position.y = 0.575 + 0.116 * Math.max(0, s * walk);
      upper.rotation.set(
        -0.82 + 0.142 * s * walk - (quake || s < 0 ? 1.32 : 0.25) * wind - (s < 0 ? 0.722 : -0.16) * hit,
        0,
        s * (0.361 + 0.36 * wind - 0.26 * hit),
      );
      lower.rotation.set(-0.536 - 0.126 * s * walk - (quake ? 0.773 : 0.44) * wind - 0.35 * hit, -s * 0.31, s * 0.084);
    }
  };
  pose({ time: 0, dt: 0, cast: 0, strike: 0, windingUp: false, bloodied: false });
  return pose;
}
