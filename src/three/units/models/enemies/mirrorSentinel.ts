import * as THREE from 'three';
import { anchor, ANCHOR_HAND, ANCHOR_HEAD, geo, glow, group, mirrored, node, part, type ModelSpec } from '../kit';
import type { ModelPose } from '../types';
import { hardware, piping } from '../heroes/surfaces';

import { TAU } from './relics';

const deep = '#122643',
  teal = '#087b99',
  silver = '#dbeaff',
  violet = '#9478f7',
  ice = '#59faff';

function pedestal(root: THREE.Group, color: string) {
  hardware(root, geo.cyl(0.31, 0.349, 0.091, 8), deep, [0, 0.0455, 0]);
  hardware(root, geo.cyl(0.273, 0.302, 0.127, 8), teal, [0, 0.143, 0]);
  for (const y of [0.087, 0.197])
    hardware(root, geo.torus(y < 0.1 ? 0.313 : 0.279, 0.016, TAU, 8), silver, [0, y, 0], [1.57, 0, 0]);
  part(root, geo.torus(0.211, 0.011, TAU, 24), glow(color, 1.58), [0, 0.211, 0], [1.57, 0, 0]);
  for (let i = 0; i < 8; i++) {
    const foot = group(root, undefined, [0, (i * TAU) / 8, 0]);
    hardware(foot, geo.octa(0.084), deep, [0, 0.117, 0.301], undefined, [0.89, 1.397, 0.75]);
    hardware(foot, geo.octa(0.046), silver, [0, 0.136, 0.34], undefined, [0.73, 1.4, 0.54]);
    part(foot, geo.octa(0.029), glow(color, 1.58), [0, 0.137, 0.359], undefined, [0.59, 1.31, 0.44]);
  }
}

function lens(core: THREE.Group, color: string) {
  const eye = node(core, 'weapon', [0, 0.015, 0.241]);
  hardware(eye, geo.cyl(0.187, 0.229, 0.132, 12), deep, undefined, [1.57, 0, 0]);
  hardware(eye, geo.torus(0.194, 0.023, TAU, 12), silver, [0, 0, 0.057]);
  part(eye, geo.torus(0.153, 0.009, TAU, 24), glow(ice, 1.76), [0, 0, 0.079]);
  const iris = node(eye, 'aperture', [0, 0, 0.089]);
  for (let i = 0; i < 6; i++) {
    const leaf = group(iris, undefined, [0, 0, (i * TAU) / 6]);
    hardware(leaf, geo.octa(0.073), i % 2 ? teal : violet, [0, 0.105, 0], [0.16, 0, 0.61], [1.16, 0.491, 0.38]);
  }
  part(eye, geo.sphere(0.088, 18, 12), glow(color, 1.58), [0, 0, 0.091], undefined, [1, 1, 0.757]);
  hardware(eye, geo.octa(0.057), deep, [0, 0, 0.156], undefined, [0.61, 1.23, 0.33]);
  const focus = node(eye, 'focus', [0, 0, 0.193]);
  part(focus, geo.octa(0.089), glow(ice, 1.76), undefined, undefined, [1, 1, 1.64]);
  part(focus, geo.torus(0.216, 0.008, TAU, 6), glow(ice, 1.76));
  anchor(eye, ANCHOR_HAND, [0, 0, 0.211]);
}

function mirrors(core: THREE.Group, s: number, color: string) {
  const fan = node(core, 'fan' + s, [s * 0.239, 0.036, -0.086]);
  for (let i = 0; i < 3; i++) {
    const facet = group(
      fan,
      [s * (0.089 + 0.032 * i), 0.174 - i * 0.161, -0.058 * i],
      [0.031, 0, -s * (0.421 + 0.623 * i)],
    );
    hardware(facet, geo.octa(0.136), silver, undefined, undefined, [0.769, 2.62, 0.487]);
    for (const side of [-1, 1]) {
      hardware(facet, geo.octa(0.117), i === 1 ? violet : teal, [0, 0, side * 0.023], undefined, [0.711, 2.69, 0.593]);
      hardware(facet, geo.octa(0.093), color, [0, 0.026, side * 0.059], undefined, [0.623, 2.533, 0.396]);
    }
    part(facet, geo.octa(0.042), glow(ice, 1.76), [0, 0.053, 0.092], undefined, [0.51, 2.83, 0.39]);
  }
}

