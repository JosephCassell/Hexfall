import * as THREE from 'three';
import { anchor, ANCHOR_HAND, ANCHOR_HEAD, geo, glow, group, mirrored, node, part, type ModelSpec } from '../kit';
import type { ModelPose } from '../types';
import { cloth, hardware, panel, piping, type Pattern } from '../heroes/surfaces';
import { bone, joint } from './colossusBone';
import { TAU, BRASS, flame } from './relics';
import { habit, staffArm, crook, gilt, ebony } from './graveVestments';

const pine = '#174441',
  jade = '#297873',
  linen = '#e5d7b6',
  light = '#9affe1';

function mantle(body: THREE.Group, color: string) {
  const head = node(body, 'mourner', [0, 0.414, 0.073]);
  cloth(head, geo.sphere(0.208, 22, 16), pine, [0, 0.014, -0.053], undefined, [1, 1.071, 1.16]);
  const veil: Pattern = (u, v) => {
    const a = (u - 0.5) * 4.83;
    const r = 0.204 + 0.075 * v + 0.014 * v * Math.cos(a * 9);
    return [r * Math.sin(a), 0.052 - 0.423 * v + 0.023 * v * Math.cos(a * 9), -0.051 - r * Math.cos(a)];
  };
  panel(head, veil, 48, 10, jade, (u) => 0.86 + 0.163 * Math.sin(u * 43));
  piping(head, (t) => veil(t, 1), gilt, 0.008, 48);
  joint(head, [0, 0, 0.082], [0.16, 0.172, 0.117], ebony);
  joint(head, [0, -0.014, 0.103], [0.13, 0.144, 0.116], linen);
  mirrored((s) => {
    bone(
      head,
      [
        [0, 0.155, 0.136, 0.041],
        [s * 0.128, 0.107, 0.121, 0.04],
        [s * 0.174, -0.017, 0.073, 0.047],
        [s * 0.154, -0.151, 0.086, 0.059],
      ],
      { tint: jade },
    );
    hardware(
      head,
      geo.tube(
        [
          [0, 0.135, 0.18],
          [s * 0.112, 0.093, 0.159],
          [s * 0.15, -0.029, 0.113],
          [s * 0.127, -0.147, 0.129],
        ],
        0.011,
        18,
        5,
      ),
      gilt,
    );
    joint(head, [s * 0.055, 0.013, 0.203], [0.041, 0.027, 0.013], pine, [0, s * 0.39, -s * 0.21]);
    part(
      head,
      geo.sphere(0.021, 10, 6),
      glow(color, 1.68),
      [s * 0.055, 0.012, 0.216],
      [0, s * 0.39, -s * 0.21],
      [1.16, 0.58, 0.49],
    );
    for (let i = 0; i < 3; i++)
      joint(head, [s * (0.046 + 0.014 * i), -0.028 - 0.017 * i, 0.208 - 0.013 * i], [0.006, 0.012, 0.007], jade);
    hardware(head, geo.torus(0.034, 0.007, TAU, 14), BRASS, [s * 0.161, -0.093, 0.141]);
    part(head, geo.octa(0.021), glow(color, 1.68), [s * 0.161, -0.135, 0.141], undefined, [0.64, 1.45, 0.6]);
  });
  hardware(head, geo.torus(0.045, 0.011, TAU, 16), gilt, [0, 0.141, 0.186]);
  part(head, geo.octa(0.024), glow(light, 1.48), [0, 0.141, 0.19], undefined, [0.62, 1.45, 0.73]);
  for (let i = 0; i < 3; i++) {
    const r = 0.176 + 0.027 * i;
    cloth(
      body,
      geo.torus(r, 0.048, TAU, 22),
      i === 1 ? pine : jade,
      [0, 0.286 - 0.056 * i, 0.045],
      [1.52, 0, i === 1 ? 0.163 : -0.163],
    );
  }
  piping(
    body,
    (t) => {
      const a = (t - 0.5) * 2.34;
      return [0.229 * Math.sin(a), 0.081 + 0.089 * (1 - Math.cos(a)), 0.241 * Math.cos(a)];
    },
    BRASS,
    0.006,
    24,
  );
  for (let i = -6; i <= 6; i++) {
    const a = i * 0.195;
    hardware(body, geo.sphere(0.018, 8, 6), i % 2 ? BRASS : linen, [
      0.229 * Math.sin(a),
      0.081 + 0.089 * (1 - Math.cos(a)),
      0.241 * Math.cos(a),
    ]);
  }
  hardware(body, geo.octa(0.046), BRASS, [0, 0.057, 0.246], undefined, [0.74, 1.4, 0.37]);
  part(body, geo.octa(0.025), glow(color, 1.68), [0, 0.057, 0.263], undefined, [0.61, 1.36, 0.37]);
}

