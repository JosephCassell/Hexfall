import * as THREE from 'three';
import { anchor, ANCHOR_HAND, ANCHOR_HEAD, geo, glow, group, mirrored, node, part, type ModelSpec } from '../kit';
import type { ModelPose } from '../types';
import { cloth, hardware } from '../heroes/surfaces';
import { bone, joint } from './colossusBone';
import { deathMask, TAU, BRASS } from './relics';
import { habit, staffArm, crook, gilt } from './graveVestments';

const ink = '#1b1d37',
  blue = '#11516a',
  ivory = '#e8d5af',
  frost = '#94edff';

function regalia(body: THREE.Group, color: string) {
  const head = node(body, 'diadem', [0, 0.502, 0.042]);
  cloth(head, geo.sphere(0.194, 20, 16), ink, [0, 0.024, -0.086], undefined, [1, 1.17, 1.13]);
  joint(head, [0, 0.002, 0.058], [0.143, 0.166, 0.126], '#b3b6c7');
  joint(head, [0, -0.11, 0.095], [0.087, 0.079, 0.073], '#a4abc0');
  joint(head, [0, -0.089, 0.161], [0.052, 0.007, 0.009], '#302639');
  joint(head, [0, -0.026, 0.179], [0.019, 0.041, 0.02], '#a3a5ba');
  mirrored((s) => {
    bone(
      head,
      [
        [0, 0.159, 0.151, 0.04],
        [s * 0.138, 0.117, 0.071, 0.053],
        [s * 0.154, -0.033, 0.071, 0.051],
        [s * 0.118, -0.188, 0.113, 0.021],
      ],
      { tint: blue },
    );
    joint(head, [s * 0.066, 0.021, 0.161], [0.057, 0.036, 0.023], ink, [0, s * 0.37, s * 0.31]);
    part(
      head,
      geo.sphere(0.028, 10, 7),
      glow(color, 1.7),
      [s * 0.065, 0.019, 0.177],
      [0, s * 0.37, s * 0.31],
      [1.23, 0.55, 0.59],
    );
    for (let i = 0; i < 2; i++)
      bone(
        head,
        [
          [s * (0.061 + 0.023 * i), -0.005, 0.17 - 0.014 * i, 0.006],
          [s * (0.059 + 0.019 * i), -0.062 + 0.014 * i, 0.164 - 0.012 * i, 0.002],
        ],
        { tint: blue },
      );
    hardware(
      head,
      geo.tube(
        [
          [0, 0.093, 0.183],
          [s * 0.103, 0.128, 0.142],
          [s * 0.179, 0.112, 0.019],
          [s * 0.144, 0.132, -0.153],
          [0, 0.149, -0.219],
        ],
        0.019,
        16,
        6,
      ),
      BRASS,
    );
    bone(
      head,
      [
        [s * 0.115, 0.12, 0.123, 0.036],
        [s * 0.156, 0.223, 0.036, 0.027],
        [s * 0.145, 0.321, -0.04, 0.003],
      ],
      { tint: ivory },
    );
    const pauldron = group(body, [s * 0.271, 0.273, 0.035], [0, s * 0.39, -s * 0.159]);
    pauldron.scale.setScalar(0.158);
    deathMask(pauldron, color);
    for (let i = 0; i < 3; i++)
      bone(
        body,
        [
          [s * (0.13 + 0.047 * i), 0.275, -0.102, 0.049],
          [s * (0.201 + 0.067 * i), 0.381, -0.157, 0.032],
          [s * (0.244 + 0.078 * i), 0.581 - 0.051 * i, -0.184, 0.002],
        ],
        { tint: ivory },
      );
    for (let i = 0; i < 4; i++)
      bone(
        body,
        [
          [s * 0.191, 0.28 - 0.047 * i, 0.06, 0.019],
          [s * 0.136, 0.243 - 0.052 * i, 0.158, 0.016],
          [s * 0.018, 0.194 - 0.05 * i, 0.207, 0.007],
        ],
        { tint: ivory, rib: true },
      );
  });
  hardware(head, geo.octa(0.079), gilt, [0, 0.166, 0.179], undefined, [0.61, 1.69, 0.36]);
  part(head, geo.octa(0.042), glow(color, 1.76), [0, 0.154, 0.204], undefined, [0.67, 1.64, 0.53]);
  part(body, geo.octa(0.043), glow(color, 1.76), [0, 0.195, 0.215], undefined, [0.79, 1.61, 0.45]);
}

