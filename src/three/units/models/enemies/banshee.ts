import * as THREE from 'three';
import { anchor, ANCHOR_HAND, ANCHOR_HEAD, geo, mat, glow, group, mirrored, node, part, type ModelSpec } from '../kit';
import type { ModelPose } from '../types';
import { cloth, hardware, panel, piping, type Pattern } from '../heroes/surfaces';
import { bone, joint } from './colossusBone';
import { TAU } from './relics';

const sea = '#147773',
  midnight = '#112339',
  foam = '#beeae1',
  moon = '#d5fffc',
  silver = '#88acbe';

function apparition(body: THREE.Group, color: string) {
  const head = node(body, 'lament', [0, 0.363, 0.064]);
  joint(head, [0, 0.016, 0], [0.159, 0.173, 0.144], foam);
  const mouth = node(head, 'shriek', [0, -0.084, 0.121]);
  joint(mouth, [0, 0, -0.032], [0.103, 0.092, 0.063], foam);
  joint(mouth, [0, 0, 0.018], [0.057, 0.076, 0.028], '#0a1729');
  joint(mouth, [0, -0.041, 0.04], [0.034, 0.014, 0.007], sea);
  anchor(mouth, ANCHOR_HAND, [0, 0, 0.052]);
  const hair = node(head, 'tresses', [0, 0.043, -0.045]);
  bone(
    hair,
    [
      [0, 0.077, 0.04, 0.072],
      [0, 0.159, -0.073, 0.081],
      [0.031, 0.227, -0.26, 0.054],
      [0.11, 0.337, -0.455, 0.003],
    ],
    { tint: sea },
  );
  cloth(hair, geo.dome(0.19, 22, 10), sea, [0, 0.017, 0], [-0.32, 0, 0], [1, 1.046, 1.06]);
  mirrored((s) => {
    joint(head, [s * 0.069, 0.016, 0.124], [0.063, 0.051, 0.024], midnight, [0, s * 0.38, -s * 0.316]);
    part(
      head,
      geo.sphere(0.034, 12, 7),
      glow(moon, 1.66),
      [s * 0.07, 0.016, 0.146],
      [0, s * 0.38, -s * 0.316],
      [1.2, 0.571, 0.433],
    );
    bone(
      head,
      [
        [s * 0.088, 0.003, 0.141, 0.014],
        [s * 0.097, -0.038, 0.12, 0.01],
        [s * 0.094, -0.082, 0.088, 0.002],
      ],
      { tint: sea },
    );
    bone(
      head,
      [
        [s * 0.015, 0.068, 0.138, 0.01],
        [s * 0.058, 0.077, 0.117, 0.013],
        [s * 0.127, 0.063, 0.069, 0.002],
      ],
      { tint: midnight },
    );
    hardware(
      head,
      geo.tube(
        [
          [0, 0.109, 0.147],
          [s * 0.116, 0.143, 0.094],
          [s * 0.171, 0.121, 0.018],
        ],
        0.012,
        14,
        6,
      ),
      silver,
    );
    for (let i = 0; i < 4; i++) {
      const x = s * (0.064 + 0.031 * i),
        y = 0.117 - 0.052 * i;
      bone(
        hair,
        [
          [x * 0.5, y, 0.074, 0.073],
          [x * 1.43, y + 0.076, -0.03, 0.083],
          [s * (0.134 + i * 0.058), y + 0.094, -0.189, 0.06],
          [s * (0.195 + i * 0.064), y + 0.14, -0.329, 0.034],
          [s * (0.133 + i * 0.098), y + 0.247, -0.432, 0.002],
        ],
        { tint: i % 2 ? color : sea },
      );
    }
    bone(
      hair,
      [
        [s * 0.08, 0.122, 0.101, 0.064],
        [s * 0.163, 0.028, 0.089, 0.056],
        [s * 0.182, -0.133, 0.088, 0.037],
        [s * 0.246, -0.211, 0.138, 0.021],
        [s * 0.257, -0.307, 0.134, 0.001],
      ],
      { tint: color },
    );
  });
  hardware(head, geo.octa(0.051), silver, [0, 0.13, 0.157], undefined, [0.86, 1.61, 0.36]);
  part(head, geo.octa(0.032), glow(moon, 1.67), [0, 0.133, 0.173], undefined, [0.61, 1.48, 0.34]);
  const wave = node(mouth, 'echo');
  for (let i = 0; i < 3; i++)
    part(wave, geo.torus(0.109 + 0.067 * i, 0.008 - i * 0.001, TAU, 32), glow(i === 1 ? moon : color, 1.32), [
      0,
      0,
      0.124 + 0.16 * i,
    ]);
}

