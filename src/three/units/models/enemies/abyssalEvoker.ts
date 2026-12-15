import * as THREE from 'three';
import { anchor, ANCHOR_HAND, ANCHOR_HEAD, geo, glow, group, mirrored, node, part, type ModelSpec } from '../kit';
import type { ModelPose } from '../types';
import { cloth, hardware, panel, piping, type Pattern } from '../heroes/surfaces';
import { bone, joint } from './colossusBone';
import { TAU } from './relics';
import { crook, habit, staffArm } from './graveVestments';

const night = '#211633',
  plum = '#58217b',
  gold = '#eeb062',
  flare = '#ee64ff',
  corona = '#ff962e';

function eclipse(body: THREE.Group, color: string) {
  const head = node(body, 'eclipse', [0, 0.454, 0.019]);
  cloth(head, geo.sphere(0.174, 20, 14), night, undefined, undefined, [1, 1.154, 1]);
  joint(head, [0, 0.012, 0.092], [0.158, 0.16, 0.097], '#090517');
  hardware(head, geo.torus(0.152, 0.018, TAU, 26), gold, [0, 0.014, 0.113]);
  part(head, geo.torus(0.127, 0.009, TAU, 26), glow(flare, 1.69), [0, 0.014, 0.149]);
  const eye = node(head, 'eventHorizon', [0, 0.013, 0.194]);
  part(eye, geo.torus(0.083, 0.012, TAU, 24), glow(corona, 1.55), undefined, undefined, [1.67, 0.54, 1]);
  joint(eye, [0, 0, 0.006], [0.057, 0.056, 0.042], '#0d0718');
  mirrored((s) => {
    const fin: Pattern = (u, v) => [
      s * (0.108 + 0.174 * u + 0.093 * v),
      0.239 + 0.238 * v + 0.142 * u * v,
      -0.108 - 0.102 * v + 0.12 * u * u,
    ];
    panel(body, fin, 12, 8, plum, (u) => 0.61 + 0.31 * u);
    piping(body, (t) => fin(t, 1), gold, 0.012);
    piping(body, (t) => fin(1, t), gold, 0.012);
    for (let i = 0; i < 3; i++) {
      const petal = group(
        head,
        [s * (0.062 + 0.052 * i), 0.151 - 0.04 * i, -0.041],
        [-0.348, 0, -s * (0.207 + 0.238 * i)],
      );
      hardware(petal, geo.octa(0.061), i === 1 ? color : gold, [0, 0.044, 0], undefined, [1, 2.33, 0.53]);
    }
  });
  hardware(head, geo.octa(0.063), gold, [0, 0.177, 0.087], undefined, [1, 2.29, 0.57]);
  part(head, geo.octa(0.044), glow(flare, 1.69), [0, 0.18, 0.118], undefined, [0.83, 1.58, 0.48]);
}

function orrery(body: THREE.Group, color: string) {
  const grip = staffArm(body, plum, gold);
  const staff = node(grip, 'weapon');
  crook(staff, 0.674, 0.37);
  const well = node(staff, 'singularity', [0, 0.517, 0]);
  hardware(well, geo.sphere(0.099, 20, 14), '#0e0821');
  part(well, geo.torus(0.102, 0.013, TAU, 32), glow(corona, 1.55));
  const orbit = node(well, 'orbit');
  hardware(orbit, geo.torus(0.166, 0.012, TAU, 32), gold);
  mirrored((s) => {
    hardware(orbit, geo.octa(0.046), color, [s * 0.166, 0, 0], undefined, [1.42, 0.82, 0.82]);
    part(orbit, geo.sphere(0.023), glow(flare, 1.69), [s * 0.166, 0, 0.023]);
  });
  part(well, geo.torus(0.193, 0.011, TAU, 40), glow(flare, 1.69), undefined, [1.29, 0, 0.29]);
  const pull = node(well, 'gravity');
  for (const r of [0.223, 0.282]) part(pull, geo.torus(r, 0.007, TAU, 32), glow(flare, 1.69), undefined, [0.61, 0, 0]);
  anchor(well, ANCHOR_HAND, [0, 0, 0.104]);
  const bolt = node(well, 'abyssalBolt', [0, 0, 0.146]);
  part(bolt, geo.octa(0.069), glow(flare, 1.69), undefined, undefined, [1, 1, 2.19]);
}

