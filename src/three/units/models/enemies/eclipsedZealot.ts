import * as THREE from 'three';
import { anchor, ANCHOR_HAND, ANCHOR_HEAD, geo, glow, group, mirrored, node, part, type ModelSpec } from '../kit';
import type { ModelPose } from '../types';
import { cloth, hardware, panel, piping, type Pattern } from '../heroes/surfaces';
import { bone, joint } from './colossusBone';
import { TAU } from './relics';

const soot = '#201927',
  ash = '#493647',
  brass = '#d99649',
  sash = '#a52624',
  fire = '#ff6111';

function pyre(body: THREE.Group, color: string) {
  const head = node(body, 'mask', [0, 0.487, 0.042]);
  joint(head, [0, 0, 0], [0.166, 0.192, 0.172], soot);
  hardware(head, geo.octa(0.134), ash, [0, -0.028, 0.112], undefined, [0.924, 1.31, 0.524]);
  const sun = group(head, [0, 0.086, -0.159]);
  hardware(sun, geo.cyl(0.219, 0.219, 0.028, 28), soot, undefined, [1.57, 0, 0]);
  part(sun, geo.torus(0.233, 0.013, TAU, 36), glow(fire, 1.84));
  for (let i = 0; i < 16; i++) {
    const a = (i * TAU) / 16;
    hardware(
      sun,
      geo.octa(0.041),
      brass,
      [0.244 * Math.sin(a), 0.244 * Math.cos(a), 0],
      [0, 0, -a],
      [0.56, i % 2 ? 1.195 : 1.87, 0.49],
    );
  }
  mirrored((s) => {
    bone(
      head,
      [
        [s * 0.109, 0.048, 0, 0.062],
        [s * 0.184, 0.124, 0.039, 0.046],
        [s * 0.162, 0.211, 0.016, 0.028],
        [s * 0.21, 0.293, -0.021, 0.001],
      ],
      { horn: true, tint: soot },
    );
    part(
      head,
      geo.tube(
        [
          [s * 0.139, 0.033, 0.071],
          [s * 0.194, 0.127, 0.084],
          [s * 0.179, 0.215, 0.042],
          [s * 0.21, 0.293, -0.021],
        ],
        0.012,
        12,
        5,
      ),
      glow(fire, 1.84),
    );
    hardware(head, geo.octa(0.067), brass, [s * 0.081, 0.044, 0.149], [0, s * 0.376, s * 0.414], [1.31, 0.451, 0.42]);
    part(
      head,
      geo.octa(0.054),
      glow(color, 2.29),
      [s * 0.069, 0.008, 0.164],
      [0, s * 0.36, s * 0.358],
      [1.09, 0.35, 0.35],
    );
    for (let i = 0; i < 3; i++)
      hardware(
        head,
        geo.octa(0.029),
        brass,
        [s * (0.021 + 0.032 * i), -0.083, 0.158 - i * 0.015],
        [0.14, s * 0.26, -s * 0.173],
        [0.329, 2.44 - i * 0.45, 0.53],
      );
  });
  part(head, geo.octa(0.039), glow(fire, 1.84), [0, 0.091, 0.157], undefined, [0.697, 1.769, 0.54]);
}