function gown(body: THREE.Group, color: string) {
  const train = node(body, 'wake', [0, 0.033, 0]);
  bone(
    train,
    [
      [0, 0.012, 0, 0.148],
      [0, -0.221, -0.03, 0.166],
      [0.054, -0.406, -0.109, 0.108],
      [0.032, -0.558, -0.241, 0.067],
      [-0.118, -0.614, -0.404, 0.003],
    ],
    { tint: sea },
  );
  for (let i = 0; i < 10; i++) {
    const fold: Pattern = (u, v) => {
      const a = (TAU * i) / 10 + v * 0.882 + (u - 0.5) * 0.786 * (1 - v * v);
      const r = 0.133 + 0.055 * Math.sin(3 * v) + 0.045 * v * Math.sin(5 * v + i * 0.24) + 0.056 * v;
      return [r * Math.sin(a) + 0.078 * v, -v * (0.459 + 0.136 * Math.sin(i * 4.39)), r * Math.cos(a) - 0.311 * v * v];
    };
    panel(train, fold, 7, 14, i % 2 ? '#16555e' : sea, (u, v) => 0.81 + 0.21 * Math.sin(u * Math.PI) + 0.293 * v);
    if (i % 2 === 0) piping(train, (t) => fold(0, t), color, 0.006);
  }
  const veil = mat(color, { transparent: 0.33, doubleSide: true, emissive: color, emissiveIntensity: 0.34 });
  mirrored((s) => {
    const mist = group(train, [s * 0.133, 0, 0]);
    for (let i = 0; i < 3; i++) {
      const field = new THREE.PlaneGeometry(1, 1, 5, 18);
      const positions = field.attributes.position;
      for (let k = 0; k < positions.count; k++) {
        const u = positions.getX(k),
          v = 0.5 - positions.getY(k);
        positions.setXYZ(
          k,
          s * (v * 0.203 + 0.048 * Math.sin(7 * v + i) + u * 0.121 * (1 - v)),
          v * (-0.334 - i * 0.061),
          0.124 - i * 0.107 - 0.439 * v * v + 0.035 * u,
        );
      }
      field.computeVertexNormals();
      part(mist, field, veil);
    }
  });
}

