import * as THREE from 'three';
import { anchor, ANCHOR_HAND, ANCHOR_HEAD, geo, glow, group, mirrored, node, part, type ModelSpec } from '../kit';
import type { ModelPose } from '../types';
import { cloth, hardware, panel, piping, type Pattern } from '../heroes/surfaces';
import { bone, joint } from './colossusBone';
import { BRASS, TAU, flame } from './relics';

const soot = '#29222b',
  red = '#993328',
  ash = '#dec2a8',
  iron = '#45383b',
  hot = '#ff6419';
function cassock(root: THREE.Group) {
  const robe: Pattern = (u, v) => {
    const a = TAU * u,
      r = 0.15 + 0.124 * v * v + 0.018 * v * Math.cos(12 * a);
    return [r * Math.sin(a), 0.589 * (1 - v) + 0.018 * v * (1 + Math.cos(a * 6)), r * Math.cos(a)];
  };
  panel(root, robe, 96, 10, soot, (u) => 0.91 + 0.22 * Math.cos(u * TAU * 12));
  for (const v of [0.86, 0.943]) piping(root, (u) => robe(u, v), BRASS, 0.007, 96);
  for (let i = 0; i < 12; i++) {
    const panelRoot = group(root, undefined, [0, (i * TAU) / 12, 0]);
    const length = i === 0 ? 0.42 : 0.239 + 0.046 * (i % 2);
    panel(
      panelRoot,
      (u, v) => [
        (u - 0.5) * (0.082 + v * 0.048),
        0.563 - v * (length - 0.104 * Math.abs(u - 0.5)),
        0.162 + 0.119 * v * v * (length / 0.42) + 0.012 * Math.sin(Math.PI * u),
      ],
      8,
      8,
      i === 0 ? red : '#593137',
      (u) => 0.8 + 0.26 * Math.sin(u * Math.PI),
    );
    hardware(
      panelRoot,
      geo.octa(0.024),
      BRASS,
      [0, 0.616 - length, 0.172 + (0.102 * length) / 0.42],
      undefined,
      [0.72, 1.47, 0.56],
    );
  }
  hardware(root, geo.cyl(0.184, 0.187, 0.078, 16), iron, [0, 0.535, 0]);
  for (const y of [0.5, 0.567]) hardware(root, geo.torus(0.185, 0.009, TAU, 16), BRASS, [0, y, 0], [Math.PI / 2, 0, 0]);
  hardware(root, geo.torus(0.047, 0.012, TAU, 8), BRASS, [0, 0.53, 0.191]);
  part(root, geo.octa(0.029), glow(hot, 1.55), [0, 0.53, 0.195], undefined, [0.7, 1.23, 0.5]);
}
function mask(body: THREE.Group, color: string) {
  const head = node(body, 'pyreMask', [0, 0.458, 0.028]);
  cloth(head, geo.sphere(0.187, 20, 16), soot, [0, 0.038, -0.033], undefined, [1.01, 1.21, 1.04]);
  bone(
    head,
    [
      [0, 0.095, -0.057, 0.161],
      [0, 0.223, -0.091, 0.104],
      [0, 0.31, -0.17, 0.008],
    ],
    { tint: soot },
  );
  joint(head, [0, 0.01, 0.079], [0.151, 0.167, 0.116], '#190f18');
  mirrored((s) => {
    bone(
      head,
      [
        [0, 0.205, 0.119, 0.046],
        [s * 0.149, 0.109, 0.093, 0.051],
        [s * 0.163, -0.041, 0.064, 0.048],
        [s * 0.123, -0.166, 0.097, 0.032],
      ],
      { tint: red },
    );
    hardware(
      head,
      geo.tube(
        [
          [0, 0.177, 0.163],
          [s * 0.137, 0.088, 0.137],
          [s * 0.15, -0.045, 0.106],
          [s * 0.116, -0.136, 0.135],
        ],
        0.011,
        18,
        6,
      ),
      BRASS,
    );
    hardware(
      head,
      geo.slab(
        [
          [0, 0.096],
          [s * 0.123, 0.044],
          [s * 0.129, -0.058],
          [s * 0.068, -0.136],
          [0, -0.169],
        ],
        0.022,
        0.005,
      ),
      ash,
      [0, 0.006, 0.2],
      [0, s * 0.5, 0],
    );
    joint(head, [s * 0.062, 0.022, 0.193], [0.061, 0.033, 0.023], iron, [0, s * 0.46, s * 0.3]);
    part(head, geo.sphere(0.027, 12, 7), glow(color, 2.2), [s * 0.06, 0.023, 0.21], [0, s * 0.46, s * 0.3], [1.32, 0.54, 0.58]);
    for (let i = 0; i < 2; i++)
      hardware(
        head,
        geo.box(0.011, 0.079 - i * 0.02, 0.012),
        iron,
        [s * (0.021 + 0.031 * i), -0.081, 0.22 - i * 0.016],
        [0, s * 0.5, s * 0.074],
      );
  });
  hardware(head, geo.octa(0.059), BRASS, [0, 0.134, 0.178], undefined, [0.75, 1.54, 0.37]);
  part(head, geo.octa(0.033), glow(hot, 1.65), [0, 0.14, 0.2], undefined, [0.63, 1.65, 0.32]);
}
function brazier(body: THREE.Group, color: string) {
  const arm = node(body, 'weapon', [-0.18, 0.246, 0]);
  bone(
    arm,
    [
      [0, 0, 0, 0.084],
      [-0.117, -0.188, 0.048, 0.073],
      [-0.196, -0.119, 0.261, 0.08],
    ],
    { tint: soot },
  );
  hardware(arm, geo.cyl(0.084, 0.083, 0.067, 12), BRASS, [-0.173, -0.141, 0.208], [1.26, -0.32, 0]);
  const staff = node(arm, 'brazier', [-0.208, -0.112, 0.306]);
  hardware(staff, geo.cyl(0.026, 0.029, 1.155, 10), iron, [0, -0.095, 0]);
  for (const y of [-0.65, -0.093, 0.091, 0.304, 0.421]) hardware(staff, geo.cyl(0.039, 0.04, 0.037, 10), BRASS, [0, y, 0]);
  for (let i = -1; i <= 1; i++) joint(staff, [0, 0.034 * i, 0.016], [0.054, 0.019, 0.035], ash);
  hardware(staff, geo.cyl(0.121, 0.039, 0.105, 10), iron, [0, 0.485, 0]);
  hardware(staff, geo.torus(0.12, 0.015, TAU, 10), BRASS, [0, 0.535, 0], [Math.PI / 2, 0, 0]);
  for (let i = 0; i < 6; i++) {
    const prong = group(staff, undefined, [0, (i * TAU) / 6, 0]);
    hardware(
      prong,
      geo.slab(
        [
          [-0.022, 0],
          [0.022, 0],
          [0.026, 0.094],
          [0, 0.154],
          [-0.026, 0.094],
        ],
        0.014,
        0.004,
      ),
      iron,
      [0, 0.519, 0.112],
      [0.129, 0, 0],
    );
    part(prong, geo.octa(0.021), glow(hot, 1.55), [0, 0.606, 0.137], undefined, [0.63, 1.4, 0.4]);
  }
  const fire = node(staff, 'pyre', [0, 0.531, 0]);
  flame(fire, [0, 0, 0], color, 1.38);
  mirrored((s) => flame(fire, [s * 0.062, -0.004, 0], hot, 0.86));
  const sparks = node(staff, 'sparks', [0, 0.702, 0]);
  for (let i = 0; i < 7; i++)
    part(
      sparks,
      geo.octa(0.011),
      glow(color, 2),
      [0.084 * Math.sin(i * 4), i * 0.021, 0.071 * Math.cos(i * 4)],
      undefined,
      [0.73, 1.53, 0.74],
    );
}

