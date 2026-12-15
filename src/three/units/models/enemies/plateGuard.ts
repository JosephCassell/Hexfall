import * as THREE from 'three';
import { geo, group, mirrored, node } from '../kit';
import { hardware, cloth, panel, piping, type Pattern } from '../heroes/surfaces';
import { TAU } from './relics';

export const mail = '#1c1c31';

// Plate skirts overlap at the waist so the torso can pivot independently.
export function harness(root: THREE.Group, plate: string, trim: string, sash: string, heavy: boolean) {
  const hip = heavy ? 0.605 : 0.49,
    mass = heavy ? 1.25 : 1;
  const body = node(root, 'breastplate', [0, hip, 0]);
  body.scale.setScalar(mass);
  hardware(
    body,
    geo.lathe(
      [
        [0.001, -0.046],
        [0.177, -0.036],
        [0.234, 0.246],
        [0.206, 0.346],
        [0.114, 0.391],
        [0.001, 0.398],
      ],
      12,
    ),
    plate,
    undefined,
    undefined,
    [1.19, 1, 0.86],
  );
  for (let i = 0; i < 3; i++) {
    hardware(
      body,
      geo.cyl(0.181 + i * 0.016, 0.195 + i * 0.016, 0.073, 12),
      i === 2 ? plate : mail,
      [0, i * 0.061, 0],
      undefined,
      [1.15, 1, 0.91],
    );
    hardware(
      body,
      geo.torus(0.193 + i * 0.016, 0.009, TAU, 12),
      trim,
      [0, i * 0.061 - 0.035, 0],
      [1.57, 0, 0],
      [1.15, 0.91, 1],
    );
  }
  cloth(body, geo.torus(0.161, 0.059, TAU, 20), sash, [0, 0.358, 0], [1.45, 0, 0.09], [1.23, 1, 1]);
  hardware(body, geo.octa(0.069), trim, [0, 0.247, 0.211], undefined, [1, 1.36, 0.53]);
  mirrored((s) => {
    const leg = node(root, 'boot' + s, [s * mass * 0.151, hip, s * 0.043]);
    leg.scale.setScalar(mass);
    cloth(leg, geo.cyl(0.092, 0.074, 0.417, 10), mail, [0, -0.189, 0]);
    hardware(leg, geo.cyl(0.105, 0.079, 0.212, 10), plate, [0, -0.31, 0]);
    hardware(leg, geo.octa(0.115), mail, [0, -0.212, 0.071], undefined, [1, 1.31, 0.65]);
    hardware(leg, geo.octa(0.048), trim, [0, -0.212, 0.138]);
    hardware(leg, geo.cyl(0.091, 0.095, 0.032, 10), trim, [0, -0.394, 0]);
    const sole = group(leg, [0, -hip / mass, 0]);
    hardware(sole, geo.cyl(0.103, 0.109, 0.058, 10), mail, [0, 0.029, 0.045], undefined, [1, 1, 1.52]);
    for (let i = 0; i < 3; i++)
      hardware(
        sole,
        geo.sphere(0.11, 10, 6),
        i === 1 ? trim : plate,
        [0, 0.101 - 0.017 * i, 0.002 + 0.054 * i],
        undefined,
        [1, 0.594, 0.94],
      );
    const pauldron = group(body, [s * 0.287, 0.312, 0], [0, 0, -s * 0.307]);
    for (let i = 0; i < 3; i++) {
      const r = 0.156 - 0.01 * i;
      hardware(pauldron, geo.dome(r, 12, 6), i === 1 ? mail : plate, [0, 0.057 * i - 0.108, 0]);
      hardware(pauldron, geo.torus(r, 0.012, TAU, 12), trim, [0, 0.057 * i - 0.108, 0], [1.57, 0, 0]);
    }
    piping(body, (t) => [s * 0.21 * t, 0.223 + 0.083 * t * t, 0.219 - 0.075 * t * t], trim, 0.015);
  });
  const tab: Pattern = (u, v) => [
    (u - 0.5) * 0.172,
    -0.04 - v * (0.316 - 0.142 * Math.abs(u - 0.5)),
    0.189 + 0.082 * v + 0.013 * Math.cos(u * 9),
  ];
  panel(body, tab, 16, 9, sash, (u) => 0.89 + 0.21 * Math.cos(9 * u));
  piping(body, (u) => tab(u, 0.89), trim, 0.009);
  return body;
}

// Cambered face, raised rim and return flange share the same outline.
export function shieldFace(parent: THREE.Group, plate: string, trim: string, pointed: boolean) {
  const face: Pattern = (u, v) => {
    const x = 2 * u - 1;
    return [
      x * (0.262 - 0.044 * v),
      0.428 - 0.816 * v + Math.abs(x) * (pointed ? 0.315 * v - 0.124 : 0.046 * v - 0.067),
      0.085 * (1 - x * x),
    ];
  };
  panel(parent, face, 16, 12, plate, (u) => 0.72 + 0.28 * Math.cos(13 * u), true);
  for (const edge of [0, 1]) {
    for (const cut of [(t: number) => face(edge, t), (t: number) => face(t, edge)]) {
      panel(
        parent,
        (u, v) => {
          const [x, y, z] = cut(u);
          return [x, y, z - 0.052 * v];
        },
        16,
        2,
        mail,
        () => 0.8,
        true,
      );
      piping(parent, cut, trim, 0.019);
    }
  }
  for (const u of [0.06, 0.94])
    for (const v of [0.085, 0.36, 0.65, 0.924]) hardware(parent, geo.sphere(0.018, 8, 6), trim, face(u, v));
}