export function banshee(color: string): ModelSpec {
  const root = new THREE.Group(),
    body = node(root, 'spirit', [0, 0.619, 0]);
  cloth(
    body,
    geo.lathe(
      [
        [0.165, -0.023],
        [0.119, 0.094],
        [0.192, 0.208],
        [0.081, 0.319],
        [0, 0.335],
      ],
      16,
    ),
    midnight,
  );
  gown(body, color);
  cloth(body, geo.cyl(0.16, 0.188, 0.072, 18), midnight, [0, 0.018, 0]);
  hardware(body, geo.torus(0.166, 0.011, TAU, 18), silver, [0, 0.035, 0], [Math.PI / 2, 0, 0]);
  apparition(body, color);
  mirrored((s) => {
    const arm = node(body, s === -1 ? 'weapon' : 'beckon', [s * 0.18, 0.217, 0]);
    bone(
      arm,
      [
        [0, 0, 0, 0.066],
        [s * 0.129, -0.14, 0.04, 0.043],
        [s * 0.159, -0.179, 0.143, 0.054],
        [s * 0.136, -0.212, 0.275, 0.029],
      ],
      { tint: foam },
    );
    bone(
      arm,
      [
        [0, 0.022, -0.016, 0.092],
        [s * 0.095, -0.039, -0.009, 0.068],
        [s * 0.155, -0.109, -0.041, 0.05],
        [s * 0.189, -0.291, -0.134, 0.003],
      ],
      { tint: sea },
    );
    joint(arm, [s * 0.136, -0.216, 0.29], [0.058, 0.033, 0.061], foam);
    for (let i = -1; i <= 1; i++) {
      const x = s * 0.136 + i * 0.032;
      bone(
        arm,
        [
          [x, -0.216, 0.302, 0.017],
          [x + i * 0.014, -0.206, 0.368, 0.013],
          [x + i * 0.019, -0.243, 0.421, 0.008],
          [x + i * 0.019, -0.293, 0.428, 0.001],
        ],
        { tint: moon },
      );
    }
    hardware(
      body,
      geo.tube(
        [
          [s * 0.181, 0.243, 0.035],
          [s * 0.12, 0.185, 0.142],
          [0, 0.113, 0.15],
        ],
        0.011,
        14,
        6,
      ),
      silver,
    );
  });
  part(body, geo.octa(0.051), glow(color, 1.62), [0, 0.129, 0.159], undefined, [0.719, 1.42, 0.47]);
  const frost = node(body.getObjectByName('weapon')!, 'chill', [0, 0, 0]);
  for (let i = 0; i < 5; i++)
    part(
      frost,
      geo.octa(0.028),
      glow(moon, 1.58),
      [-0.136 + 0.102 * Math.sin((i * TAU) / 5), -0.213 + 0.074 * Math.cos((i * TAU) / 5), 0.406],
      undefined,
      [0.51, 1.36, 0.59],
    );
  anchor(root, ANCHOR_HEAD, [0, 1.37, 0]);
  return { root, height: 1.37, radius: 0.387, bindPose };
}
function bindPose(root: THREE.Group) {
  const find = (n: string) => root.getObjectByName(n)!;
  const body = find('spirit'),
    head = find('lament'),
    mouth = find('shriek'),
    hair = find('tresses'),
    echo = find('echo'),
    arm = find('weapon'),
    off = find('beckon'),
    train = find('wake'),
    frost = find('chill');
  const pose = ({ time, cast, strike, step = 0, abilityId }: ModelPose) => {
    const wail = abilityId === 'e_banshee_wail' ? cast : 0,
      touch = abilityId === 'e_banshee_touch' ? cast : 0;
    const sway = Math.sin(time * 2.3);
    body.rotation.set(0.024 * sway - 0.107 * wail + 0.138 * strike, 0.308 * strike, 0.051 * sway);
    head.rotation.set(-0.076 - 0.047 * sway + 0.071 * wail, 0.136 * Math.sin(time) * (1 - cast), 0);
    mouth.scale.set(1 + 0.171 * wail, 0.772 + 0.088 * sway + 0.641 * wail, 1);
    hair.rotation.x = 0.08 * sway + 0.143 * wail;
    hair.scale.x = 1 + 0.148 * wail;
    train.rotation.set(0.137 + 0.26 * step + 0.13 * sway, 0.213 * Math.sin(time * 1.66), 0.08 * sway);
    arm.rotation.set(-0.211 - 0.612 * wail - 0.409 * strike, 0.122 * strike, -0.105 - 0.74 * wail + 0.383 * strike);
    off.rotation.set(0.012 + 0.086 * sway - 0.79 * wail, 0, 0.12 + 0.74 * wail);
    echo.visible = wail > 0.03;
    echo.scale.setScalar(0.01 + wail);
    frost.visible = touch > 0.01 || strike > 0.01;
  };
  pose({ time: 0, dt: 0, cast: 0, strike: 0, windingUp: false, bloodied: false });
  return pose;
}
