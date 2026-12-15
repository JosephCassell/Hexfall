import * as THREE from 'three';
import { anchor, ANCHOR_HAND, ANCHOR_HEAD, geo, glow, group, mirrored, node, part, type ModelSpec } from '../kit';
import type { ModelPose } from '../types';
import { hardware, piping } from '../heroes/surfaces';

import { TAU } from './relics';

const basalt = '#22283e',
  steel = '#526887',
  rim = '#dfaf6d',
  ice = '#45eaff';

// Opposite corners move together. Each pair shares its merged geometry.
function carriage(root: THREE.Group, color: string) {
  hardware(root, geo.cyl(0.271, 0.219, 0.192, 8), basalt, [0, 0.473, 0]);
  for (const y of [0.396, 0.526]) hardware(root, geo.cyl(0.279, 0.279, 0.031, 8), rim, [0, y, 0]);
  mirrored((pair) => {
    const axle = node(root, 'axle' + pair);
    mirrored((s) => {
      const leg = group(axle, undefined, [0, Math.atan2(s, s * pair), 0]);
      hardware(leg, geo.box(0.128, 0.116, 0.316), steel, [0, 0.45, 0.285], [-0.221, 0, 0]);
      hardware(leg, geo.cyl(0.102, 0.102, 0.199, 10), rim, [0, 0.462, 0.402], [0, 0, 1.57]);
      hardware(leg, geo.cyl(0.122, 0.089, 0.373, 6), basalt, [0, 0.286, 0.463], [-0.37, 0, 0]);
      hardware(leg, geo.octa(0.119), steel, [0, 0.318, 0.549], [-0.33, 0, 0], [1, 1.63, 0.6]);
      part(leg, geo.octa(0.046), glow(color, 1.86), [0, 0.314, 0.617], [-0.33, 0, 0], [0.67, 2.19, 0.32]);
      hardware(leg, geo.cyl(0.108, 0.137, 0.093, 8), rim, [0, 0.112, 0.533]);
      hardware(leg, geo.cyl(0.139, 0.16, 0.094, 8), basalt, [0, 0.047, 0.554], undefined, [1, 1, 1.14]);
    });
  });
}

function spire(body: THREE.Group, color: string) {
  hardware(
    body,
    geo.lathe(
      [
        [0.001, 0],
        [0.269, 0.018],
        [0.334, 0.392],
        [0.255, 0.631],
        [0.181, 0.814],
        [0.001, 1.015],
      ],
      8,
    ),
    basalt,
  );
  for (let i = 0; i < 8; i++) {
    const flank = group(body, undefined, [0, (i * TAU) / 8, 0]);
    hardware(flank, geo.octa(0.123), steel, [0, 0.414, 0.288], undefined, [0.97, 2.33, 0.45]);
    hardware(flank, geo.octa(0.046), rim, [0, 0.728, 0.226], [-0.38, 0, 0], [0.86, 2.26, 0.43]);
    part(flank, geo.octa(0.023), glow(color, 1.86), [0, 0.734, 0.241], [-0.38, 0, 0], [0.75, 2.98, 0.44]);
  }
  for (const y of [0.121, 0.594]) hardware(body, geo.cyl(0.302, 0.306, 0.039, 8), rim, [0, y, 0]);
  const crown = node(body, 'ward', [0, 0.813, 0]);
  hardware(crown, geo.torus(0.275, 0.016, TAU, 8), rim, undefined, [1.57, 0, 0]);
  for (let i = 0; i < 4; i++) {
    const fin = group(crown, undefined, [0, (i * TAU) / 4, 0]);
    hardware(fin, geo.octa(0.068), steel, [0, 0, 0.275], undefined, [1, 1.71, 0.64]);
    part(fin, geo.octa(0.039), glow(color, 1.86), [0, 0, 0.306], undefined, [1, 1.62, 0.72]);
  }
  const core = node(body, 'exposedCore', [0, 0.369, -0.342]);
  hardware(core, geo.torus(0.147, 0.031, TAU, 8), rim);
  part(core, geo.octa(0.114), glow(ice, 1.8), undefined, undefined, [1, 1.34, 1]);
  const lens = group(body, [0, 0.391, 0.343]);
  hardware(lens, geo.cyl(0.19, 0.201, 0.088, 12), basalt, undefined, [1.57, 0, 0]);
  hardware(lens, geo.torus(0.184, 0.023, TAU, 12), rim, [0, 0, 0.044]);
  part(lens, geo.torus(0.141, 0.009, TAU, 12), glow(color, 1.86), [0, 0, 0.051]);
  const iris = node(lens, 'iris', [0, 0, 0.068]);
  part(iris, geo.octa(0.111), glow(ice, 1.8), undefined, undefined, [1.09, 1, 0.61]);
  hardware(iris, geo.octa(0.054), basalt, [0, 0, 0.062], undefined, [0.58, 1.58, 0.44]);
  const charge = node(lens, 'nullifier', [0, 0, 0.172]);
  part(charge, geo.torus(0.236, 0.012, TAU, 6), glow(ice, 1.8));
  part(charge, geo.octa(0.081), glow(ice, 1.8), undefined, undefined, [1, 1, 2.11]);
}

