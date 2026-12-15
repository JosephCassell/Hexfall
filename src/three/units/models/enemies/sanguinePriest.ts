import * as THREE from 'three';
import { anchor, ANCHOR_HAND, ANCHOR_HEAD, geo, glow, group, mirrored, node, part, type ModelSpec } from '../kit';
import type { ModelPose } from '../types';
import { cloth, hardware, panel, piping, type Pattern } from '../heroes/surfaces';
import { bone, joint } from './colossusBone';
import { BRASS, TAU } from './relics';

import { habit, staffArm, crook, gilt, ebony } from './graveVestments';

const wine = '#77102e',
  silk = '#b0163a',
  ivory = '#ffe5b7',
  ruby = '#ff1546';

function mitre(body: THREE.Group) {
  const head = node(body, 'veil', [0, 0.434, 0.024]);
  joint(head, [0, 0, 0], [0.137, 0.158, 0.119], ebony);
  cloth(
    head,
    geo.lathe(
      [
        [0.146, 0.012],
        [0.165, 0.146],
        [0.132, 0.221],
        [0.001, 0.353],
      ],
      12,
    ),
    wine,
    undefined,
    undefined,
    [1, 1, 0.81],
  );
  hardware(head, geo.torus(0.149, 0.012, TAU, 18), gilt, [0, 0.032, 0], [1.57, 0, 0], [1, 0.83, 1]);
  mirrored((s) => {
    piping(head, (t) => [s * 0.156 * (1 - t * t), 0.032 + 0.316 * t, 0.018], gilt, 0.012);
    piping(head, (t) => [s * 0.126 * (1 - t), 0.035 + 0.243 * t, 0.085 + 0.187 * t - 0.198 * t * t], gilt, 0.009);
    const veil: Pattern = (u, v) => [
      s * (0.136 + 0.068 * v) * Math.sin(2.33 * u + 0.64),
      0.04 - v * (0.293 + 0.048 * Math.sin(15 * u)),
      (0.146 + 0.073 * v) * Math.cos(2.33 * u + 0.64),
    ];
    panel(head, veil, 24, 7, silk, (u) => 0.82 + 0.21 * Math.sin(15 * u));
    piping(head, (t) => veil(0, t), gilt, 0.009);
    part(
      head,
      geo.octa(0.027),
      glow('#ff6280', 2),
      [s * 0.049, -0.008, 0.116],
      [0, s * 0.32, s * 0.28],
      [1.18, 0.47, 0.51],
    );
    for (let i = 0; i < 3; i++)
      hardware(
        head,
        geo.octa(0.019),
        ivory,
        [s * (0.013 + 0.022 * i), -0.085, 0.098 - i * 0.004],
        [0, 0, s * 0.114],
        [0.43, 3.7 - 0.54 * i, 0.48],
      );
  });
  hardware(head, geo.octa(0.073), gilt, [0, 0.103, 0.134], undefined, [0.83, 1.65, 0.33]);
  part(head, geo.octa(0.047), glow(ruby, 1.85), [0, 0.103, 0.153], undefined, [0.8, 1.62, 0.37]);
  const halo = node(head, 'benediction', [0, 0.074, -0.15]);
  part(halo, geo.torus(0.252, 0.008, TAU, 40), glow(ivory, 1.4));
  for (let i = 0; i < 12; i++)
    part(
      halo,
      geo.octa(0.021),
      glow(ivory, 1.4),
      [0.25 * Math.sin((i * TAU) / 12), 0.25 * Math.cos((i * TAU) / 12), 0],
      [0, 0, (-i * TAU) / 12],
      [0.48, 2.37, 0.5],
    );
}

function chalice(body: THREE.Group) {
  const arm = node(body, 'offering', [0.208, 0.249, 0]);
  bone(
    arm,
    [
      [0, 0, 0, 0.096],
      [0.115, -0.223, 0.048, 0.091],
      [0.124, -0.162, 0.268, 0.116],
    ],
    { tint: wine },
  );
  hardware(arm, geo.cyl(0.117, 0.111, 0.045, 14), gilt, [0.124, -0.164, 0.257], [1.26, 0, 0]);
  const cup = group(arm, [0.131, -0.145, 0.355]);
  hardware(
    cup,
    geo.lathe(
      [
        [0.001, -0.069],
        [0.079, -0.069],
        [0.027, -0.028],
        [0.021, 0.048],
        [0.088, 0.082],
        [0.118, 0.172],
        [0.001, 0.172],
      ],
      16,
    ),
    BRASS,
  );
  joint(cup, [0, 0, -0.059], [0.053, 0.05, 0.068], ivory);
  for (let i = -1; i <= 1; i++) joint(cup, [0, 0.024 * i, 0.022], [0.059, 0.017, 0.033], ivory);
  hardware(cup, geo.torus(0.116, 0.011, TAU, 18), gilt, [0, 0.172, 0], [1.57, 0, 0]);
  part(cup, geo.cyl(0.107, 0.107, 0.009, 16), glow(ruby, 1.85), [0, 0.177, 0]);
  const drop = node(cup, 'bloodOrb', [0, 0.31, 0]);
  part(
    drop,
    geo.lathe(
      [
        [0.001, -0.076],
        [0.048, -0.054],
        [0.068, -0.01],
        [0.054, 0.026],
        [0.001, 0.123],
      ],
      10,
    ),
    glow(ruby, 1.85),
  );
  part(drop, geo.sphere(0.016), glow('#ff6280', 2), [0.024, 0.004, 0.056]);
}