function saber(arm: THREE.Group, s: number) {
  const grip = node(arm, 'saber' + s, [s * 0.037, -0.369, 0.177]);
  hardware(grip, geo.cyl(0.026, 0.026, 0.241, 10), brass);
  hardware(grip, geo.sphere(0.073, 10, 6), soot);
  for (let i = -1; i <= 1; i++) hardware(grip, geo.box(0.088, 0.031, 0.043), ash, [0, i * 0.036, 0.058]);
  hardware(grip, geo.octa(0.054), brass, [0, 0.102, 0], undefined, [2.009, 0.48, 0.72]);
  const blade: Pattern = (u, v) => [
    s * (0.041 + 0.143 * v - 0.286 * v * v + (u - 0.5) * 0.126 * (1 - v ** 3)),
    0.109 + 0.534 * v,
    0.026 * Math.sin(u * Math.PI),
  ];
  panel(grip, blade, 7, 20, ash, (u) => 0.37 + u * 0.84, true);
  piping(grip, (t) => blade(1, t), brass, 0.009);
  part(
    grip,
    geo.tube(
      Array.from({ length: 21 }, (_, i) => blade(0, i / 20)),
      0.014,
      20,
      6,
    ),
    glow(fire, 1.84),
  );
  const blaze = node(grip, 'blaze' + s);
  for (let i = 0; i < 5; i++) {
    const [x, y, z] = blade(1, 0.123 + 0.153 * i);
    part(
      blaze,
      geo.octa(0.043),
      glow(fire, 1.84),
      [x + s * 0.021, y, z],
      [0, 0, -s * (0.56 + i * 0.07)],
      [0.59, 2.11, 0.53],
    );
  }
  if (s < 0) anchor(grip, ANCHOR_HAND, [0, 0.22, 0]);
}

