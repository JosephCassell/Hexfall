/** A revenant in a torn burial shroud. Its shackles bear the seal of the soul-jar. */
import * as THREE from 'three';
import { anchor, ANCHOR_HAND, ANCHOR_HEAD, geo, glow, group, mirrored, node, part, type ModelSpec } from '../kit';
import type { ModelPose } from '../types';
import { cloth, hardware, panel, type Pattern } from '../heroes/surfaces';
import { bone, joint, BONE } from './colossusBone';
import { BRASS, CHARCOAL, deathMask, MINT, TAU } from './relics';

const RAG = '#315061';
const IRON = '#61677a';
const ROT = '#685755';

function shroud(body: THREE.Group, color: string) {
  joint(body, [0, 0.143, 0], [0.149, 0.192, 0.109], CHARCOAL);
  bone(
    body,
    [
      [0, -0.023, 0, 0.067],
      [0, 0.187, -0.07, 0.055],
      [0, 0.344, -0.044, 0.059],
      [0, 0.411, 0.032, 0.054],
    ],
    { tint: color },
  );
  mirrored((s) => {
    for (let i = 0; i < 4; i++) {
      const y = 0.081 + i * 0.047;
      const r = 0.126 + i * 0.012;
      bone(
        body,
        [
          [0, y + 0.024, 0.115, 0.012],
          [s * r * 0.66, y, 0.102, 0.016],
          [s * r, y + 0.008, 0.004, 0.013],
          [s * 0.061, y + 0.045, -0.081, 0.009],
        ],
        { rib: true, tint: color },
      );
    }
    joint(body, [s * 0.165, 0.258, 0], [0.078, 0.072, 0.082], color);
  });
  bone(
    body,
    [
      [0, 0.239, 0.119, 0.025],
      [0, 0.146, 0.122, 0.016],
      [0, 0.073, 0.108, 0.008],
    ],
    { tint: BONE },
  );
  const clothBack = node(body, 'shroud', [0, 0.282, -0.105]);
  const rag: Pattern = (u, v) => {
    const x = 2 * u - 1;
    return [
      x * (0.193 + 0.078 * v),
      -0.038 * x * x - v * (0.424 + 0.064 * Math.cos(15 * u) + 0.037 * Math.sin(39 * u) - 0.081 * x * x),
      -0.054 * v + 0.029 * Math.cos(16 * u + 2 * v) + 0.06 * x * x,
    ];
  };
  panel(clothBack, rag, 48, 10, RAG, (u, v) => 0.84 + 0.23 * Math.sin(16 * u + 2 * v) - 0.39 * v);
  cloth(body, geo.torus(0.141, 0.042, TAU, 20), '#213845', [0, 0.306, 0], [1.14, 0, 0.15], [1.31, 0.86, 1]);
  cloth(body, geo.torus(0.135, 0.034, TAU, 20), RAG, [0, 0.337, 0.008], [1.25, 0, -0.14], [1.26, 0.9, 1]);
  hardware(body, geo.octa(0.052), BRASS, [0, 0.239, 0.136], undefined, [1, 1.28, 0.48]);
  part(body, geo.octa(0.034), glow(MINT, 1.6), [0, 0.239, 0.154], undefined, [0.84, 1.3, 0.41]);
  const head = node(body, 'cowl', [0, 0.428, 0.066]);
  const skull = group(head, [0, 0, 0.036]);
  skull.scale.setScalar(0.175);
  deathMask(skull, MINT);
  const jaw = node(skull, 'jaw', [0, -0.36, 0.08]);
  mirrored((s) =>
    bone(
      jaw,
      [
        [s * 0.48, 0.084, 0.022, 0.08],
        [s * 0.38, -0.302, 0.32, 0.078],
        [s * 0.206, -0.357, 0.545, 0.08],
        [0, -0.35, 0.568, 0.076],
      ],
      { tint: color },
    ),
  );
  for (let i = -2; i <= 2; i++) joint(jaw, [i * 0.098, -0.272, 0.538 - i * i * 0.017], [0.05, 0.073, 0.054]);
  // Tilted hood with a torn and uneven opening around the cheekbones.
  const hood: Pattern = (u, v) => {
    const a = u * TAU;
    const close = Math.sqrt(1 - v * v);
    const h = Math.cos(a);
    const r = 0.155 + 0.025 * Math.sin(v * Math.PI) + 0.008 * Math.sin(8 * a + v * 4);
    return [
      r * Math.sin(a) * close - 0.069 * v * v,
      (r * h + 0.013) * close + 0.062 * Math.sin(v * Math.PI) - 0.086 * v * v,
      (0.083 + 0.109 * Math.max(0, h) ** 4) * (1 - v) - 0.219 * v,
    ];
  };
  panel(head, hood, 48, 20, RAG, (u, v) => 0.89 + 0.19 * Math.cos(8 * u * TAU + 4 * v));
  cloth(
    head,
    geo.tube(
      Array.from({ length: 41 }, (_, i) => hood(i / 40, 0)),
      0.009,
      44,
      6,
    ),
    '#829694',
  );
  for (const x of [-0.076, -0.049, -0.021])
    cloth(head, geo.box(0.008, 0.021, 0.047), '#dfb883', [x, 0.166 + x * 0.23, 0.157 + x * 0.51], [-0.22, -0.49, 0.22]);
}

