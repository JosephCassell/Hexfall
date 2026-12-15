import * as THREE from 'three';
import { anchor, ANCHOR_HAND, ANCHOR_HEAD, geo, glow, group, mirrored, node, part, type ModelSpec } from '../kit';
import type { ModelPose } from '../types';
import { cloth, hardware, panel, piping, type Pattern } from '../heroes/surfaces';
import { bone, joint } from './colossusBone';
import { TAU } from './relics';
import { deathMask } from './relics';

const silk = '#155576',
  deep = '#18213e',
  rim = '#7adedd',
  pearl = '#e9d79f',
  flame = '#54ffff';

function shroud(body: THREE.Group, color: string) {
  const train = node(body, 'undertow', [0, 0.011, 0]);
  const skirt: Pattern = (u, v) => {
    const a = TAU * u + 0.74 * v,
      r = 0.14 + 0.135 * v + 0.037 * Math.sin(9 * a + v);
    return [
      Math.sin(a) * r + 0.112 * v * v,
      -v * (0.586 + 0.069 * Math.sin(15 * a) + 0.083 * Math.cos(9 * a)),
      Math.cos(a) * r - 0.38 * v * v,
    ];
  };
  panel(train, skirt, 100, 14, silk, (u, v) => 0.72 + 0.29 * Math.sin(9 * (TAU * u + 0.74 * v) + v) + v * v * 0.5);
  piping(train, (u) => skirt(u, 0.96), rim, 0.009, 110);
  for (let i = 0; i < 9; i++) {
    const ribbon: Pattern = (u, v) => {
      const a = ((i + u * 0.94) * TAU) / 9 + 0.98 * v,
        r = 0.157 + 0.18 * v + 0.033 * Math.sin(5 * u);
      return [
        Math.sin(a) * r + 0.094 * v * v,
        -v * (0.311 + 0.13 * Math.sin(i * 7) + 0.181 * Math.sin(u * Math.PI)),
        Math.cos(a) * r - 0.194 * v * v,
      ];
    };
    panel(train, ribbon, 9, 9, i % 2 ? deep : silk, (u) => 0.81 + 0.21 * Math.sin(5 * u));
    piping(train, (u) => ribbon(u, 1), i % 2 ? color : rim, 0.008);
  }
  const hood = node(body, 'cowl', [0, 0.373, 0.028]);
  cloth(hood, geo.sphere(0.216, 18, 14), silk, undefined, undefined, [1, 1.19, 1.1]);
  bone(
    hood,
    [
      [0, 0.118, -0.025, 0.128],
      [0, 0.25, -0.112, 0.079],
      [0, 0.31, -0.269, 0.004],
    ],
    { tint: silk },
  );
  joint(hood, [0, -0.02, 0.156], [0.193, 0.214, 0.109], '#080e26');
  hardware(hood, geo.torus(0.184, 0.016, TAU, 28), rim, [0, -0.013, 0.187], undefined, [1, 1.146, 1]);
  const face = group(hood, [0, -0.023, 0.202]);
  face.scale.setScalar(0.166);
  deathMask(face, flame);
  hardware(hood, geo.octa(0.044), pearl, [0, 0.171, 0.212], undefined, [1, 1.62, 0.53]);
  part(hood, geo.octa(0.027), glow(flame, 1.85), [0, 0.17, 0.231]);
}

function lantern(arm: THREE.Group, color: string) {
  const cage = node(arm, 'lantern', [0, -0.069, 0.34]);
  for (let i = 0; i < 4; i++)
    hardware(cage, geo.torus(0.034, 0.009, TAU, 12), pearl, [0, -0.044 * i, 0], [0, i * 1.57, 0], [0.76, 1, 1]);
  const lamp = group(cage, [0, -0.332, 0]);
  for (const s of [-1, 1]) {
    hardware(lamp, geo.cyl(s > 0 ? 0.046 : 0.151, s > 0 ? 0.151 : 0.046, 0.087, 8), deep, [0, s * 0.173, 0]);
    hardware(lamp, geo.torus(0.147, 0.014, TAU, 8), pearl, [0, s * 0.134, 0], [1.57, 0, 0]);
  }
  hardware(lamp, geo.octa(0.046), pearl, [0, -0.223, 0], undefined, [1, 1.87, 1]);
  for (let i = 0; i < 8; i++) {
    const bar = group(lamp, undefined, [0, ((i + 0.5) * TAU) / 8, 0]);
    piping(bar, (t) => [0, 0.276 * t - 0.138, 0.131 + 0.029 * Math.sin(t * Math.PI)], i % 2 ? deep : pearl, 0.012);
  }
  const light = node(lamp, 'soul');
  part(
    light,
    geo.lathe(
      [
        [0.001, -0.127],
        [0.063, -0.094],
        [0.092, -0.017],
        [0.048, 0.047],
        [0.001, 0.142],
      ],
      10,
    ),
    glow(color, 2.35),
  );
  part(light, geo.octa(0.048), glow(flame, 1.85), [0, -0.018, 0.068], undefined, [1, 1.8, 0.83]);
  const aura = node(lamp, 'glare');
  for (const r of [0.218, 0.265]) part(aura, geo.torus(r, 0.007, TAU, 32), glow(flame, 1.85));
  const spark = node(lamp, 'soulBolt', [0, 0, 0.176]);
  part(spark, geo.octa(0.08), glow(flame, 1.85), undefined, undefined, [1, 1, 1.7]);
  anchor(lamp, ANCHOR_HAND, [0, 0, 0.139]);
}