export function nullAutomaton(color: string): ModelSpec {
  const root = new THREE.Group(),
    body = node(root, 'spire', [0, 0.525, 0]);
  carriage(root, color);
  spire(body, color);
  mirrored((s) => {
    const arm = node(body, s < 0 ? 'weapon' : 'pylon', [s * 0.399, 0.449, 0]);
    hardware(arm, geo.cyl(0.148, 0.148, 0.241, 10), steel, undefined, [0, 0, 1.57]);
    hardware(arm, geo.cyl(0.103, 0.103, 0.267, 8), basalt, [0, 0, 0], [0, 0, 1.57]);
    part(arm, geo.cyl(0.062, 0.062, 0.277, 8), glow(color, 1.86), undefined, [0, 0, 1.57]);
    hardware(arm, geo.box(0.144, 0.283, 0.129), basalt, [0, -0.171, 0]);
    const cuff = group(arm, [0, -0.332, 0.061], [-0.388, 0, 0]);
    hardware(cuff, geo.cyl(0.162, 0.139, 0.28, 8), steel);
    for (const y of [-0.103, 0.102]) hardware(cuff, geo.cyl(0.166, 0.167, 0.031, 8), rim, [0, y, 0]);
    for (let i = 0; i < 8; i++) {
      const plate = group(cuff, undefined, [0, (i * TAU) / 8, 0]);
      hardware(plate, geo.box(0.099, 0.185, 0.027), basalt, [0, 0, 0.148]);
      part(plate, geo.octa(0.034), glow(color, 1.86), [0, 0, 0.164], undefined, [0.72, 2.11, 0.41]);
    }
    if (s < 0) {
      for (let i = -1; i <= 1; i++) hardware(cuff, geo.box(0.076, 0.134, 0.183), basalt, [i * 0.082, -0.178, 0.021]);
      anchor(cuff, ANCHOR_HAND, [0, -0.24, 0.028]);
    } else part(cuff, geo.octa(0.101), glow(color, 1.86), [0, -0.135, 0], undefined, [1, 1.61, 1]);
  });
  mirrored((s) => piping(body, (t) => [s * (0.122 + 0.176 * t), 0.219 - 0.111 * t, 0.282 - 0.183 * t], rim, 0.021));
  anchor(root, ANCHOR_HEAD, [0, 1.54, 0]);
  return { root, height: 1.54, radius: 0.46, bindPose };
}

function bindPose(root: THREE.Group) {
  const find = (s: string) => root.getObjectByName(s)!;
  const body = find('spire'),
    iris = find('iris'),
    ray = find('nullifier'),
    crown = find('ward'),
    fist = find('weapon'),
    pylon = find('pylon'),
    a = find('axle1'),
    b = find('axle-1');
  const pose = ({ time, cast, strike, step = 0, abilityId }: ModelPose) => {
    const walk = Math.sin(time * 8) * step,
      beam = abilityId === 'e_null_beam',
      charge = beam ? Math.max(cast, strike) : 0;
    const hit = beam ? 0 : strike,
      wind = beam ? 0 : cast * (1 - strike);
    a.position.set(0, 0.107 * Math.max(0, walk), walk * 0.078);
    b.position.set(0, 0.107 * Math.max(0, -walk), -walk * 0.078);
    body.rotation.set(0.019 * Math.sin(time * 2) + 0.153 * hit, -0.273 * wind + 0.376 * hit, 0.028 * walk);
    fist.rotation.set(-0.45 - 1.69 * wind - 1.23 * hit, 0, -0.321 - 0.195 * wind);
    pylon.rotation.set(-0.426 - 0.62 * charge, 0, 0.317);
    crown.rotation.y = 0.414 * time + charge * 1.46;
    iris.scale.setScalar(1 + 0.089 * Math.sin(time * 3) + 0.21 * charge);
    ray.visible = charge > 0;
    ray.scale.setScalar(charge);
    ray.rotation.z = time * 2.8;
  };
  pose({ time: 0, dt: 0, cast: 0, strike: 0, windingUp: false, bloodied: false });
  return pose;
}
