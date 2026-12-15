import * as THREE from 'three';
import { anchor, ANCHOR_HAND, ANCHOR_HEAD, geo, glow, group, mirrored, node, part, type ModelSpec } from '../kit';
import type { ModelPose } from '../types';
import { cloth, hardware, panel, piping, type Pattern } from '../heroes/surfaces';
import { bone, joint } from './colossusBone';
import { TAU } from './relics';

const steel = '#65708f',
  deep = '#19233c',
  linen = '#b4a489',
  pale = '#dfd1ae',
  arc = '#4bceff',
  gold = '#dec080';

function wrappings(parent: THREE.Group, r: number, y: number, count: number) {
  for (let i = 0; i < count; i++) {
    const band = group(parent, [0, y + i * 0.044, 0], [i % 2 ? 0.076 : -0.084, 0, i % 2 ? 0.133 : -0.165]);
    cloth(band, geo.cyl(r + 0.004 * (i % 2), r + 0.007, 0.069, 16), i % 3 === 0 ? linen : pale);
    cloth(band, geo.torus(r + 0.006, 0.006, TAU, 16), linen, [0, -0.03, 0], [Math.PI / 2, 0, 0]);
  }
}

function seal(parent: THREE.Group, pos: [number, number, number], size: number) {
  const charm = group(parent, pos);
  charm.scale.setScalar(size);
  hardware(charm, geo.octa(0.092), gold, undefined, undefined, [0.87, 1.36, 0.29]);
  hardware(charm, geo.octa(0.078), deep, [0, 0, 0.016], undefined, [0.87, 1.36, 0.32]);
  part(charm, geo.torus(0.031, 0.007, TAU, 12), glow(arc, 1.87), [0, 0, 0.042]);
  part(charm, geo.box(0.01, 0.116, 0.009), glow(arc, 1.87), [0, 0, 0.048], [0, 0, -0.41]);
}
function shroud(body: THREE.Group, color: string) {
  const head = node(body, 'bound', [0, 0.545, 0.046]);
  joint(head, [0, 0.012, 0], [0.165, 0.186, 0.156], '#111424');
  const wrap = group(head, undefined, [0, 0, -0.084]);
  wrappings(wrap, 0.164, 0.089, 2);
  cloth(wrap, geo.dome(0.163, 18, 8), linen, [0, 0.135, 0], undefined, [1, 0.47, 1]);
  wrappings(wrap, 0.162, -0.143, 3);
  mirrored((s) => {
    part(
      head,
      geo.sphere(0.031, 12, 7),
      glow(arc, 1.87),
      [s * 0.063, 0.029, 0.143],
      [0, s * 0.4, s * 0.235],
      [1.25, 0.587, 0.57],
    );
    hardware(head, geo.torus(0.041, 0.009, TAU, 12), gold, [s * 0.173, -0.039, 0.032]);
    cloth(
      head,
      geo.slab(
        [
          [-0.035, 0.011],
          [0.035, 0.011],
          [0.033, -0.185],
          [0, -0.232],
          [-0.036, -0.186],
        ],
        0.012,
        0.004,
      ),
      color,
      [s * 0.184, -0.071, 0.05],
      [0.177, 0, s * 0.25],
    );
  });
  cloth(wrap, geo.cyl(0.167, 0.169, 0.029, 16), deep, [0, 0.128, 0], [0, 0, 0.102]);
  seal(head, [0, 0.136, 0.181], 0.52);
  const tails = node(body, 'bindings', [0, 0.383, -0.139]);
  mirrored((s) => {
    const streamer: Pattern = (u, v) => [
      s * (0.087 + 0.215 * v + 0.083 * Math.sin(v * 6) + 0.096 * (u - 0.5) * (1 - 0.53 * v)),
      -v * (0.517 + 0.071 * s) + 0.036 * Math.sin(v * 8),
      -0.36 * v + 0.059 * Math.sin(v * 10) + 0.046 * u,
    ];
    panel(tails, streamer, 5, 22, s === 1 ? linen : color, (_, v) => 0.79 + 0.198 * Math.sin(v * 12));
    piping(tails, (t) => streamer(0, t), gold, 0.005);
  });
}
function glaive(arm: THREE.Group) {
  const grip = node(arm, 'crescent', [-0.126, -0.241, 0.244]);
  cloth(grip, geo.cyl(0.022, 0.026, 1.079, 10), deep, [0, 0.182, 0]);
  for (const y of [-0.343, -0.105, 0.111, 0.491, 0.661]) hardware(grip, geo.cyl(0.037, 0.037, 0.043, 10), gold, [0, y, 0]);
  for (let i = -1; i <= 1; i++) joint(grip, [0, i * 0.031, 0.018], [0.052, 0.017, 0.037], pale);
  const shape = geo.slab(
    [
      [-0.051, 0.657],
      [-0.127, 0.782],
      [-0.141, 0.929],
      [-0.101, 1.068],
      [0.049, 1.238],
      [0.017, 1.032],
      [0.099, 0.846],
      [0.045, 0.682],
    ],
    0.027,
    0.008,
  );
  hardware(grip, shape, steel);
  hardware(
    grip,
    geo.slab(
      [
        [-0.047, 0.702],
        [-0.101, 0.823],
        [-0.088, 1.012],
        [0.023, 1.174],
        [-0.017, 1.017],
        [0.054, 0.843],
        [0.019, 0.696],
      ],
      0.015,
      0.006,
    ),
    deep,
    [0, 0, 0.024],
  );
  const edge = node(grip, 'nullEdge');
  part(
    edge,
    geo.tube(
      [
        [-0.018, 0.714, 0.046],
        [-0.067, 0.851, 0.046],
        [-0.048, 1.004, 0.046],
        [0.014, 1.142, 0.046],
      ],
      0.009,
      19,
      6,
    ),
    glow(arc, 1.81),
  );
  seal(grip, [0, 0.69, 0.046], 0.824);
  anchor(grip, ANCHOR_HAND, [0, 0, 0.03]);
}
export function nullWight(color: string): ModelSpec {
  const root = new THREE.Group(),
    body = node(root, 'wight', [0, 0.449, 0]);
  mirrored((s) => {
    const leg = group(root, [s * 0.117, 0, s * 0.067]);
    bone(
      leg,
      [
        [0, 0.069, -0.03, 0.047],
        [s * 0.017, 0.26, 0.04, 0.062],
        [-s * 0.011, 0.452, -s * 0.063, 0.069],
      ],
      { tint: deep },
    );
    wrappings(leg, 0.054, 0.095, 4);
    joint(leg, [0, 0.053, 0.03], [0.071, 0.052, 0.118], linen);
    for (let i = -1; i <= 1; i++) joint(leg, [i * 0.037, 0.027, 0.12], [0.022, 0.026, 0.052], pale);
    hardware(leg, geo.octa(0.073), steel, [0.014 * s, 0.253, 0.086], undefined, [0.78, 1.24, 0.43]);
  });
  cloth(body, geo.cyl(0.143, 0.133, 0.39, 16), deep, [0, 0.163, 0]);
  wrappings(body, 0.15, 0.066, 6);
  cloth(body, geo.cyl(0.169, 0.218, 0.179, 14), deep, [0, -0.04, 0]);
  hardware(body, geo.cyl(0.183, 0.186, 0.057, 16), gold, [0, 0.041, 0]);
  cloth(
    body,
    geo.slab(
      [
        [-0.056, 0],
        [0.056, 0],
        [0.076, -0.222],
        [0, -0.293],
        [-0.075, -0.222],
      ],
      0.013,
      0.004,
    ),
    color,
    [0, 0.04, 0.185],
    [-0.249, 0, 0],
  );
  seal(body, [0, -0.089, 0.231], 0.593);
  shroud(body, color);
  for (let i = 0; i < 2; i++)
    cloth(
      body,
      geo.torus(0.172 + i * 0.023, 0.042, TAU, 20),
      i ? deep : color,
      [0, 0.419 - i * 0.052, 0.01],
      [1.47, 0, i ? 0.14 : -0.174],
    );
  seal(body, [0, 0.243, 0.192], 1);
  mirrored((s) => {
    const arm = node(body, s === -1 ? 'weapon' : 'reach', [s * 0.2, 0.336, 0]);
    bone(
      arm,
      [
        [0, 0, 0, 0.075],
        [s * 0.096, -0.19, 0.029, 0.062],
        [s * 0.126, -0.241, 0.244, 0.05],
      ],
      { tint: linen },
    );
    const sleeve = group(arm, [s * 0.1, -0.194, 0.056], [1.803, s * 0.121, 0]);
    wrappings(sleeve, 0.061, 0.017, 4);
    hardware(sleeve, geo.cyl(0.072, 0.071, 0.045, 10), steel, [0, 0.174, 0]);
    const pauldron = group(arm, undefined, [0, 0, -s * 0.41]);
    hardware(pauldron, geo.dome(0.114, 12, 7), steel);
    hardware(pauldron, geo.torus(0.113, 0.012, TAU, 14), gold, undefined, [Math.PI / 2, 0, 0]);
    if (s === -1) glaive(arm);
    else {
      joint(arm, [0.126, -0.248, 0.27], [0.065, 0.049, 0.064], deep);
      for (let i = -1; i <= 1; i++)
        bone(
          arm,
          [
            [0.126 + i * 0.034, -0.24, 0.29, 0.018],
            [0.126 + i * 0.045, -0.263, 0.358, 0.015],
            [0.096 + i * 0.043, -0.323, 0.371, 0.003],
          ],
          { tint: linen },
        );
    }
  });
  anchor(root, ANCHOR_HEAD, [0, 1.224, 0]);
  return { root, height: 1.224, radius: 0.35, bindPose };
}
function bindPose(root: THREE.Group) {
  const find = (n: string) => root.getObjectByName(n)!;
  const body = find('wight'),
    head = find('bound'),
    arm = find('weapon'),
    reach = find('reach'),
    tails = find('bindings'),
    grip = find('crescent'),
    edge = find('nullEdge');
  const pose = ({ time, cast, strike, step = 0 }: ModelPose) => {
    const wind = cast * (1 - strike),
      pulse = Math.sin(time * 2.45);
    body.position.z = 0.058 * strike - 0.036 * wind;
    body.rotation.set(0.048 + 0.022 * pulse + 0.19 * strike, -0.337 * wind + 0.248 * strike, 0.062 * step * Math.sin(time * 10));
    head.rotation.y = -body.rotation.y + 0.132 * Math.sin(time * 1.63);
    arm.rotation.set(-0.073 - 1.18 * wind - 0.794 * strike, 0.114 * strike, -0.093 - 0.502 * wind + 0.371 * strike);
    grip.rotation.set(0.393 + 0.58 * wind + 1.68 * strike, 0, 0.045 - 0.161 * strike);
    reach.rotation.x = -0.29 + 0.178 * pulse - 0.228 * wind + 0.86 * strike;
    tails.rotation.set(0.139 + 0.33 * step + 0.22 * strike, 0.16 * Math.cos(time * 3) - 0.3 * strike, 0);
    edge.scale.x = 1 + 0.283 * cast;
  };
  pose({ time: 0, dt: 0, cast: 0, strike: 0, windingUp: false, bloodied: false });
  return pose;
}
