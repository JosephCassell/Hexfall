import * as THREE from 'three';
import { geo, group, mirrored } from '../kit';
import { cloth, hardware } from '../heroes/surfaces';
import { bone, joint } from './colossusBone';
import { BRASS, TAU } from './relics';

export const iron = '#354158';
export const trim = '#e2b46b';

// Both guards pivot at the pelvis. Keep their feet planted during the attack.
export function guardFrame(root: THREE.Group, body: THREE.Group, tint: string, heavy: boolean) {
  const width = heavy ? 0.214 : 0.112,
    mass = heavy ? 1.68 : 1,
    hip = body.position.y;
  mirrored((s) => {
    const x = s * width,
      z = s * 0.057;
    const leg = group(root, [x, 0, z]);
    const r = 0.041 * mass;
    bone(
      leg,
      [
        [0, 0.054, -0.036, r],
        [0, 0.157, -0.016, 0.026 * mass],
        [0, hip * 0.53, 0.047, r],
        [0, hip * 0.76, 0.014, r * 0.79],
        [-x * 0.27, hip, -z, r * 1.38],
      ],
      { tint },
    );
    joint(leg, [0, hip * 0.53, 0.052], [r * 1.34, r * 1.39, r * 1.25]);
    hardware(leg, geo.octa(r * 1.33), iron, [0, hip * 0.53, r + 0.057], undefined, [1, 1.24, 0.59]);
    hardware(leg, geo.cyl(r * 1.29, r * 1.13, 0.079, 9), iron, [0, 0.142, -0.011], [0.43, 0, 0]);
    hardware(leg, geo.cyl(r * 1.35, r * 1.34, 0.019, 9), BRASS, [0, 0.174, 0.005], [0.43, 0, 0]);
    joint(leg, [0, r, 0], [1.35 * r, r, 1.9 * r]);
    for (let i = -1; i <= 1; i++) joint(leg, [i * r, 0.56 * r, 1.86 * r], [0.56 * r, 0.55 * r, 1.37 * r], tint);
    joint(root, [x * 0.66, hip, 0], [r * 1.88, r * 1.46, 2 * r]);
    for (let i = 0; i < 5; i++) {
      const y = (heavy ? 0.508 : 0.346) - i * (heavy ? 0.072 : 0.047);
      const size = (heavy ? 0.32 : 0.165) * (1 - 0.082 * i);
      const thickness = (heavy ? 0.031 : 0.018) - i * 0.001;
      bone(
        body,
        [
          [0, y, -size * 0.64, thickness],
          [s * size * 0.83, y, -size * 0.43, thickness],
          [s * size, y - 0.014, size * 0.21, thickness],
          [s * size * 0.64, y - 0.039, size * 0.64, thickness],
          [s * (heavy ? 0.062 : 0.017), y - 0.068, size * 0.79, thickness * 0.86],
        ],
        { rib: true, tint },
      );
    }
  });
  const h = heavy ? 0.59 : 0.43;
  for (let i = 0; i < 10; i++) {
    const t = i / 9;
    joint(body, [0, h * t, -0.035 * mass - 0.061 * mass * Math.sin(t * Math.PI)], [0.053 * mass, 0.038 * mass, 0.066 * mass]);
  }
  bone(
    body,
    [
      [0, 0.06, 0.06 * mass, 0.02 * mass],
      [0, h * 0.68, 0.111 * mass, 0.032 * mass],
      [0, h * 0.84, 0.126 * mass, 0.042 * mass],
    ],
    { tint },
  );
  const belt = heavy ? 0.262 : 0.152;
  cloth(root, geo.cyl(belt, belt + 0.013, 0.081, 16), '#4d2930', [0, hip + 0.025, 0]);
  hardware(root, geo.torus(belt, 0.011, TAU, 16), BRASS, [0, hip + 0.064, 0], [Math.PI / 2, 0, 0]);
  hardware(root, geo.octa(0.06 * mass), trim, [0, hip + 0.027, belt], undefined, [1, 0.85, 0.36]);
}
