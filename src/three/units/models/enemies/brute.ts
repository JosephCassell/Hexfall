import * as THREE from 'three';
import { anchor, ANCHOR_HAND, ANCHOR_HEAD, geo, glow, group, mirrored, node, part, type ModelSpec } from '../kit';
import type { ModelPose } from '../types';
import { cloth, hardware } from '../heroes/surfaces';
import { bone, joint } from './colossusBone';
import { TAU, deathMask } from './relics';
import { guardFrame, iron, trim } from './cryptGuard';

const ember = '#ff661e',
  umber = '#80422e',
  ivory = '#f4d6a7';
function giantSkull(body: THREE.Group) {
  const head = node(body, 'maw', [0, 0.667, 0.221]);
  const mask = group(head);
  mask.scale.setScalar(0.292);
  deathMask(mask, ember);
  const jaw = node(head, 'mandible', [0, -0.114, 0.046]);
  joint(jaw, [0, -0.086, 0.066], [0.162, 0.058, 0.115], ivory);
  mirrored((s) => {
    bone(
      jaw,
      [
        [s * 0.128, -0.082, 0.102, 0.041],
        [s * 0.164, -0.023, 0.154, 0.03],
        [s * 0.163, 0.059, 0.161, 0.002],
      ],
      { tint: ivory },
    );
    bone(
      head,
      [
        [s * 0.128, 0.058, -0.03, 0.091],
        [s * 0.263, 0.102, -0.038, 0.074],
        [s * 0.337, 0.229, -0.061, 0.047],
        [s * 0.278, 0.348, 0.032, 0.002],
      ],
      { horn: true, tint: ivory },
    );
    joint(head, [s * 0.215, 0.081, -0.029], [0.058, 0.093, 0.098], umber, [0, 0, s * 0.43]);
    joint(head, [s * 0.118, 0.067, 0.14], [0.108, 0.037, 0.045], ivory, [0, s * 0.31, s * 0.38]);
  });
  hardware(head, geo.octa(0.057), umber, [0, 0.107, 0.157], undefined, [0.79, 1.37, 0.44]);
  part(head, geo.octa(0.028), glow(ember, 1.85), [0, 0.111, 0.178], undefined, [0.76, 1.48, 0.52]);
}
function arms(body: THREE.Group, tint: string) {
  mirrored((s) => {
    const shoulder = group(body, [s * 0.397, 0.516, 0.005], [0, 0, -s * 0.29]);
    joint(shoulder, [0, 0, 0], [0.179, 0.163, 0.167], tint);
    hardware(shoulder, geo.dome(0.21, 14, 7), iron, [0, 0.021, 0]);
    hardware(shoulder, geo.torus(0.205, 0.022, TAU, 14), umber, [0, 0.018, 0], [Math.PI / 2, 0, 0]);
    for (let i = -1; i <= 1; i++) {
      bone(
        shoulder,
        [
          [s * 0.059, 0.122, i * 0.099, 0.068],
          [s * 0.119, 0.211, i * 0.137, 0.042],
          [s * 0.18, 0.335 - Math.abs(i) * 0.083, i * 0.176, 0.002],
        ],
        { tint: ivory },
      );
      hardware(shoulder, geo.sphere(0.02, 8, 5), trim, [0.095 * i, 0.067, 0.197 - 0.024 * i * i]);
    }
    const arm = node(body, s === 1 ? 'claw' : 'weapon', [s * 0.404, 0.5, 0]);
    bone(
      arm,
      [
        [0, 0, 0, 0.108],
        [s * 0.065, -0.137, 0, 0.072],
        [s * 0.112, -0.244, 0.019, 0.094],
      ],
      { tint },
    );
    joint(arm, [s * 0.112, -0.244, 0.019], [0.109, 0.108, 0.101], ivory);
    const fore = group(arm, [s * 0.112, -0.244, 0.019], [s === 1 ? -0.54 : -1.05, 0, 0]);
    for (const k of [-1, 1])
      bone(
        fore,
        [
          [0, 0, 0, 0.053],
          [k * 0.049, -0.118, 0, 0.044],
          [0, -0.258, 0, 0.057],
        ],
        { tint },
      );
    hardware(fore, geo.cyl(0.118, 0.092, 0.142, 10), iron, [0, -0.15, 0]);
    for (const k of [-1, 1])
      hardware(fore, geo.cyl(0.113 + 0.013 * k, 0.113 + 0.013 * k, 0.027, 10), umber, [0, -0.15 + k * 0.063, 0]);
    if (s === 1) {
      joint(fore, [0, -0.29, 0], [0.096, 0.081, 0.092]);
      for (let i = 0; i < 4; i++) {
        const z = (i - 1.5) * 0.047;
        bone(
          fore,
          [
            [0.041, -0.298, z, 0.028],
            [0.041, -0.382, z, 0.023],
            [-0.023, -0.424, z, 0.016],
            [-0.051, -0.401, z, 0.003],
          ],
          { tint: ivory },
        );
      }
      bone(
        fore,
        [
          [-0.056, -0.268, 0.057, 0.039],
          [-0.094, -0.328, 0.092, 0.024],
          [-0.069, -0.366, 0.09, 0.003],
        ],
        { tint },
      );
      return;
    }
    const club = node(fore, 'boneMaul', [0, -0.27, 0]);
    cloth(club, geo.cyl(0.047, 0.041, 0.4, 9), '#542831', [0, 0.06, 0]);
    for (let i = 0; i < 4; i++) {
      const y = 0.04 * i - 0.058;
      bone(
        club,
        [
          [-0.047, y, -0.024, 0.024],
          [-0.048, y, 0.046, 0.022],
          [0.021, y, 0.065, 0.021],
          [0.05, y, 0.014, 0.014],
        ],
        { tint },
      );
    }
    joint(club, [0, -0.147, 0], [0.061, 0.062, 0.061], ivory);
    bone(
      club,
      [
        [0, 0.145, 0, 0.047],
        [0, 0.328, 0, 0.091],
        [0, 0.51, 0, 0.143],
        [0, 0.615, 0, 0.095],
      ],
      { tint: ivory },
    );
    joint(club, [0, 0.589, 0], [0.134, 0.107, 0.119], ivory);
    for (const y of [0.226, 0.48]) hardware(club, geo.cyl(y * 0.26 + 0.031, y * 0.26 + 0.02, 0.073, 10), iron, [0, y, 0]);
    for (let i = 0; i < 6; i++) {
      const fin = group(club, undefined, [0, (i * TAU) / 6, 0]);
      hardware(fin, geo.octa(0.069), umber, [0, 0.48, 0.147], undefined, [0.63, 0.58, 1.32]);
      part(fin, geo.octa(0.028), glow(ember, 1.85), [0, 0.362, 0.105], undefined, [0.62, 1.55, 0.7]);
    }
    anchor(club, ANCHOR_HAND, [0, 0, 0]);
  });
}

