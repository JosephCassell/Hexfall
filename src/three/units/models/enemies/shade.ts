import * as THREE from 'three';
import { anchor, ANCHOR_HAND, ANCHOR_HEAD, geo, glow, mat, group, mirrored, node, part, type ModelSpec } from '../kit';
import type { ModelPose } from '../types';
import { cloth, panel, type Pattern } from '../heroes/surfaces';
import { bone, joint } from './colossusBone';
import { TAU } from './relics';

const abyss = '#12122e',
  indigo = '#343679',
  mist = '#94ddff',
  ice = '#cdfbff';

function shroud(body: THREE.Group, color: string) {
  const hood = node(body, 'hollow', [0, 0.344, 0.068]);
  cloth(hood, geo.sphere(0.204, 22, 14), indigo, [0, 0.028, -0.048], undefined, [1, 1.16, 1.08]);
  bone(
    hood,
    [
      [0, 0.078, -0.079, 0.168],
      [0, 0.195, -0.154, 0.124],
      [-0.041, 0.228, -0.316, 0.068],
      [-0.124, 0.185, -0.46, 0.003],
    ],
    { tint: indigo },
  );
  joint(hood, [0, 0.006, 0.098], [0.168, 0.185, 0.123], '#050617');
  mirrored((s) => {
    bone(
      hood,
      [
        [0, 0.194, 0.161, 0.039],
        [s * 0.157, 0.094, 0.127, 0.046],
        [s * 0.177, -0.052, 0.12, 0.042],
        [s * 0.083, -0.214, 0.073, 0.004],
      ],
      { tint: '#5157a3' },
    );
    part(
      hood,
      geo.tube(
        [
          [0, 0.176, 0.193],
          [s * 0.138, 0.08, 0.162],
          [s * 0.155, -0.051, 0.146],
          [s * 0.103, -0.157, 0.115],
        ],
        0.006,
        18,
        5,
      ),
      glow(color, 1.15),
    );
    part(hood, geo.sphere(0.047, 12, 8), glow(ice, 1.95), [s * 0.071, 0.021, 0.207], [0, s * 0.32, s * 0.36], [1.04, 0.38, 0.28]);
    for (let j = 0; j < 2; j++)
      part(
        hood,
        geo.octa(0.019),
        glow(color, 1.15),
        [s * (0.088 - 0.019 * j), -0.027 - 0.036 * j, 0.2],
        undefined,
        [0.39, 1, 0.47],
      );
  });
  part(hood, geo.octa(0.044), glow(mist, 1.51), [0, 0.167, 0.193], undefined, [0.5, 1.45, 0.4]);
}
function shadows(body: THREE.Group, color: string) {
  const train = node(body, 'streamers', [0, 0.157, 0]);
  for (let i = 0; i < 9; i++) {
    const a = (i * TAU) / 9;
    const ribbon: Pattern = (u, v) => {
      const angle = a + 0.88 * v + 0.77 * (u - 0.5) * (1 - v * v);
      const radius = 0.215 - 0.135 * v + 0.046 * Math.sin(v * 7 + i);
      return [
        radius * Math.sin(angle) + 0.096 * Math.sin(v * 5) * v,
        -v * (0.586 + 0.142 * Math.cos(i * 3.6)),
        -0.29 * v * v + radius * Math.cos(angle),
      ];
    };
    panel(train, ribbon, 7, 16, i % 2 ? abyss : indigo, (u, v) => 0.63 + 0.42 * u + 0.43 * v);
  }
  bone(
    train,
    [
      [0, 0, 0, 0.184],
      [0, -0.273, -0.039, 0.132],
      [0.067, -0.542, -0.109, 0.084],
      [-0.034, -0.695, -0.243, 0.043],
      [-0.181, -0.761, -0.42, 0.002],
    ],
    { tint: abyss },
  );
  const veil = node(body, 'shadowVeil', [0, 0.127, 0]);
  const haze = mat('#5146bb', { emissive: color, emissiveIntensity: 0.27, transparent: 0.46, doubleSide: true });
  // Twist the translucent layer around the darker train, leaving the crest exposed.
  for (let i = 0; i < 7; i++) {
    const strip = group(veil, undefined, [0, (i * TAU) / 7, 0]);
    const length = 0.402 + 0.177 * (1 + Math.cos(i * 4.21)) * 0.5;
    const clothMesh = new THREE.PlaneGeometry(1, 1, 6, 24);
    const pos = clothMesh.attributes.position;
    for (let j = 0; j < pos.count; j++) {
      const u = pos.getX(j),
        v = 0.5 - pos.getY(j);
      const a = 1.84 * v + 0.69 * u * (1 - v * v);
      const radius = 0.163 + 0.134 * Math.sin(Math.PI * v) + 0.026 * (1 - v) * Math.cos(5 * u);
      pos.setXYZ(j, Math.sin(a) * radius, -0.089 - v * length, Math.cos(a) * radius);
    }
    clothMesh.computeVertexNormals();
    part(strip, clothMesh, haze);
    part(strip, geo.octa(0.018), glow(mist, 1.4), [0.171, -length - 0.13, -0.073], undefined, [0.61, 1.74, 0.61]);
  }
}