function claw(body: THREE.Group, s: number, color: string) {
  const arm = node(body, s < 0 ? 'weapon' : 'guard', [s * 0.176, 0.255, 0.006]);
  bone(
    arm,
    [
      [0, 0, 0, 0.053],
      [s * 0.031, -0.075, 0, 0.041],
      [s * 0.049, -0.189, 0, 0.029],
    ],
    { tint: color },
  );
  joint(arm, [s * 0.049, -0.18, 0], [0.045, 0.046, 0.045], ROT);
  const fore = node(arm, 'forearm' + s, [s * 0.049, -0.181, 0]);
  for (const side of [-1, 1])
    bone(
      fore,
      [
        [0, 0, 0, 0.017],
        [side * 0.021, -0.069, 0, 0.017],
        [side * 0.009, -0.18, 0, 0.013],
      ],
      { tint: color },
    );
  hardware(fore, geo.cyl(0.052, 0.048, 0.071, 10), IRON, [0, -0.141, 0]);
  for (const y of [-0.113, -0.17]) hardware(fore, geo.cyl(0.053, 0.053, 0.01, 10), BRASS, [0, y, 0]);
  const chain = node(fore, 'links' + s, [s * 0.056, -0.152, 0.008]);
  for (let i = 0; i < 3; i++)
    hardware(chain, geo.torus(0.016, 0.004, TAU, 10, 5), IRON, [0, -0.036 * i, 0], [0, 1.57 * i, 0], [1, 1.55, 1]);
  const palm = group(fore, [0, -0.203, 0], [0.18, 0, 0]);
  joint(palm, [0, 0, 0], [0.055, 0.046, 0.031], ROT);
  for (let i = -1; i <= 1; i++) {
    const x = i * 0.037;
    bone(
      palm,
      [
        [x * 0.79, -0.01, 0.002, 0.017],
        [x * 1.14, -0.065, -0.013, 0.014],
        [x * 1.28, -0.111, 0.007, 0.009],
        [x * 1.25, -0.137, 0.043, 0],
      ],
      { tint: BONE },
    );
  }
  bone(palm, [
    [-s * 0.028, 0.008, 0, 0.018],
    [-s * 0.069, -0.027, 0.018, 0.014],
    [-s * 0.071, -0.077, 0.038, 0.001],
  ]);
  if (s < 0) anchor(palm, ANCHOR_HAND, [0, -0.122, 0.022]);
}