export function abyssalEvoker(color: string): ModelSpec {
  const root = new THREE.Group(),
    body = node(root, 'oracle', [0, 0.662, 0]);
  habit(root, body, night, plum, gold);
  eclipse(body, color);
  orrery(body, color);
  mirrored((s) => {
    cloth(body, geo.sphere(0.143, 12, 8), plum, [s * 0.209, 0.251, -0.011], undefined, [1.14, 0.78, 1.2]);
    for (let i = 0; i < 3; i++)
      piping(
        body,
        (t) => [s * (0.259 + 0.026 * i) * t, 0.062 + 0.044 * i + 0.174 * t * t, 0.203 - 0.073 * t * t],
        gold,
        0.009,
      );
  });
  hardware(body, geo.torus(0.079, 0.018, TAU, 8), gold, [0, 0.181, 0.204]);
  part(body, geo.octa(0.053), glow(flare, 1.69), [0, 0.181, 0.212], undefined, [0.84, 1.39, 0.73]);
  const arm = node(body, 'summon', [0.204, 0.247, 0]);
  bone(
    arm,
    [
      [0, 0, 0, 0.095],
      [0.133, -0.189, 0.062, 0.086],
      [0.164, -0.136, 0.241, 0.118],
    ],
    { tint: plum },
  );
  hardware(arm, geo.cyl(0.119, 0.123, 0.041, 12), gold, [0.164, -0.139, 0.242], [1.32, 0, 0]);
  joint(arm, [0.162, -0.112, 0.328], [0.077, 0.049, 0.091], night);
  for (let i = -1; i <= 1; i++)
    bone(
      arm,
      [
        [0.162 + i * 0.039, -0.122, 0.362, 0.02],
        [0.162 + i * 0.053, -0.083, 0.422, 0.018],
        [0.162 + i * 0.068, -0.037, 0.425, 0.004],
      ],
      { tint: gold },
    );
  const moon = node(arm, 'satellite', [0.162, 0.034, 0.361]);
  part(moon, geo.octa(0.067), glow(flare, 1.69));
  hardware(moon, geo.torus(0.102, 0.009, TAU, 20), gold, undefined, [1.14, 0, 0]);
  anchor(root, ANCHOR_HEAD, [0, 1.45, 0]);
  return { root, height: 1.45, radius: 0.35, bindPose };
}

function bindPose(root: THREE.Group) {
  const find = (s: string) => root.getObjectByName(s)!;
  const body = find('oracle'),
    head = find('eclipse'),
    eye = find('eventHorizon'),
    staff = find('weapon'),
    orbit = find('orbit'),
    well = find('singularity'),
    arm = find('summon'),
    moon = find('satellite'),
    gravity = find('gravity'),
    bolt = find('abyssalBolt');
  const pose = ({ time, abilityId, cast, strike, step = 0 }: ModelPose) => {
    const breath = Math.sin(2 * time),
      power = Math.max(cast, strike),
      pull = abilityId === 'e_singularity_pull' ? power : 0,
      shot = abilityId === 'e_abyssal_bolt' ? power : 0;
    body.rotation.set(
      0.023 * breath + 0.077 * step - 0.118 * pull + 0.092 * shot,
      0.178 * shot,
      0.049 * step * Math.sin(time * 9),
    );
    head.rotation.x = -0.194 + 0.114 * pull;
    eye.rotation.z = 0.29 + 0.13 * breath + pull * 1.61;
    staff.rotation.set(0.056 + 0.032 * breath + 0.881 * shot, 0, 0.22 + 0.12 * pull);
    arm.rotation.x = -0.108 - 0.064 * breath - 0.873 * pull;
    moon.position.y = 0.043 + 0.024 * breath;
    moon.rotation.set(0.43, 1.64 * time, 0.26);
    orbit.rotation.set(0.29 + 0.18 * breath, time * 0.8 + pull * 2.61, time * 0.6);
    well.scale.setScalar(1 + 0.264 * pull);
    gravity.visible = pull > 0;
    gravity.rotation.z = time * 2.36;
    gravity.scale.setScalar(0.51 + 0.59 * pull);
    bolt.visible = shot > 0;
    bolt.scale.setScalar(shot);
  };
  pose({ time: 0, dt: 0, cast: 0, strike: 0, windingUp: false, bloodied: false });
  return pose;
}