export function brute(color: string): ModelSpec {
  const root = new THREE.Group(),
    body = node(root, 'giant', [0, 0.48, 0]);
  guardFrame(root, body, color, true);
  joint(body, [0, 0.405, -0.022], [0.238, 0.223, 0.183], '#351f26');
  part(body, geo.sphere(0.129), glow(ember, 1.85), [0, 0.329, 0.114], undefined, [0.83, 1.29, 0.92]);
  for (let i = 0; i < 5; i++) {
    const y = 0.187 + i * 0.091;
    bone(
      body,
      [
        [0, y, -0.154, 0.073],
        [0, y + 0.04, -0.267, 0.042],
        [0, y + 0.115, -0.33, 0.003],
      ],
      { tint: ivory },
    );
  }
  mirrored((s) =>
    bone(
      body,
      [
        [0, 0.54, -0.014, 0.099],
        [s * 0.19, 0.581, 0.002, 0.074],
        [s * 0.409, 0.501, 0.018, 0.097],
      ],
      { tint: color },
    ),
  );
  giantSkull(body);
  arms(body, color);
  anchor(root, ANCHOR_HEAD, [0, 1.5, 0]);
  return { root, height: 1.5, radius: 0.54, bindPose };
}

function bindPose(root: THREE.Group) {
  const find = (n: string) => root.getObjectByName(n)!;
  const body = find('giant'),
    head = find('maw'),
    jaw = find('mandible'),
    arm = find('weapon'),
    club = find('boneMaul'),
    claw = find('claw');
  const pose = ({ time, step = 0, cast, strike }: ModelPose) => {
    const wind = cast * (1 - strike),
      breath = Math.sin(time * 1.9);
    body.rotation.set(
      0.061 + 0.024 * breath - 0.162 * wind + 0.205 * strike,
      -0.35 * wind + 0.35 * strike,
      0.06 * step * Math.sin(time * 8),
    );
    head.rotation.set(-0.09 - 0.117 * strike, -body.rotation.y * 0.64, 0);
    jaw.rotation.x = 0.064 + 0.064 * breath + 0.49 * cast;
    arm.rotation.set(-0.19 - 1.59 * wind - 0.59 * strike, 0, -0.131 - 0.114 * wind + 0.325 * strike);
    club.rotation.x = 1.51 + 0.042 * breath + 0.38 * wind + 1.82 * strike;
    claw.rotation.x = -0.11 - 0.18 * wind + 0.54 * strike + 0.077 * breath;
  };
  pose({ time: 0, dt: 0, cast: 0, strike: 0, windingUp: false, bloodied: false });
  return pose;
}