function lantern(body: THREE.Group, color: string) {
  const staff = node(staffArm(body, pine, BRASS), 'weapon');
  staff.rotation.y = -0.64;
  crook(staff, 0.614, 0.414);
  hardware(
    staff,
    geo.tube(
      [
        [0, 0.397, 0],
        [0, 0.547, 0],
        [-0.105, 0.628, 0.024],
        [-0.207, 0.565, 0.039],
        [-0.198, 0.516, 0.052],
      ],
      0.022,
      23,
      8,
    ),
    BRASS,
  );
  const lamp = node(staff, 'lantern', [-0.198, 0.523, 0.052]);
  lamp.rotation.y = 0.64;
  hardware(lamp, geo.torus(0.035, 0.008, TAU, 12), gilt, [0, -0.033, 0]);
  hardware(lamp, geo.cyl(0.024, 0.112, 0.074, 8), BRASS, [0, -0.099, 0]);
  hardware(lamp, geo.cyl(0.106, 0.054, 0.058, 8), BRASS, [0, -0.334, 0]);
  for (let i = 0; i < 4; i++) {
    const bar = group(lamp, undefined, [0, (TAU * (i + 0.5)) / 4, 0]);
    hardware(bar, geo.cyl(0.009, 0.011, 0.185, 6), ebony, [0, -0.217, 0.091]);
  }
  const spirit = node(lamp, 'soul', [0, -0.305, 0]);
  flame(spirit, [0, 0, 0], color, 0.9);
  part(lamp, geo.octa(0.03), glow(color, 1.66), [0, -0.385, 0], undefined, [0.69, 1.49, 0.67]);
  anchor(lamp, ANCHOR_HAND, [0, -0.214, 0]);
}

export function acolyte(color: string): ModelSpec {
  const root = new THREE.Group(),
    body = node(root, 'devotee', [0, 0.509, 0]);
  habit(root, body, pine, jade, BRASS);
  mantle(body, color);
  lantern(body, color);
  const arm = node(body, 'blessing', [0.197, 0.194, 0]);
  bone(
    arm,
    [
      [0, 0, 0, 0.094],
      [0.131, -0.193, 0.031, 0.081],
      [0.14, -0.086, 0.241, 0.102],
    ],
    { tint: pine },
  );
  hardware(arm, geo.cyl(0.104, 0.096, 0.051, 12), BRASS, [0.139, -0.104, 0.209], [1.09, 0, 0]);
  joint(arm, [0.14, -0.06, 0.31], [0.062, 0.058, 0.042], linen);
  for (let i = -1; i <= 1; i++)
    bone(
      arm,
      [
        [0.14 + 0.033 * i, -0.044, 0.321, 0.017],
        [0.14 + 0.041 * i, 0.012, 0.338, 0.014],
        [0.14 + 0.052 * i, 0.041, 0.329, 0.008],
      ],
      { tint: linen },
    );
  const glyph = node(arm, 'prayer', [0.142, 0.094, 0.37]);
  const heal = node(glyph, 'mend'),
    ward = node(glyph, 'ward');
  const aura = glow(light, 1.59);
  for (let i = 0; i < 6; i++) {
    const petal = group(heal, undefined, [0, 0, (TAU * i) / 6]);
    part(petal, geo.octa(0.054), aura, [0, 0.076, 0], undefined, [0.42, 1, 0.39]);
  }
  part(heal, geo.sphere(0.031), aura);
  part(
    ward,
    geo.tube(
      [
        [0, 0.117, 0],
        [0.116, 0.07, 0],
        [0.093, -0.057, 0],
        [0, -0.146, 0],
        [-0.093, -0.057, 0],
        [-0.116, 0.07, 0],
        [0, 0.117, 0],
      ],
      0.011,
      28,
      6,
    ),
    aura,
  );
  part(ward, geo.octa(0.063), aura, undefined, undefined, [0.6, 1.2, 0.46]);
  anchor(root, ANCHOR_HEAD, [0, 1.205, 0]);
  return { root, height: 1.205, radius: 0.37, bindPose };
}
function bindPose(root: THREE.Group) {
  const find = (n: string) => root.getObjectByName(n)!;
  const body = find('devotee'),
    head = find('mourner'),
    arm = find('blessing'),
    staff = find('weapon'),
    lamp = find('lantern'),
    soul = find('soul'),
    prayer = find('prayer'),
    heal = find('mend'),
    ward = find('ward');
  const pose = ({ time, cast, step = 0, abilityId }: ModelPose) => {
    const pulse = Math.sin(time * 2.63),
      protect = abilityId === 'e_unholy_ward';
    body.rotation.y = 0.059 * pulse - 0.186 * cast;
    head.rotation.set(0.052 + 0.14 * cast, -body.rotation.y, 0);
    staff.rotation.z = 0.044 * pulse + 0.14 * cast;
    lamp.rotation.z = -staff.rotation.z + 0.094 * Math.sin(time * 2.34) + 0.25 * step;
    soul.scale.setScalar(0.94 + 0.106 * Math.sin(time * 5.5) + 0.265 * cast);
    arm.rotation.x = 0.196 + 0.039 * pulse - (protect ? 0.568 : 0.724) * cast;
    prayer.rotation.x = -arm.rotation.x;
    prayer.scale.setScalar(0.001 + cast);
    heal.visible = cast > 0.001 && !protect;
    heal.rotation.z = time * 1.42;
    ward.visible = cast > 0.001 && protect;
  };
  pose({ time: 0, dt: 0, cast: 0, strike: 0, windingUp: false, bloodied: false });
  return pose;
}