export function lanternWraith(color: string): ModelSpec {
  const root = new THREE.Group(),
    body = node(root, 'spirit', [0, 0.798, 0]);
  shroud(body, color);
  cloth(body, geo.cyl(0.207, 0.159, 0.294, 14), deep, [0, 0.103, 0]);
  for (let i = 0; i < 3; i++)
    cloth(
      body,
      geo.torus(0.201, 0.054, TAU, 24),
      i === 1 ? deep : silk,
      [0, 0.144 + i * 0.048, 0],
      [1.22, 0, 0.19 * (i - 1)],
      [1.34, 0.96, 1],
    );
  hardware(body, geo.octa(0.073), pearl, [0, 0.129, 0.243], undefined, [0.89, 1.36, 0.46]);
  part(body, geo.octa(0.051), glow(flame, 1.85), [0, 0.129, 0.271], undefined, [0.83, 1.38, 0.39]);
  mirrored((s) => {
    const arm = node(body, s < 0 ? 'weapon' : 'beckon', [s * 0.222, 0.201, 0]);
    bone(
      arm,
      [
        [0, 0, 0, 0.096],
        [s * 0.116, -0.171, 0.093, 0.071],
        [0, -0.104, 0.267, 0.051],
      ],
      { tint: deep },
    );
    hardware(arm, geo.cyl(0.076, 0.081, 0.067, 10), pearl, [s * 0.033, -0.113, 0.234], [1.23, -s * 0.59, 0]);
    joint(arm, [0, -0.077, 0.311], [0.059, 0.042, 0.066], rim);
    for (let i = -1; i <= 1; i++)
      bone(
        arm,
        [
          [i * 0.032, -0.085, 0.341, 0.018],
          [i * 0.035, -0.109, 0.391, 0.014],
          [i * 0.032, -0.156, 0.355, 0.003],
        ],
        { tint: rim },
      );
    if (s < 0) lantern(arm, color);
  });
  anchor(root, ANCHOR_HEAD, [0, 1.48, 0]);
  return { root, height: 1.48, radius: 0.36, bindPose };
}
function bindPose(root: THREE.Group) {
  const find = (s: string) => root.getObjectByName(s)!;
  const body = find('spirit'),
    hood = find('cowl'),
    arm = find('weapon'),
    hand = find('beckon'),
    lamp = find('lantern'),
    aura = find('glare'),
    spark = find('soulBolt'),
    soul = find('soul'),
    train = find('undertow');
  const pose = ({ time, abilityId, cast, strike, step = 0 }: ModelPose) => {
    const sway = Math.sin(time * 2.27),
      power = Math.max(cast, strike),
      glare = abilityId === 'e_soul_glare' ? power : 0,
      bolt = abilityId === 'e_wraith_bolt' ? power : 0;
    body.rotation.y = 0.083 * sway + 0.23 * glare - 0.24 * bolt;
    hood.rotation.set(-0.159 + 0.072 * sway, -body.rotation.y, 0.105 * sway);
    arm.rotation.set(-0.17 - 0.91 * glare - 0.61 * bolt - 0.1 * sway, -0.49 + 0.23 * glare, 0);
    lamp.rotation.set(-arm.rotation.x + 0.179 * sway + 0.49 * bolt, 0, -0.195 * Math.cos(time * 2.27) - 0.42 * glare);
    hand.rotation.set(0.51 + 0.133 * sway - 0.81 * bolt, 0.372, 0);
    train.rotation.set(0.063 * sway + 0.39 * step, 0.196 * sway, 0);
    soul.scale.setScalar(0.92 + 0.073 * Math.sin(time * 5) + 0.31 * glare);
    aura.visible = glare > 0;
    aura.scale.setScalar(glare * 1.34);
    spark.visible = bolt > 0;
    spark.scale.setScalar(bolt);
  };
  pose({ time: 0, dt: 0, cast: 0, strike: 0, windingUp: false, bloodied: false });
  return pose;
}
