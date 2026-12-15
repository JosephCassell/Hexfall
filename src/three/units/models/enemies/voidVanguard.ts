import * as THREE from 'three';
import { anchor, ANCHOR_HAND, ANCHOR_HEAD, geo, glow, mirrored, node, part, type ModelSpec } from '../kit';
import type { ModelPose } from '../types';
import { hardware, piping, panel, type Pattern } from '../heroes/surfaces';
import { bone } from './colossusBone';
import { TAU } from './relics';
import { harness, mail, shieldFace } from './plateGuard';

const dark = '#24203b',
  silver = '#b6aedf',
  violet = '#b65aff',
  cloak = '#532388';

function crown(body: THREE.Group, color: string) {
  const helm = node(body, 'crown', [0, 0.488, 0.041]);
  hardware(
    helm,
    geo.lathe(
      [
        [0.001, -0.169],
        [0.122, -0.108],
        [0.163, 0.046],
        [0.116, 0.166],
        [0.001, 0.205],
      ],
      8,
    ),
    dark,
    undefined,
    undefined,
    [1, 1, 1.15],
  );
  mirrored((s) => {
    bone(
      helm,
      [
        [s * 0.124, 0.044, -0.018, 0.056],
        [s * 0.219, 0.121, -0.058, 0.046],
        [s * 0.239, 0.236, -0.084, 0.028],
        [s * 0.19, 0.32, -0.032, 0.002],
      ],
      { tint: color, horn: true },
    );
    hardware(helm, geo.octa(0.074), silver, [s * 0.155, 0.064, -0.024], undefined, [0.93, 1.09, 0.92]);
    hardware(helm, geo.octa(0.074), mail, [s * 0.069, -0.012, 0.144], [0, s * 0.46, s * 0.31], [1.16, 0.52, 0.39]);
    part(
      helm,
      geo.octa(0.055),
      glow(violet, 1.85),
      [s * 0.061, -0.014, 0.172],
      [0, s * 0.45, s * 0.32],
      [1.08, 0.235, 0.27],
    );
    piping(helm, (t) => [s * (0.013 + 0.132 * t), 0.009 + 0.078 * t, 0.199 - 0.124 * t], silver, 0.013);
    hardware(helm, geo.octa(0.059), color, [s * 0.085, -0.079, 0.116], [0.29, s * 0.38, -s * 0.42], [0.63, 1.69, 0.35]);
  });
  hardware(helm, geo.octa(0.047), silver, [0, 0.038, 0.182], undefined, [0.78, 3.46, 0.54]);
  part(helm, geo.octa(0.032), glow(violet, 1.85), [0, 0.098, 0.197], undefined, [0.77, 1.86, 0.51]);
}

function tower(body: THREE.Group, color: string) {
  const shield = node(body, 'bulwark', [0.286, -0.042, 0.317]);
  shieldFace(shield, dark, silver, true);
  mirrored((s) => {
    for (let i = 0; i < 3; i++) {
      const y = 0.207 - 0.165 * i;
      piping(
        shield,
        (t) => [s * 0.211 * t, y - 0.113 + 0.166 * t, 0.1 - 0.062 * t * t],
        i === 1 ? color : silver,
        0.019,
      );
    }
    hardware(shield, geo.octa(0.072), color, [s * 0.179, 0.297, 0.045], [0, 0, -s * 0.363], [0.92, 2.29, 0.68]);
  });
  hardware(shield, geo.octa(0.146), mail, [0, 0.032, 0.114], undefined, [1, 2.35, 0.47]);
  hardware(shield, geo.octa(0.107), silver, [0, 0.032, 0.166], undefined, [1, 2.12, 0.34]);
  hardware(shield, geo.octa(0.091), color, [0, 0.032, 0.191], undefined, [1, 2.09, 0.34]);
  part(shield, geo.octa(0.05), glow(violet, 1.85), [0, 0.032, 0.221], undefined, [1, 2.44, 0.39]);
  const ward = node(shield, 'ward', [0, 0.032, 0.236]);
  part(ward, geo.torus(0.167, 0.012, TAU, 4), glow(violet, 1.85), undefined, undefined, [1, 1.81, 1]);
}

function axe(arm: THREE.Group, color: string) {
  const grip = node(arm, 'halberd', [0, -0.202, 0.233]);
  hardware(grip, geo.cyl(0.026, 0.026, 1.016, 10), mail, [0, 0.14, 0]);
  for (const y of [-0.344, -0.095, 0.094, 0.43, 0.611])
    hardware(grip, geo.cyl(0.041, 0.041, 0.041, 10), silver, [0, y, 0]);
  hardware(grip, geo.octa(0.063), silver, [0, 0.627, 0], undefined, [0.79, 2.89, 0.64]);
  const edge = node(grip, 'rift');
  mirrored((s) => {
    const crescent: Pattern = (u, v) => {
      const y = v - 0.5;
      return [s * (0.018 + 0.153 * u + 0.296 * y * y), 0.526 + y * (0.164 + 0.278 * u), 0.043 * Math.sin(Math.PI * u)];
    };
    panel(grip, crescent, 8, 18, dark, (u) => 0.68 + 0.81 * u, true);
    piping(grip, (t) => crescent(0.78, t), color, 0.018);
    piping(grip, (t) => crescent(1, t), silver, 0.014);
    for (const v of [0, 1]) piping(grip, (t) => crescent(t, v), silver, 0.011);
    part(
      edge,
      geo.tube(
        Array.from({ length: 19 }, (_, i) => crescent(1, i / 18)),
        0.023,
        18,
        6,
      ),
      glow(violet, 1.85),
    );
  });
  hardware(grip, geo.octa(0.085), color, [0, 0.53, 0.017]);
  part(grip, geo.octa(0.053), glow(violet, 1.85), [0, 0.53, 0.079], undefined, [0.79, 1.44, 0.65]);
  anchor(grip, ANCHOR_HAND, [0, 0.533, 0]);
}

