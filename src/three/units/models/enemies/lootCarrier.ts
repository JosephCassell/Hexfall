import * as THREE from 'three';
import { anchor, ANCHOR_HAND, ANCHOR_HEAD, geo, glow, group, mirrored, node, part, type ModelSpec } from '../kit';
import type { ModelPose } from '../types';
import { cloth, hardware, panel } from '../heroes/surfaces';
import { bone, joint } from './colossusBone';
import { BRASS, TAU, flame } from './relics';

const leather = '#512932',
  teal = '#16787b',
  gold = '#ffbf42';
export function lootCarrier(color: string): ModelSpec {
  const root = new THREE.Group();
  mirrored((s) => {
    const leg = node(root, 'boot' + s, [s * 0.117, 0.285, 0]);
    cloth(leg, geo.cyl(0.074, 0.048, 0.22, 9), '#292035', [0, -0.105, 0]);
    cloth(leg, geo.sphere(0.08), leather, [0, -0.222, 0.032], undefined, [0.92, 0.78, 1.53]);
    hardware(leg, geo.cyl(0.068, 0.065, 0.032, 10), BRASS, [0, -0.172, 0]);
    bone(
      leg,
      [
        [0, -0.22, 0.08, 0.05],
        [s * 0.02, -0.22, 0.152, 0.031],
        [s * 0.03, -0.169, 0.18, 0.003],
      ],
      { tint: leather },
    );
  });
  const body = node(root, 'pilferer', [0, 0.3, 0]);
  cloth(body, geo.cyl(0.156, 0.22, 0.407, 16), '#343046', [0, 0.183, 0.05], [0.21, 0, 0]);
  for (let i = 0; i < 12; i++) {
    const fold = group(body, undefined, [0, (i * TAU) / 12, 0]);
    panel(
      fold,
      (u, v) => [
        (u - 0.5) * (0.092 + 0.055 * v),
        0.19 - v * (0.21 + 0.046 * Math.sin(i * 7)) + 0.033 * v * Math.abs(u - 0.5),
        0.186 + 0.055 * v + 0.05 * Math.cos((i * TAU) / 12) + 0.009 * Math.sin(u * 6),
      ],
      6,
      5,
      i % 2 ? '#215155' : '#17686c',
      (u) => 0.9 + 0.14 * Math.sin(u * 6),
    );
  }
  cloth(body, geo.cyl(0.207, 0.22, 0.071, 16), leather, [0, 0.18, 0.05], [0.14, 0, -0.09]);
  hardware(body, geo.torus(0.039, 0.011, TAU, 10), gold, [0, 0.18, 0.265]);
  const head = node(body, 'watch', [0, 0.51, 0.184]);
  cloth(head, geo.sphere(0.19, 18, 14), '#302338', [0, 0.022, -0.018], undefined, [1, 1.09, 1.04]);
  joint(head, [0, 0, 0.085], [0.152, 0.154, 0.107], '#100d1a');
  mirrored((s) => {
    bone(
      head,
      [
        [0, 0.178, 0.143, 0.032],
        [s * 0.124, 0.112, 0.122, 0.042],
        [s * 0.164, -0.047, 0.084, 0.04],
        [s * 0.15, -0.14, 0.085, 0.024],
      ],
      { tint: '#583345' },
    );
    bone(
      head,
      [
        [0, 0.163, 0.177, 0.009],
        [s * 0.119, 0.103, 0.161, 0.009],
        [s * 0.147, -0.067, 0.117, 0.008],
      ],
      { tint: gold },
    );
    part(head, geo.sphere(0.03), glow(color, 2.4), [s * 0.065, 0.015, 0.183], [0, 0, s * 0.26], [0.78, 1.25, 0.63]);
  });
  hardware(head, geo.octa(0.037), gold, [0, 0.16, 0.187], undefined, [0.75, 1.42, 0.45]);
  for (let i = 0; i < 3; i++)
    cloth(
      head,
      geo.torus(0.168 + i * 0.01, 0.044, TAU, 20),
      i === 1 ? '#125659' : teal,
      [0, -0.083 - i * 0.048, 0.042],
      [1.49, 0, i % 2 ? 0.22 : -0.18],
    );
  const pack = node(body, 'hoard', [0.065, 0.36, -0.199]);
  cloth(pack, geo.sphere(0.31, 24, 16), '#a23b36', undefined, undefined, [1, 1.12, 0.96]);
  for (let i = 0; i < 8; i++) {
    const seam = group(pack, undefined, [0, (i * TAU) / 8, 0]);
    cloth(
      seam,
      geo.tube(
        [
          [0, -0.316, 0.106],
          [0, -0.208, 0.248],
          [0, 0, 0.302],
          [0, 0.213, 0.246],
          [0, 0.29, 0.17],
        ],
        0.017,
        14,
        6,
      ),
      leather,
    );
    for (let j = -2; j <= 2; j++)
      hardware(seam, geo.box(0.052, 0.009, 0.011), BRASS, [0, 0.077 * j, 0.321 - 0.009 * j * j], [0, 0, 0.34]);
  }
  for (const y of [0.236, 0.267]) hardware(pack, geo.torus(0.223, 0.021, TAU, 22), BRASS, [0, y, 0], [Math.PI / 2, 0, 0]);
  for (let i = 0; i < 21; i++) {
    const a = i * 2.4,
      r = 0.205 * Math.sqrt(i / 21);
    hardware(
      pack,
      geo.cyl(0.055, 0.055, 0.021, 12),
      i % 3 ? gold : '#e99024',
      [Math.sin(a) * r, 0.369 - 0.32 * r, Math.cos(a) * r],
      [Math.sin(i), i, 0.6 * Math.cos(i)],
    );
  }
  const crown = group(pack, [0.082, 0.349, 0], [0.1, 0, -0.31]);
  hardware(crown, geo.cyl(0.098, 0.082, 0.085, 12), gold);
  for (let i = 0; i < 6; i++) {
    const tip = group(crown, undefined, [0, (i * TAU) / 6, 0]);
    hardware(tip, geo.cone(0.046, 0.107, 4), gold, [0, 0.086, 0.089], [0.25, 0, 0]);
    part(tip, geo.octa(0.02), glow('#24edcb', 1.38), [0, 0.018, 0.098]);
  }
  part(pack, geo.octa(0.086), glow('#22e6ca', 1.38), [-0.115, 0.379, -0.01], [0, 0, 0.4], [0.8, 1.48, 0.8]);
  mirrored((s) => {
    cloth(
      body,
      geo.tube(
        [
          [s * 0.182, 0.515, -0.107],
          [s * 0.212, 0.42, 0.117],
          [s * 0.168, 0.31, 0.211],
          [s * 0.079, 0.19, 0.231],
        ],
        0.031,
        12,
        7,
      ),
      leather,
    );
    hardware(body, geo.torus(0.038, 0.009, TAU, 12), gold, [s * 0.185, 0.329, 0.235]);
  });
  bone(
    body,
    [
      [0.18, 0.384, 0.07, 0.075],
      [0.293, 0.201, 0.163, 0.057],
      [0.203, 0.308, 0.275, 0.042],
    ],
    { tint: teal },
  );
  const arm = node(body, 'weapon', [-0.18, 0.381, 0.083]);
  bone(
    arm,
    [
      [0, 0, 0, 0.076],
      [-0.122, -0.164, 0.048, 0.061],
      [-0.166, -0.114, 0.237, 0.045],
    ],
    { tint: teal },
  );
  mirrored((s) => {
    const hand = group(s === 1 ? body : arm, s === 1 ? [0.206, 0.316, 0.268] : [-0.166, -0.114, 0.237]);
    joint(hand, [0, 0, 0], [0.055, 0.054, 0.048], leather);
    for (let j = -1; j <= 1; j++) joint(hand, [0, j * 0.026, 0.037], [0.043, 0.015, 0.018], '#e3c19a');
  });
  const lamp = node(arm, 'lantern', [-0.166, -0.114, 0.237]);
  hardware(lamp, geo.torus(0.054, 0.009, TAU, 14), BRASS, [0, -0.045, 0]);
  hardware(lamp, geo.cyl(0.033, 0.099, 0.055, 8), gold, [0, -0.126, 0]);
  hardware(lamp, geo.cyl(0.096, 0.058, 0.043, 8), gold, [0, -0.31, 0]);
  mirrored((s) => hardware(lamp, geo.cyl(0.009, 0.009, 0.17, 6), BRASS, [s * 0.079, -0.218, 0]));
  flame(lamp, [0, -0.29, 0], color, 0.86);
  anchor(lamp, ANCHOR_HAND, [0, -0.2, 0]);
  anchor(root, ANCHOR_HEAD, [0, 1.16, 0]);
  return { root, height: 1.16, radius: 0.37, bindPose };
}
function bindPose(root: THREE.Group) {
  const find = (n: string) => root.getObjectByName(n)!;
  const body = find('pilferer'),
    head = find('watch'),
    pack = find('hoard'),
    arm = find('weapon'),
    lamp = find('lantern'),
    left = find('boot-1'),
    right = find('boot1');
  const pose = ({ time, step = 0, blink = 0 }: ModelPose) => {
    const stride = step * Math.sin(time * 15),
      bounce = step * Math.abs(Math.sin(time * 15)),
      breath = Math.sin(time * 3);
    left.rotation.x = 0.65 * stride;
    right.rotation.x = -0.65 * stride;
    body.position.y = 0.3 + 0.012 * breath + 0.036 * bounce;
    body.rotation.set(0.075 * step + 0.1 * blink, 0, 0.047 * stride);
    head.rotation.y = 0.32 * Math.sin(time * 1.83) + 0.44 * step;
    pack.rotation.set(-0.23 + 0.035 * breath - 0.17 * bounce, 0, -0.14 + 0.08 * stride);
    arm.rotation.x = -0.15 + 0.395 * stride;
    lamp.rotation.x = -arm.rotation.x + 0.135 * breath + 0.24 * step * Math.cos(time * 15);
  };
  pose({ time: 0, dt: 0, cast: 0, strike: 0, windingUp: false, bloodied: false });
  return pose;
}
