import * as THREE from 'three';
import { geo, group, mirrored } from '../kit';
import { cloth, hardware, panel, piping, type Pattern } from '../heroes/surfaces';
import { bone, joint } from './colossusBone';
import { BRASS, TAU } from './relics';

export const gilt = '#eabc72',
  ebony = '#211b2b';

/** A fluted skirt below a separately articulated torso. */
export function habit(root: THREE.Group, body: THREE.Group, base: string, lining: string, edge: string) {
  const waist = body.position.y;
  const skirt: Pattern = (u, v) => {
    const a = u * TAU,
      r = 0.154 + 0.119 * v * v + 0.024 * v * Math.cos(10 * a);
    return [r * Math.sin(a), (waist + 0.056) * (1 - v) + 0.014 * v * (1 - Math.cos(5 * a)), r * Math.cos(a)];
  };
  panel(root, skirt, 80, 10, base, (u) => 0.92 + 0.24 * Math.cos(10 * TAU * u));
  for (const v of [0.851, 0.946]) piping(root, (u) => skirt(u, v), edge, 0.009, 80);
  for (let i = 0; i < 10; i++) {
    const fold = group(root, undefined, [0, (i * TAU) / 10, 0]);
    const length = waist * (i === 0 ? 0.814 : 0.52 + 0.135 * (i % 2));
    const flap: Pattern = (u, v) => [
      (u - 0.5) * (0.116 + 0.057 * v),
      waist - v * (length - 0.129 * Math.abs(u - 0.5)),
      0.174 + 0.035 * v + (0.107 * v * v * length) / waist + 0.009 * Math.sin(u * Math.PI),
    ];
    panel(fold, flap, 8, 7, i % 2 ? base : lining, (u) => 0.79 + 0.25 * Math.sin(u * Math.PI));
    if (i === 0) for (const side of [0, 1]) piping(fold, (t) => flap(side, t), gilt, 0.007);
    hardware(fold, geo.octa(0.023), edge, flap(0.5, 0.86), undefined, [0.72, 1.81, 0.56]);
  }
  cloth(body, geo.cyl(0.205, 0.169, 0.314, 16), base, [0, 0.134, 0]);
  hardware(root, geo.cyl(0.199, 0.206, 0.074, 16), ebony, [0, waist, 0]);
  for (const y of [-0.036, 0.036]) hardware(root, geo.torus(0.201, 0.009, TAU, 16), edge, [0, waist + y, 0], [Math.PI / 2, 0, 0]);
  hardware(root, geo.torus(0.049, 0.013, TAU, 8), BRASS, [0, waist, 0.214]);
}

/** Local origin at the staff grip. */
export function staffArm(body: THREE.Group, base: string, edge: string) {
  const arm = group(body, [-0.188, 0.259, 0]);
  bone(
    arm,
    [
      [0, 0, 0, 0.085],
      [-0.117, -0.203, 0.043, 0.077],
      [-0.158, -0.161, 0.228, 0.099],
    ],
    { tint: base },
  );
  const grip = group(arm, [-0.165, -0.145, 0.301]);
  hardware(grip, geo.cyl(0.098, 0.093, 0.062, 12), edge, [0.013, -0.024, -0.097], [1.26, -0.19, 0]);
  joint(grip, [0, 0, -0.032], [0.062, 0.064, 0.053]);
  for (let i = -1; i <= 1; i++) joint(grip, [0, 0.034 * i, 0.024], [0.055, 0.019, 0.031], '#e2d3b9');
  return grip;
}

export function crook(grip: THREE.Group, below: number, above: number) {
  cloth(grip, geo.cyl(0.028, 0.024, below + above, 10), ebony, [0, (above - below) / 2, 0]);
  for (const y of [-below + 0.024, -0.098, 0.098, above - 0.08, above])
    hardware(grip, geo.cyl(0.037, 0.037, 0.039, 10), BRASS, [0, y, 0]);
  mirrored((s) => hardware(grip, geo.octa(0.045), gilt, [s * 0.026, above - 0.039, 0], undefined, [0.49, 1.53, 0.57]));
}