export function voidVanguard(color: string): ModelSpec {
  const root = new THREE.Group(),
    body = harness(root, dark, silver, cloak, true);
  crown(body, color);
  tower(body, color);
  const cape = node(body, 'mantle', [0, 0.319, -0.159]);
  const fall: Pattern = (u, v) => [
    (u - 0.5) * (0.554 + 0.25 * v),
    -v * (0.718 + 0.061 * Math.cos(31 * u)),
    -0.171 * v + 0.047 * Math.cos(21 * u) + 0.22 * (u - 0.5) ** 2,
  ];
  panel(cape, fall, 48, 12, cloak, (u, v) => 0.97 + 0.25 * Math.cos(21 * u) - 0.53 * v);
  piping(cape, (u) => fall(u, 0.925), silver, 0.008, 56);
  mirrored((s) => {
    for (let i = 0; i < 3; i++)
      hardware(
        body,
        geo.octa(0.061),
        i === 1 ? color : dark,
        [s * (0.286 + 0.071 * i), 0.454 - 0.037 * i, -0.039],
        [-0.32, 0, -s * (0.37 + 0.286 * i)],
        [0.91, 2.15, 1],
      );
    const arm = node(body, s < 0 ? 'weapon' : 'shieldArm', [s * 0.296, 0.246, 0]);
    bone(
      arm,
      [
        [0, 0, 0, 0.092],
        [s * 0.049, -0.251, 0.056, 0.074],
        [0, -0.206, 0.232, 0.063],
      ],
      { tint: mail },
    );
    hardware(arm, geo.cyl(0.106, 0.079, 0.17, 10), dark, [s * 0.024, -0.228, 0.129], [1.29, -s * 0.23, 0]);
    hardware(arm, geo.cyl(0.102, 0.102, 0.031, 10), silver, [s * 0.024, -0.229, 0.123], [1.29, -s * 0.23, 0]);
    hardware(arm, geo.sphere(0.086, 10, 6), mail, [0, -0.204, 0.23]);
    for (let i = -1; i <= 1; i++) hardware(arm, geo.box(0.113, 0.031, 0.044), silver, [0, -0.204 + i * 0.036, 0.297]);
    if (s < 0) axe(arm, color);
  });
  anchor(root, ANCHOR_HEAD, [0, 1.62, 0]);
  return { root, height: 1.62, radius: 0.46, bindPose };
}

function bindPose(root: THREE.Group) {
  const find = (s: string) => root.getObjectByName(s)!;
  const body = find('breastplate'),
    arm = find('weapon'),
    helm = find('crown'),
    shield = find('bulwark'),
    ward = find('ward'),
    axe = find('halberd'),
    blade = find('rift'),
    cape = find('mantle'),
    left = find('boot1'),
    right = find('boot-1');
  const pose = ({ time, cast, strike, abilityId, step = 0, shielded }: ModelPose) => {
    const walk = step * Math.sin(8 * time),
      breath = Math.sin(time * 1.9);
    const guard = abilityId === 'e_abyssal_bulwark';
    const brace = guard ? cast : shielded ? 0.52 : 0;
    const wind = guard ? 0 : cast * (1 - strike),
      hit = guard ? 0 : strike;
    body.rotation.set(0.037 + 0.018 * breath + 0.126 * hit, -0.42 * wind + 0.56 * hit, 0.04 * walk);
    helm.rotation.set(-0.094, -0.72 * body.rotation.y, 0.03 * breath);
    arm.rotation.set(-0.331 - 0.79 * wind - 0.49 * hit, -0.119 - 0.37 * wind, -0.248);
    axe.rotation.set(0.471 + 0.955 * wind + 1.953 * hit, 0, 0.128 - 0.69 * hit);
    blade.visible = wind + hit > 0;
    shield.position.set(0.286 - 0.148 * brace, -0.024 + 0.069 * step, 0.317 + 0.091 * brace);
    shield.rotation.y = 0.084 * (1 - brace) + 0.216 * hit;
    ward.visible = brace > 0;
    cape.rotation.x = 0.123 + 0.043 * breath + 0.289 * step + 0.19 * hit;
    left.position.y = 0.605 + 0.084 * Math.max(0, walk);
    right.position.y = 0.605 + 0.084 * Math.max(0, -walk);
  };
  pose({ time: 0, dt: 0, cast: 0, strike: 0, windingUp: false, bloodied: false });
  return pose;
}