export function ashInitiate(color: string): ModelSpec {
  const root = new THREE.Group();
  cassock(root);
  const body = node(root, 'acolyte', [0, 0.54, 0]);
  cloth(body, geo.cyl(0.164, 0.163, 0.299, 14), red, [0, 0.14, 0]);
  cloth(body, geo.cape(0.398, 0.631, 0.215, 1.37, 0.061), red, [0, 0.308, -0.16]);
  for (let i = 0; i < 3; i++) {
    const ring = group(body, [0, 0.303 - 0.055 * i, 0], [0, 0, 0.032 * (i - 1)]);
    cloth(ring, geo.cyl(0.136 + 0.033 * i, 0.224 + 0.032 * i, 0.09, 16), i === 1 ? red : soot);
    hardware(ring, geo.torus(0.22 + 0.032 * i, 0.009, TAU, 16), BRASS, [0, -0.043, 0], [Math.PI / 2, 0, 0]);
  }
  mask(body, color);
  brazier(body, color);
  const hand = node(body, 'offering', [0.189, 0.211, 0]);
  bone(
    hand,
    [
      [0, 0, 0, 0.081],
      [0.112, -0.19, 0.053, 0.077],
      [0.116, -0.162, 0.242, 0.092],
    ],
    { tint: soot },
  );
  hardware(hand, geo.cyl(0.094, 0.095, 0.067, 12), BRASS, [0.116, -0.17, 0.207], [1.36, 0, 0]);
  joint(hand, [0.116, -0.15, 0.297], [0.066, 0.037, 0.09], ash);
  for (let i = -1; i <= 1; i++)
    bone(
      hand,
      [
        [0.116 + 0.033 * i, -0.151, 0.346, 0.017],
        [0.116 + 0.041 * i, -0.126, 0.393, 0.014],
        [0.116 + 0.037 * i, -0.085, 0.392, 0.005],
      ],
      { tint: ash },
    );
  const cinder = node(hand, 'cinder', [0.116, -0.044, 0.328]);
  flame(cinder, [0, 0, 0], color, 0.83);
  anchor(cinder, ANCHOR_HAND, [0, 0.058, 0]);
  anchor(root, ANCHOR_HEAD, [0, 1.33, 0]);
  return { root, height: 1.33, radius: 0.37, bindPose };
}
function bindPose(root: THREE.Group) {
  const find = (n: string) => root.getObjectByName(n)!;
  const body = find('acolyte'),
    head = find('pyreMask'),
    arm = find('weapon'),
    staff = find('brazier'),
    fire = find('pyre'),
    sparks = find('sparks'),
    hand = find('offering'),
    cinder = find('cinder');
  const pose = ({ time, cast, shotProgress, step = 0 }: ModelPose) => {
    const t = shotProgress ?? 0,
      smooth = THREE.MathUtils.smoothstep,
      breath = Math.sin(time * 2.4);
    const launch = shotProgress === undefined ? cast : smooth(t, 0, 0.35) * (1 - smooth(t, 0.49, 1));
    body.rotation.y = 0.079 * breath - 0.23 * launch;
    head.rotation.y = -body.rotation.y + 0.132 * Math.sin(time);
    arm.rotation.x = -0.097 * step - 0.179 * cast;
    staff.rotation.x = -arm.rotation.x;
    fire.scale.y = 1 + 0.094 * Math.sin(time * 8) + 0.06 * Math.sin(time * 13) + 0.27 * cast;
    sparks.rotation.y = time * 1.85;
    sparks.position.y = 0.702 + 0.028 * Math.sin(time * 4) + 0.055 * cast;
    hand.rotation.x = -0.08 - 0.047 * breath - 0.63 * launch;
    cinder.rotation.x = -hand.rotation.x;
    cinder.position.y = -0.044 + 0.014 * breath;
    cinder.scale.setScalar((1 + 0.56 * launch) * (1 - 0.99 * smooth(t, 0.35, 0.42) * (1 - smooth(t, 0.62, 1))));
  };
  pose({ time: 0, dt: 0, cast: 0, strike: 0, windingUp: false, bloodied: false });
  return pose;
}