export function mirrorSentinel(color: string): ModelSpec {
  const root = new THREE.Group(),
    core = node(root, 'prismCore', [0, 0.844, 0]);
  pedestal(root, color);
  hardware(core, geo.octa(0.357), deep, undefined, undefined, [1, 1.53, 1]);
  const facets = node(core, 'facets');
  for (let i = 0; i < 8; i++) {
    const shard = group(facets, undefined, [0, (i * TAU) / 8, 0]);
    hardware(shard, geo.octa(0.073), i % 2 ? violet : color, [0, -0.364, 0.255], [0.368, 0, 0], [0.637, 1.86, 0.72]);
  }
  mirrored((s) => {
    mirrors(core, s, color);
    const cap = group(core, undefined, [0, 0, s < 0 ? Math.PI : 0]);
    hardware(cap, geo.octa(0.178), teal, [0, 0.313, 0], undefined, [1, 1.72, 1]);
    hardware(cap, geo.octa(0.121), color, [0, 0.357, 0.066], undefined, [0.884, 1.95, 0.958]);
    hardware(cap, geo.octa(0.081), silver, [0, 0.381, 0.147], undefined, [0.81, 2.126, 0.473]);
    part(cap, geo.octa(0.044), glow(color, 1.58), [0, 0.372, 0.182], undefined, [0.73, 2.169, 0.414]);
    for (const side of [-1, 1])
      piping(cap, (t) => [side * (0.26 - 0.255 * t), 0.088 + 0.488 * t, 0.101 - 0.07 * t], silver, 0.013);
  });
  hardware(core, geo.torus(0.194, 0.018, TAU, 4), silver, [0, 0, -0.239], undefined, [1, 1.42, 1]);
  hardware(core, geo.octa(0.127), teal, [0, 0, -0.282], undefined, [1, 1.47, 0.81]);
  part(core, geo.octa(0.069), glow(color, 1.58), [0, 0, -0.359], undefined, [0.81, 1.52, 0.53]);
  lens(core, color);
  const phase = node(root, 'flicker', [0, 0.834, 0]);
  for (const z of [-0.21, 0.21])
    part(phase, geo.torus(0.549, 0.012, TAU, 4), glow(ice, 1.76), [0, 0, z], undefined, [1, 1.22, 1]);
  anchor(root, ANCHOR_HEAD, [0, 1.48, 0]);
  return { root, height: 1.48, radius: 0.42, bindPose };
}

function bindPose(root: THREE.Group) {
  const find = (s: string) => root.getObjectByName(s)!;
  const core = find('prismCore'),
    eye = find('weapon'),
    iris = find('aperture'),
    focus = find('focus'),
    phase = find('flicker'),
    shards = find('facets');
  const sides = [-1, 1].map((s) => ({ s, fan: find('fan' + s) }));
  const pose = ({ time, cast, strike, blink = 0, step = 0 }: ModelPose) => {
    const power = Math.max(cast, strike),
      sway = Math.sin(time * 2.3);
    core.position.y = 0.844 + 0.043 * sway + 0.064 * power;
    core.rotation.set(-0.127 + 0.07 * step, 0.09 * Math.sin(time * 1.37) * (1 - power), 0.037 * sway);
    shards.rotation.y = time * 1.126 + blink * 2.91;
    eye.position.z = 0.241 + 0.116 * power;
    iris.rotation.z = 0.446 * time + power * 2.07;
    focus.visible = power > 0;
    focus.scale.setScalar(power);
    phase.visible = blink > 0;
    phase.rotation.z = blink * 0.78;
    phase.scale.setScalar(0.81 + 0.35 * blink);
    for (const { s, fan } of sides) {
      fan.rotation.y = s * (0.246 + 0.132 * sway - 0.765 * power + 1.113 * blink);
      fan.position.x = s * (0.239 + 0.065 * power + 0.16 * blink);
    }
  };
  pose({ time: 0, dt: 0, cast: 0, strike: 0, windingUp: false, bloodied: false });
  return pose;
}