function legs(root: THREE.Group, s: number, color: string) {
  const leg = node(root, 'shin' + s, [s * 0.077, 0.34, 0]);
  bone(
    leg,
    [
      [0, 0.014, 0, 0.05],
      [s * 0.023, -0.127, 0.052, 0.036],
      [s * 0.037, -0.167, 0.053, 0.036],
    ],
    { tint: ROT },
  );
  joint(leg, [s * 0.037, -0.159, 0.054], [0.044, 0.048, 0.042], color);
  bone(
    leg,
    [
      [s * 0.036, -0.155, 0.044, 0.037],
      [s * 0.046, -0.224, 0.014, 0.029],
      [s * 0.054, -0.31, -0.015, 0.023],
    ],
    { tint: color },
  );
  for (let i = 0; i < 3; i++)
    cloth(
      leg,
      geo.cyl(0.041, 0.038, 0.022, 10),
      '#62504b',
      [s * 0.047, -0.21 - 0.02 * i, 0.024 - 0.009 * i],
      [0.39, 0, i * 0.09],
    );
  joint(leg, [s * 0.054, -0.303, 0.023], [0.05, 0.035, 0.082], ROT);
  for (let i = -1; i <= 1; i++) joint(leg, [s * 0.054 + i * 0.026, -0.313, 0.091], [0.014, 0.017, 0.032], color);
}

function bindPose(root: THREE.Group) {
  const find = (name: string) => root.getObjectByName(name)!;
  const body = find('spine'),
    head = find('cowl'),
    jaw = find('jaw'),
    shroud = find('shroud');
  const sides = [-1, 1].map((s) => ({
    s,
    leg: find('shin' + s),
    arm: find(s < 0 ? 'weapon' : 'guard'),
    fore: find('forearm' + s),
    links: find('links' + s),
  }));
  const pose = ({ time, cast, strike, step = 0 }: ModelPose) => {
    const sway = Math.sin(time * 2.23);
    const stride = step * Math.sin(time * 10);
    body.rotation.set(
      0.355 + 0.03 * sway - 0.108 * cast + 0.276 * strike,
      -0.19 * cast + 0.53 * strike,
      0.062 * sway + 0.091 * stride,
    );
    head.rotation.set(
      -body.rotation.x - 0.137 + 0.15 * cast,
      -0.67 * body.rotation.y + 0.094 * Math.sin(time),
      0.148 + 0.062 * sway,
    );
    jaw.rotation.x = 0.2 + 0.102 * sway + 0.24 * cast;
    shroud.rotation.x = 0.18 + 0.044 * sway + 0.32 * step + 0.15 * strike;
    for (const { s, arm, fore, leg, links } of sides) {
      leg.rotation.x = s * (0.17 + 0.28 * stride);
      arm.rotation.set(
        -0.78 + s * 0.24 + 0.17 * s * stride - (s < 0 ? 0.68 : 0.12) * cast * (1 - strike) - (s < 0 ? 0.963 : -0.34) * strike,
        0,
        s * (0.29 + 0.23 * cast * (1 - strike)),
      );
      fore.rotation.set(-0.53 + 0.073 * sway, s < 0 ? 0.65 * strike - 0.36 * cast * (1 - strike) : 0, 0);
      links.rotation.x = -arm.rotation.x - fore.rotation.x - body.rotation.x + 0.165 * Math.sin(time * 3 + s);
    }
  };
  pose({ time: 0, dt: 0, cast: 0, strike: 0, windingUp: false, bloodied: false });
  return pose;
}

export function thrall(color: string): ModelSpec {
  const root = new THREE.Group();
  const body = node(root, 'spine', [0, 0.342, -0.045]);
  shroud(body, color);
  mirrored((s) => {
    legs(root, s, color);
    claw(body, s, color);
  });
  cloth(root, geo.cyl(0.129, 0.155, 0.092, 14), CHARCOAL, [0, 0.337, -0.021]);
  const kilt: Pattern = (u, v) => {
    const a = u * TAU;
    return [
      (0.154 + 0.049 * v) * Math.sin(a),
      0.369 - v * (0.147 + 0.035 * Math.sin(12 * a) + 0.021 * Math.cos(7 * a)),
      (0.152 + 0.022 * v) * Math.cos(a) - 0.021,
    ];
  };
  panel(root, kilt, 58, 5, RAG, (u) => 0.71 + 0.23 * Math.sin(12 * u * TAU));
  cloth(root, geo.cyl(0.165, 0.173, 0.046, 16), '#56443a', [0, 0.348, -0.018]);
  anchor(root, ANCHOR_HEAD, [0, 0.99, 0]);
  return { root, height: 0.99, radius: 0.31, bindPose };
}
