/** A horned ward bound with rope, oath ribbons and two swinging skull charms. */
import * as THREE from 'three';
import { anchor, ANCHOR_HAND, ANCHOR_HEAD, geo, glow, group, mirrored, node, part, type ModelSpec } from '../kit';
import type { ModelPose } from '../types';
import { cloth, hardware, panel, type Pattern } from '../heroes/surfaces';
import { AGED, BONE, bone, joint } from './colossusBone';
import { BRASS, CHARCOAL, deathMask, flame, masonry, TAU } from './relics';

const BARK = '#593124';
const ROPE = '#b68957';
const RED = '#ad2939';

function timber(root: THREE.Group, color: string) {
  masonry(root, '#836047');
  cloth(root, geo.cyl(0.145, 0.181, 0.937, 9), BARK, [0, 0.631, 0]);
  for (let i = 0; i < 9; i++) {
    const stave = group(root, undefined, [0, (i * TAU) / 9, 0]);
    cloth(stave, geo.cyl(0.026, 0.041, 0.872, 5), '#38232a', [0, 0.626, 0.148], [-0.038, 0, 0]);
    bone(
      stave,
      [
        [0, 0.149, 0.211, 0.056],
        [0, 0.277, 0.231, 0.034],
        [0, 0.378, 0.197, 0],
      ],
      { tint: AGED },
    );
  }
  cloth(root, geo.cyl(0.066, 0.074, 0.871, 9), BARK, [0, 0.79, 0], [0, 0, Math.PI / 2]);
  for (const y of [0.39, 0.704, 0.874]) {
    for (let i = -1; i <= 1; i++)
      cloth(root, geo.torus(0.215 - y * 0.046, 0.014, TAU, 18), ROPE, [0, y + 0.026 * i, 0], [1.57 + i * 0.048, 0.056, 0]);
  }
  mirrored((s) => {
    cloth(
      root,
      geo.tube(
        [
          [s * 0.187, 0.944, -0.065],
          [s * 0.149, 0.896, 0.113],
          [0, 0.788, 0.187],
          [-s * 0.166, 0.674, 0.096],
          [-s * 0.179, 0.632, -0.076],
        ],
        0.017,
        16,
        7,
      ),
      ROPE,
    );
    for (let i = -1; i <= 1; i++)
      cloth(root, geo.torus(0.073, 0.012, TAU, 14), ROPE, [s * 0.349 + i * 0.025, 0.792, 0], [0, 1.57, 0]);
    hardware(root, geo.octa(0.071), CHARCOAL, [s * 0.42, 0.792, 0], undefined, [1.36, 1.13, 1.13]);
    const ribbon = node(root, 'ribbon' + s, [s * 0.227, 0.782, -0.035]);
    const strip: Pattern = (u, v) => [
      s * (0.106 * (u - 0.5) + 0.048 * v + 0.039 * Math.sin(v * 6)),
      -v * (0.467 + 0.082 * Math.abs(2 * u - 1)),
      0.035 * Math.sin(6 * v + u),
    ];
    panel(ribbon, strip, 8, 16, RED, (u, v) => 0.74 + 0.27 * Math.cos(5 * u + v * 7));
    for (const u of [0.08, 0.92])
      cloth(
        ribbon,
        geo.tube(
          Array.from({ length: 12 }, (_, i) => strip(u, i / 11)),
          0.005,
          12,
          5,
        ),
        ROPE,
      );
  });
  hardware(root, geo.octa(0.094), CHARCOAL, [0, 0.559, 0.192], undefined, [1, 1.56, 0.41]);
  part(root, geo.octa(0.061), glow(color, 1.7), [0, 0.559, 0.225], undefined, [0.82, 1.51, 0.31]);
}