function grimoire(body: THREE.Group, color: string) {
  const arm = node(body, 'reader', [0.179, 0.248, 0.013]);
  bone(
    arm,
    [
      [0, 0, 0, 0.079],
      [0.123, -0.174, 0.039, 0.082],
      [0.121, -0.16, 0.227, 0.094],
    ],
    { tint: blue },
  );
  hardware(arm, geo.cyl(0.097, 0.095, 0.052, 12), BRASS, [0.12, -0.16, 0.218], [1.43, 0, 0]);
  joint(arm, [0.116, -0.147, 0.32], [0.079, 0.04, 0.095], ivory);
  const book = group(arm, [0.116, -0.103, 0.354], [0.38, -0.28, 0]);
  mirrored((s) => {
    const cover = group(book, undefined, [0, 0, s * 0.237]);
    cloth(cover, geo.box(0.162, 0.024, 0.211), '#652c3b', [s * 0.081, 0, 0]);
    cloth(cover, geo.box(0.146, 0.037, 0.193), ivory, [s * 0.077, 0.029, 0]);
    for (let i = 0; i < 4; i++)
      cloth(cover, geo.box(0.092 - (i % 2) * 0.028, 0.006, 0.008), blue, [s * 0.076, 0.048, -0.054 + i * 0.034]);
    for (const z of [-0.088, 0.088]) hardware(cover, geo.box(0.037, 0.028, 0.037), gilt, [s * 0.144, 0, z]);
  });
  const rune = node(book, 'summoning');
  part(rune, geo.torus(0.101, 0.006, TAU, 6), glow(color, 1.7), undefined, [Math.PI / 2, 0, 0]);
  for (let i = 0; i < 6; i++)
    part(
      rune,
      geo.octa(0.019),
      glow(frost, 1.41),
      [0.1 * Math.sin((i * TAU) / 6), 0.045, 0.1 * Math.cos((i * TAU) / 6)],
      undefined,
      [0.62, 1.79, 0.62],
    );
}

export function necromancer(color: string): ModelSpec {
  const root = new THREE.Group(),
    body = node(root, 'summoner', [0, 0.62, 0]);
  habit(root, body, ink, blue, '#55acb7');
  part(root, geo.octa(0.033), glow(color, 1.61), [0, 0.62, 0.219], undefined, [0.71, 1.27, 0.59]);
  cloth(body, geo.cape(0.51, 0.788, 0.193, 1.53, 0.084), blue, [0, 0.293, -0.187]);
  regalia(body, color);
  grimoire(body, color);
  const staff = node(staffArm(body, ink, BRASS), 'weapon');
  crook(staff, 0.721, 0.464);
  mirrored((s) =>
    bone(
      staff,
      [
        [0, 0.416, 0, 0.031],
        [s * 0.139, 0.534, 0, 0.032],
        [s * 0.166, 0.676, -0.063, 0.02],
        [s * 0.118, 0.764, -0.11, 0.003],
      ],
      { tint: ivory },
    ),
  );
  const skull = node(staff, 'relic', [0, 0.618, 0]);
  const carving = group(skull);
  carving.scale.setScalar(0.151);
  deathMask(carving, color);
  hardware(skull, geo.torus(0.131, 0.009, TAU, 16), gilt, [0, 0, -0.085]);
  anchor(skull, ANCHOR_HAND, [0, 0, 0.119]);
  const drain = node(skull, 'drain', [0, 0, 0.133]);
  part(drain, geo.octa(0.06), glow(frost, 1.68));
  part(drain, geo.torus(0.105, 0.009, TAU, 12), glow(color, 1.71));
  anchor(root, ANCHOR_HEAD, [0, 1.46, 0]);
  return { root, height: 1.46, radius: 0.39, bindPose };
}
function bindPose(root: THREE.Group) {
  const find = (n: string) => root.getObjectByName(n)!;
  const body = find('summoner'),
    head = find('diadem'),
    arm = find('reader'),
    staff = find('weapon'),
    skull = find('relic'),
    rune = find('summoning'),
    drain = find('drain');
  const pose = ({ time, step = 0, cast, shotProgress }: ModelPose) => {
    const raise = shotProgress === undefined ? cast : 0,
      bolt = shotProgress === undefined ? 0 : cast;
    const pulse = Math.sin(time * 2.51);
    body.rotation.y = 0.063 * pulse + 0.17 * bolt;
    head.rotation.set(-0.076 + 0.216 * raise, -body.rotation.y + 0.29 * raise, 0);
    staff.rotation.x = 0.051 * step + 0.508 * bolt - 0.174 * raise;
    skull.position.y = 0.619 + 0.024 * pulse + 0.076 * raise;
    skull.rotation.y = 0.256 * Math.sin(time) * (1 - cast);
    arm.rotation.x = -0.045 * pulse - 0.667 * raise;
    rune.visible = raise > 0.001;
    rune.position.y = 0.078 + 0.143 * raise;
    rune.rotation.y = time * 2 + raise * 1.88;
    rune.scale.setScalar(0.01 + raise);
    drain.visible = bolt > 0.001;
    drain.scale.setScalar(0.01 + bolt);
    drain.rotation.z = time * 4;
  };
  pose({ time: 0, dt: 0, cast: 0, strike: 0, windingUp: false, bloodied: false });
  return pose;
}