export function eclipsedZealot(color: string): ModelSpec {
  const root = new THREE.Group(),
    body = node(root, 'berserker', [0, 0.496, -0.052]);
  joint(body, [0, 0.168, 0], [0.193, 0.245, 0.147], ash);
  cloth(body, geo.torus(0.171, 0.059, TAU, 18), sash, [0, 0.344, 0], [1.28, 0, 0.17], [1.33, 1, 1]);
  pyre(body, color);
  mirrored((s) => {
    const leg = node(root, 'leg' + s, [s * 0.136, 0.496, -0.034]);
    bone(
      leg,
      [
        [0, 0, 0, 0.106],
        [s * 0.068, -0.195, 0.083, 0.094],
        [s * 0.095, -0.403, 0.009, 0.059],
      ],
      { tint: soot },
    );
    hardware(leg, geo.cyl(0.097, 0.072, 0.201, 9), ash, [s * 0.083, -0.305, 0.055], [0.349, 0, 0]);
    hardware(leg, geo.octa(0.089), brass, [s * 0.068, -0.195, 0.148], undefined, [1, 1.32, 0.49]);
    hardware(leg, geo.cyl(0.099, 0.104, 0.078, 10), soot, [s * 0.095, -0.457, 0.081], undefined, [1, 1, 1.59]);
    hardware(leg, geo.sphere(0.096, 12, 8), ash, [s * 0.095, -0.415, 0.099], undefined, [1, 0.724, 1.46]);
    joint(body, [s * 0.116, 0.259, 0.052], [0.142, 0.114, 0.119], ash);
    for (let i = 0; i < 3; i++)
      part(
        body,
        geo.tube(
          [
            [s * 0.026, 0.091 + i * 0.055, 0.15],
            [s * 0.103, 0.105 + i * 0.061, 0.167],
            [s * 0.157, 0.154 + i * 0.065, 0.141],
          ],
          0.009,
          8,
          5,
        ),
        glow(fire, 1.84),
      );
    const arm = node(body, s < 0 ? 'weapon' : 'offhand', [s * 0.254, 0.286, 0]);
    bone(
      arm,
      [
        [0, 0, 0, 0.102],
        [s * 0.081, -0.218, 0.008, 0.069],
        [s * 0.037, -0.369, 0.177, 0.059],
      ],
      { tint: ash },
    );
    hardware(arm, geo.dome(0.151, 12, 6), soot, undefined, [0, 0, -s * 0.31]);
    hardware(arm, geo.torus(0.15, 0.015, TAU, 16), brass, undefined, [1.57, -s * 0.31, 0]);
    const smoke = group(arm, [0, 0.093, 0]);
    const flames = node(arm, 'pyre' + s, [0, 0.093, 0]);
    for (let i = 0; i < 4; i++) {
      const x = s * (i - 0.87) * 0.057;
      bone(
        smoke,
        [
          [x, 0, 0, 0.049],
          [x + s * 0.051, 0.079, -0.03, 0.039],
          [x + s * 0.043, 0.138 + 0.041 * Math.cos(i * 4), -0.096, 0.001],
        ],
        { tint: soot },
      );
      part(flames, geo.octa(0.038), glow(fire, 1.84), [x, 0.054, 0.043], [-0.26, 0, -s * 0.36], [0.58, 2.211, 0.5]);
    }
    const cuff = group(arm, [s * 0.059, -0.298, 0.091], [-0.84, 0, 0]);
    hardware(cuff, geo.cyl(0.097, 0.083, 0.16, 10), soot);
    for (const y of [-0.065, 0.065]) hardware(cuff, geo.cyl(0.101, 0.101, 0.029, 10), brass, [0, y, 0]);
    saber(arm, s);
  });
  for (let i = 0; i < 10; i++) {
    const fold = group(root, [0, 0.502, -0.036], [0, (i * TAU) / 10, 0]);
    const flap: Pattern = (u, v) => [
      (u - 0.5) * 0.164,
      -v * ((i === 0 ? 0.369 : 0.186) + 0.074 * Math.sin(u * Math.PI)),
      0.194 + 0.097 * v + 0.017 * Math.sin(5 * u),
    ];
    panel(fold, flap, 9, 8, i % 2 ? soot : sash, (u) => 0.72 + 0.32 * Math.sin(Math.PI * u));
    piping(fold, (u) => flap(u, 0.886), brass, 0.008);
  }
  hardware(root, geo.cyl(0.224, 0.231, 0.077, 14), soot, [0, 0.491, -0.027]);
  hardware(root, geo.torus(0.057, 0.014, TAU, 10), brass, [0, 0.49, 0.213]);
  part(root, geo.octa(0.039), glow(fire, 1.84), [0, 0.49, 0.224]);
  anchor(root, ANCHOR_HEAD, [0, 1.4, 0]);
  return { root, height: 1.4, radius: 0.36, bindPose };
}
function bindPose(root: THREE.Group) {
  const find = (s: string) => root.getObjectByName(s)!;
  const body = find('berserker'),
    head = find('mask');
  const sides = [-1, 1].map((s) => ({
    s,
    leg: find('leg' + s),
    arm: find(s < 0 ? 'weapon' : 'offhand'),
    blade: find('saber' + s),
    blaze: find('blaze' + s),
    fire: find('pyre' + s),
  }));
  const pose = ({ time, cast, strike, step = 0 }: ModelPose) => {
    const walk = step * Math.sin(11 * time),
      wind = cast * (1 - strike),
      sway = Math.sin(3 * time);
    body.rotation.set(
      0.179 + 0.033 * sway - 0.129 * wind + 0.281 * strike,
      -0.469 * wind + 0.658 * strike,
      0.068 * walk,
    );
    head.rotation.set(-body.rotation.x - 0.141, -body.rotation.y * 0.76, 0.077 * sway);
    for (const { s, arm, leg, blade, blaze, fire } of sides) {
      leg.position.y = 0.496 + 0.131 * Math.max(s * walk, 0);
      arm.rotation.set(
        -0.524 + s * 0.097 + 0.19 * s * walk - 0.745 * wind - (s < 0 ? 0.809 : 0.113) * strike,
        0,
        s * (0.336 + 0.472 * wind + 0.203 * strike),
      );
      blade.rotation.set(0.903 + 0.933 * wind + (s < 0 ? 1.934 : 1.287) * strike, 0, -s * (0.767 - 0.86 * strike));
      fire.scale.y = 1 + 0.133 * Math.sin(12 * time + s) + 0.627 * wind;
      blaze.visible = cast + strike > 0;
      blaze.scale.x = 0.73 + 0.34 * strike;
    }
  };
  pose({ time: 0, dt: 0, cast: 0, strike: 0, windingUp: false, bloodied: false });
  return pose;
}