export function shade(color: string): ModelSpec {
  const root = new THREE.Group();
  const body = node(root, 'wraith', [0, 0.621, 0]);
  joint(body, [0, 0.047, 0], [0.219, 0.256, 0.159], abyss);
  shadows(body, color);
  shroud(body, color);
  mirrored((s) => {
    for (let i = 0; i < 3; i++) {
      const y = 0.252 - i * 0.061;
      bone(
        body,
        [
          [0, y - 0.131, 0.207, 0.017],
          [s * 0.143, y - 0.071, 0.149, 0.044],
          [s * 0.243, y, 0.038, 0.058],
          [s * (0.351 - i * 0.036), y + 0.078, -0.142, 0.003],
        ],
        { tint: i === 1 ? '#494b98' : indigo },
      );
    }
    const arm = node(body, s === -1 ? 'weapon' : 'rake', [s * 0.214, 0.165, 0.02]);
    bone(
      arm,
      [
        [0, 0, 0, 0.093],
        [s * 0.141, -0.169, 0.035, 0.067],
        [s * 0.114, -0.266, 0.243, 0.048],
      ],
      { tint: abyss },
    );
    bone(
      arm,
      [
        [s * 0.116, -0.111, 0.028, 0.054],
        [s * 0.158, -0.188, 0.066, 0.074],
        [s * 0.127, -0.241, 0.185, 0.05],
        [s * 0.148, -0.362, 0.093, 0.004],
      ],
      { tint: indigo },
    );
    joint(arm, [s * 0.108, -0.284, 0.26], [0.081, 0.062, 0.067], indigo);
    for (let i = -1; i <= 1; i++) {
      const x = s * 0.108 + i * 0.048;
      bone(
        arm,
        [
          [x, -0.286, 0.274, 0.025],
          [x * 1.11, -0.345, 0.333, 0.019],
          [x * 1.07, -0.407, 0.375, 0.012],
          [x * 0.85, -0.459, 0.389, 0.002],
        ],
        { tint: mist },
      );
      part(arm, geo.octa(0.015), glow(ice, 1.95), [x, -0.271, 0.313], undefined, [0.71, 1.28, 0.68]);
    }
    if (s === -1) anchor(arm, ANCHOR_HAND, [-0.105, -0.389, 0.369]);
  });
  part(body, geo.octa(0.067), glow(color, 1.51), [0, 0.085, 0.224], undefined, [0.65, 1.51, 0.46]);
  part(body, geo.octa(0.038), glow(ice, 1.95), [0, 0.085, 0.252], undefined, [0.52, 1.45, 0.4]);
  anchor(root, ANCHOR_HEAD, [0, 1.24, 0]);
  return { root, height: 1.24, radius: 0.36, bindPose };
}
function bindPose(root: THREE.Group) {
  const find = (n: string) => root.getObjectByName(n)!;
  const body = find('wraith'),
    head = find('hollow'),
    arm = find('weapon'),
    off = find('rake'),
    train = find('streamers'),
    veil = find('shadowVeil');
  const pose = ({ time, cast, strike, step = 0, blink = 0, veilPierced }: ModelPose) => {
    const drift = Math.sin(time * 2.28),
      wind = cast * (1 - strike);
    body.position.z = 0.081 * strike - 0.04 * wind;
    body.rotation.set(0.037 * drift + 0.128 * strike, -0.33 * wind + 0.37 * strike, 0.049 * Math.sin(time * 1.62));
    head.rotation.y = -body.rotation.y + 0.165 * Math.sin(time * 1.39);
    head.rotation.x = -0.09 + 0.06 * drift;
    arm.rotation.set(-0.12 - 1.13 * wind - 0.579 * strike, -0.12 * wind + 0.281 * strike, -0.11 - 0.612 * wind + 0.442 * strike);
    off.rotation.set(0.201 + 0.149 * drift + 0.37 * strike, 0, 0.172 + 0.24 * wind);
    train.rotation.set(
      0.091 + 0.133 * drift + 0.37 * step + 0.307 * strike,
      0.271 * Math.sin(time * 1.72),
      0.139 * Math.cos(time * 2),
    );
    veil.rotation.y = time * 0.77 + blink * 2;
    veil.scale.setScalar(1 + 0.044 * drift + 0.26 * blink);
    if (veilPierced !== undefined) veil.visible = !veilPierced;
  };
  pose({ time: 0, dt: 0, cast: 0, strike: 0, windingUp: false, bloodied: false });
  return pose;
}