export function sanguinePriest(color: string): ModelSpec {
  const root = new THREE.Group(),
    body = node(root, 'vestments', [0, 0.659, 0]);
  habit(root, body, wine, ebony, BRASS);
  mitre(body);
  chalice(body);
  const grip = staffArm(body, silk, gilt);
  const staff = node(grip, 'weapon');
  crook(staff, 0.667, 0.417);
  const crown = group(staff, [0, 0.568, 0]);
  mirrored((s) => {
    const stole: Pattern = (u, v) => [
      s * (0.245 - 0.222 * v + 0.077 * (u - 0.5)),
      0.321 - 0.314 * v + 0.026 * u,
      0.119 + 0.108 * Math.sin(v * 2.07) + 0.012 * Math.sin(u * Math.PI),
    ];
    panel(body, stole, 8, 10, silk, (u) => 0.82 + 0.21 * Math.sin(u * Math.PI));
    for (const u of [0, 1]) piping(body, (t) => stole(u, t), gilt, 0.008);
    cloth(body, geo.sphere(0.132, 14, 10), wine, [s * 0.209, 0.279, -0.021], undefined, [1.14, 0.77, 1.34]);
    for (let i = 0; i < 3; i++)
      hardware(
        body,
        geo.octa(0.042),
        gilt,
        [s * (0.194 + 0.043 * i), 0.344 + 0.021 * i, -0.055],
        [-0.26, 0, -s * (0.18 + 0.225 * i)],
        [0.86, 2.74, 0.81],
      );
    piping(crown, (t) => [s * 0.102 * Math.sin(t * Math.PI), -0.154 + 0.323 * t, 0], gilt, 0.017);
    hardware(crown, geo.octa(0.036), BRASS, [s * 0.103, 0.058, 0], [0, 0, -s * 0.29], [0.62, 2.58, 0.65]);
  });
  hardware(body, geo.octa(0.078), gilt, [0, 0.183, 0.209], undefined, [0.86, 1.35, 0.41]);
  part(body, geo.octa(0.051), glow(color, 1.95), [0, 0.183, 0.237], undefined, [0.85, 1.37, 0.38]);
  part(crown, geo.octa(0.059), glow(ruby, 1.85), undefined, undefined, [1, 1.61, 1]);
  const bolt = node(crown, 'bolt');
  part(bolt, geo.octa(0.089), glow('#ff6280', 2), undefined, undefined, [0.71, 0.71, 2.49]);
  anchor(crown, ANCHOR_HAND, [0, 0, 0.04]);
  anchor(root, ANCHOR_HEAD, [0, 1.45, 0]);
  return { root, height: 1.45, radius: 0.34, bindPose };
}

function bindPose(root: THREE.Group) {
  const find = (name: string) => root.getObjectByName(name)!;
  const body = find('vestments'),
    head = find('veil'),
    arm = find('offering'),
    staff = find('weapon'),
    drop = find('bloodOrb'),
    halo = find('benediction'),
    bolt = find('bolt');
  const pose = ({ time, step = 0, abilityId, cast, strike }: ModelPose) => {
    const sway = Math.sin(time * 2.37),
      power = Math.max(cast, strike);
    const heal = abilityId === 'e_blood_mend' ? power : 0,
      attack = abilityId === 'e_crimson_bolt' ? power : 0;
    body.rotation.set(
      0.026 * sway + 0.086 * step - 0.113 * heal + 0.089 * attack,
      0.046 * sway + 0.29 * attack,
      0.045 * step * Math.sin(8 * time),
    );
    head.rotation.set(-0.113 - 0.18 * heal, -body.rotation.y, 0.049 * sway);
    arm.rotation.x = -0.104 - 0.035 * sway - 0.49 * heal;
    drop.position.y = 0.313 + 0.026 * sway + 0.069 * heal;
    drop.scale.setScalar(1 + 0.28 * heal - 0.35 * attack);
    staff.rotation.set(0.04 + 0.028 * sway + 0.87 * attack, 0, 0.098 + 0.13 * heal);
    halo.visible = heal > 0;
    halo.rotation.z = time * 0.61;
    halo.scale.setScalar(0.81 + 0.29 * heal);
    bolt.visible = attack > 0;
    bolt.scale.setScalar(attack);
  };
  pose({ time: 0, dt: 0, cast: 0, strike: 0, windingUp: false, bloodied: false });
  return pose;
}
