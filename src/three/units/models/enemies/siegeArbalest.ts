import * as THREE from 'three';
import { anchor, ANCHOR_HAND, ANCHOR_HEAD, geo, glow, mirrored, node, part, type ModelSpec } from '../kit';
import type { ModelPose } from '../types';
import { cloth, hardware, piping } from '../heroes/surfaces';
import { bone, joint } from './colossusBone';
import { TAU } from './relics';
import { harness, mail, shieldFace } from './plateGuard';

const brass = '#eaaa56',
  scarf = '#b83722',
  ember = '#ffa825',
  steel = '#455572';

function sallet(body: THREE.Group, color: string) {
  const head = node(body, 'sallet', [0, 0.49, 0.034]);
  hardware(head, geo.sphere(0.157, 16, 10), steel, undefined, undefined, [1, 1.08, 1.08]);
  hardware(head, geo.dome(0.176, 16, 7), color, [0, 0.036, 0]);
  hardware(head, geo.torus(0.184, 0.019, TAU, 18), brass, [0, 0.038, 0], [1.57, 0, 0], [1, 1.1, 1]);
  hardware(head, geo.cyl(0.165, 0.135, 0.121, 12), color, [0, -0.067, 0.029]);
  hardware(head, geo.box(0.221, 0.049, 0.047), mail, [0, 0.005, 0.152]);
  mirrored((s) => {
    part(head, geo.octa(0.035), glow(ember, 1.8), [s * 0.052, 0.004, 0.179], [0, 0, s * 0.148], [1.26, 0.39, 0.39]);
    for (let i = 0; i < 3; i++)
      hardware(
        head,
        geo.box(0.014, 0.068, 0.017),
        mail,
        [s * (0.026 + i * 0.026), -0.068, 0.182 - 0.009 * i],
        [0.22, 0, 0],
      );
    hardware(head, geo.cyl(0.051, 0.051, 0.053, 10), brass, [s * 0.154, -0.041, 0], [0, 0, 1.57]);
  });
  piping(head, (t) => [0, 0.038 + 0.18 * Math.sin(t * Math.PI), 0.179 * Math.cos(t * Math.PI)], brass, 0.021);
  for (let i = -1; i <= 1; i++)
    bone(
      head,
      [
        [0, 0.06, 0, 0.031],
        [i * 0.033, 0.274, -0.108, 0.043],
        [i * 0.045, 0.224, -0.267, 0.004],
      ],
      { tint: i ? scarf : '#f4642e' },
    );
}

function bow(arm: THREE.Group) {
  const bow = node(arm, 'arbalest', [0, -0.168, 0.24]);
  cloth(bow, geo.box(0.091, 0.079, 0.67), '#74392a', [0, 0, 0.054]);
  hardware(bow, geo.box(0.106, 0.041, 0.641), steel, [0, 0.043, 0.054]);
  for (const z of [-0.214, 0.047, 0.302]) hardware(bow, geo.box(0.118, 0.105, 0.034), brass, [0, 0.005, z]);
  mirrored((s) => {
    piping(bow, (t) => [s * t * 0.313, 0.023, 0.294 - 0.143 * t * t], steel, 0.034);
    piping(bow, (t) => [s * t * 0.313, 0.053, 0.294 - 0.143 * t * t], brass, 0.009);
    hardware(bow, geo.cyl(0.039, 0.039, 0.081, 10), brass, [s * 0.305, 0.029, 0.153]);
    piping(bow, (t) => [s * 0.305 * t, 0.072, -0.153 + 0.306 * t], '#efd6ac', 0.005);
  });
  const bolt = node(bow, 'quarrel');
  part(bolt, geo.cyl(0.014, 0.014, 0.55, 8), glow(ember, 1.8), [0, 0.085, 0.121], [1.57, 0, 0]);
  hardware(bolt, geo.octa(0.045), brass, [0, 0.085, 0.409], undefined, [1, 1, 2.18]);
  anchor(bow, ANCHOR_HAND, [0, 0.085, 0.481]);
}

export function siegeArbalest(color: string): ModelSpec {
  const root = new THREE.Group(),
    body = harness(root, steel, brass, scarf, false);
  sallet(body, color);
  const shield = node(root, 'pavise', [0.281, 0.462, 0.338], [0, 0.06, 0]);
  shieldFace(shield, steel, brass, false);
  hardware(shield, geo.box(0.091, 0.819, 0.052), scarf, [0, 0.016, 0.082]);
  mirrored((s) => {
    for (const y of [-0.223, 0.131, 0.231])
      piping(shield, (t) => [s * 0.183 * t, y - 0.108 * t, 0.123 - 0.069 * t * t], color, 0.023);
    const arm = node(body, s < 0 ? 'weapon' : 'brace', [s * 0.278, 0.252, 0]);
    bone(
      arm,
      [
        [0, 0, 0, 0.081],
        [s * 0.059, -0.209, 0.012, 0.072],
        [s * 0.023, -0.221, 0.234, 0.057],
      ],
      { tint: mail },
    );
    hardware(arm, geo.cyl(0.087, 0.073, 0.147, 10), color, [s * 0.036, -0.219, 0.138], [1.57, 0, 0]);
    joint(arm, [0, -0.228, 0.247], [0.069, 0.066, 0.071], mail);
    if (s < 0) bow(arm);
  });
  hardware(shield, geo.torus(0.102, 0.024, TAU, 12), brass, [0, -0.037, 0.124]);
  hardware(shield, geo.octa(0.086), mail, [0, -0.037, 0.124]);
  part(shield, geo.octa(0.049), glow(ember, 1.8), [0, -0.037, 0.195], undefined, [0.8, 1.46, 0.41]);
  anchor(root, ANCHOR_HEAD, [0, 1.29, 0]);
  return { root, height: 1.29, radius: 0.4, bindPose };
}

function bindPose(root: THREE.Group) {
  const find = (s: string) => root.getObjectByName(s)!;
  const torso = find('breastplate'),
    head = find('sallet'),
    arm = find('weapon'),
    bow = find('arbalest'),
    bolt = find('quarrel'),
    shield = find('pavise'),
    left = find('boot1'),
    right = find('boot-1');
  const pose = ({ time, cast, strike, step = 0, shotProgress }: ModelPose) => {
    const walk = step * Math.sin(9 * time),
      breath = Math.sin(time * 2.34);
    const smooth = THREE.MathUtils.smoothstep;
    const aim =
        shotProgress === undefined
          ? Math.max(cast, strike)
          : smooth(shotProgress, 0, 0.35) * (1 - smooth(shotProgress, 0.53, 1)),
      kick = shotProgress === undefined ? 0 : Math.max(0, 1 - Math.abs(shotProgress - 0.43) * 12);
    torso.rotation.set(0.079 + 0.018 * breath - 0.138 * kick, 0.043 * aim, 0.038 * walk);
    head.rotation.set(-0.151 + 0.103 * aim, -0.105 * aim, -0.138 * aim);
    arm.rotation.x = -0.28 - 0.864 * aim - 0.141 * kick;
    bow.rotation.x = -arm.rotation.x - torso.rotation.x + 0.33 * (1 - aim) - 0.088 * kick;
    bolt.visible = shotProgress === undefined || shotProgress < 0.35;
    shield.position.y = 0.462 + 0.089 * step;
    left.position.y = 0.49 + 0.092 * Math.max(0, walk);
    right.position.y = 0.49 + 0.092 * Math.max(0, -walk);
  };
  pose({ time: 0, dt: 0, cast: 0, strike: 0, windingUp: false, bloodied: false });
  return pose;
}