function effigy(root: THREE.Group, color: string) {
  const crown = group(root, [0, 1.074, 0.067], [-0.115, 0, 0]);
  const mask = group(crown);
  mask.scale.setScalar(0.294);
  deathMask(mask, color);
  mirrored((s) => {
    // A broad curled horn and a thinner inner tine frame the central flame.
    bone(
      crown,
      [
        [s * 0.143, 0.043, -0.043, 0.087],
        [s * 0.25, 0.087, -0.067, 0.079],
        [s * 0.359, 0.179, -0.09, 0.053],
        [s * 0.388, 0.274, -0.066, 0.034],
        [s * 0.329, 0.356, 0.024, 0],
      ],
      { tint: BONE, horn: true, sides: 12 },
    );
    bone(
      crown,
      [
        [s * 0.256, 0.089, -0.065, 0.047],
        [s * 0.243, 0.218, -0.096, 0.032],
        [s * 0.184, 0.289, -0.061, 0],
      ],
      { tint: AGED, horn: true },
    );
    for (let i = 0; i < 2; i++)
      hardware(
        crown,
        geo.torus(0.079, 0.012, TAU, 14),
        BRASS,
        [s * (0.199 + 0.031 * i), 0.062 + i * 0.012, -0.057],
        [0, 1.57, s * 0.41],
      );
    const charm = node(root, 'trophy' + s, [s * 0.347, 0.779, 0.036]);
    cloth(charm, geo.cyl(0.011, 0.011, 0.113, 7), ROPE, [0, -0.056, 0]);
    const face = group(charm, [0, -0.184, 0], [-0.15, s * 0.37, -s * 0.086]);
    face.scale.setScalar(0.147);
    deathMask(face, color);
    for (let i = -1; i <= 1; i++) {
      const x = i * 0.049;
      const length = i === 0 ? 0.153 : 0.095;
      joint(charm, [x, -0.274, 0], [0.02, 0.021, 0.02], RED);
      bone(
        charm,
        [
          [x, -0.289, 0, 0.012],
          [x, -0.312, 0, 0.022],
          [x + s * 0.027, -0.288 - length, 0.029, 0],
        ],
        { tint: BONE },
      );
    }
  });
  const crest = node(crown, 'crest', [0, 0.215, -0.014]);
  flame(crest, [0, 0, 0], color, 0.91);
  anchor(crest, ANCHOR_HAND, [0, 0.076, 0]);
  hardware(crown, geo.octa(0.042), BRASS, [0, 0.123, 0.188], [-0.49, 0, 0], [1, 1.53, 0.46]);
  cloth(crown, geo.octa(0.026), RED, [0, 0.129, 0.199], [-0.49, 0, 0], [1, 1.54, 0.49]);
}

function wards(root: THREE.Group, color: string) {
  const lights = node(root, 'wards', [0, 0.811, 0]);
  mirrored((s) => flame(lights, [s * 0.39, 0.032, 0], color, 0.78));
  const pulse = node(root, 'blight', [0, 0.2, 0]);
  part(pulse, geo.torus(0.452, 0.007, TAU, 48), glow(color, 1.51), undefined, [Math.PI / 2, 0, 0]);
  for (let i = 0; i < 8; i++) {
    const rune = group(pulse, undefined, [0, (TAU * i) / 8, 0]);
    part(rune, geo.octa(0.035), glow(color, 1.51), [0, 0, 0.451], undefined, [0.69, 1.26, 0.62]);
  }
}

function bindPose(root: THREE.Group) {
  const crest = root.getObjectByName('crest')!;
  const lights = root.getObjectByName('wards')!;
  const pulse = root.getObjectByName('blight')!;
  const sides = [-1, 1].map((s) => ({
    s,
    charm: root.getObjectByName('trophy' + s)!,
    ribbon: root.getObjectByName('ribbon' + s)!,
  }));
  pulse.visible = false;
  return ({ time, cast }: ModelPose) => {
    const flicker = Math.sin(5 * time) + 0.53 * Math.sin(11 * time);
    crest.scale.set(1 + 0.32 * cast, 0.87 + 0.092 * flicker + 0.37 * cast, 1);
    crest.rotation.y = time * 0.83;
    lights.scale.y = 1 + 0.09 * flicker + 0.62 * cast;
    pulse.visible = cast > 0.03;
    pulse.scale.set(1 + 0.4 * cast, cast, 1 + 0.4 * cast);
    pulse.position.y = 0.2 + 0.306 * cast;
    for (const { s, charm, ribbon } of sides) {
      charm.rotation.z = 0.074 * Math.sin(time * 2.76 + s) + s * 0.29 * cast;
      ribbon.rotation.x = 0.169 + 0.092 * Math.sin(time * 3.17 + s) + 0.51 * cast;
      ribbon.rotation.z = s * (0.055 + 0.127 * cast);
    }
  };
}

export function cursedTotem(color: string): ModelSpec {
  const root = new THREE.Group();
  timber(root, color);
  effigy(root, color);
  wards(root, color);
  anchor(root, ANCHOR_HEAD, [0, 1.49, 0]);
  return { root, height: 1.49, radius: 0.42, bindPose };
}
