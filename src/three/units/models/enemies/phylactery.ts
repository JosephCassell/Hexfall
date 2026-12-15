/** A cut emerald vessel on an octagonal reliquary. The lid lifts to release its souls. */
import * as THREE from 'three';
import { anchor, ANCHOR_HAND, ANCHOR_HEAD, geo, glow, group, mat, mirrored, node, part, type ModelSpec } from '../kit';
import type { ModelPose } from '../types';
import { cloth, hardware } from '../heroes/surfaces';
import { BRASS, CHARCOAL, MINT, SLATE, TAU, masonry } from './relics';

const JADE = '#0a6657';
const HORIZONTAL = [Math.PI / 2, 0, 0] as const;

function pedestal(root: THREE.Group, color: string) {
  masonry(root, BRASS);
  cloth(root, geo.cyl(0.178, 0.241, 0.208, 8), CHARCOAL, [0, 0.278, 0]);
  for (let i = 0; i < 8; i++) {
    const column = group(root, undefined, [0, (TAU * i) / 8, 0]);
    cloth(column, geo.cyl(0.039, 0.056, 0.221, 6), SLATE, [0, 0.275, 0.199], [-0.27, 0, 0]);
    hardware(column, geo.octa(0.053), BRASS, [0, 0.274, 0.238], [-0.27, 0, 0], [0.72, 1.51, 0.47]);
    part(column, geo.octa(0.031), glow(color, 1.48), [0, 0.276, 0.255], [-0.27, 0, 0], [0.69, 1.52, 0.31]);
  }
  cloth(root, geo.cyl(0.277, 0.19, 0.064, 8), SLATE, [0, 0.39, 0]);
  hardware(root, geo.cyl(0.28, 0.275, 0.021, 8), BRASS, [0, 0.43, 0]);
  part(root, geo.torus(0.222, 0.009, TAU, 32), glow(color, 1.62), [0, 0.448, 0], HORIZONTAL);
  hardware(
    root,
    geo.lathe(
      [
        [0.173, 0.44],
        [0.181, 0.481],
        [0.211, 0.512],
        [0.191, 0.529],
        [0.126, 0.517],
        [0, 0.49],
      ],
      20,
    ),
    BRASS,
  );
}

function urn(root: THREE.Group, color: string) {
  const glass = mat('#289f89', { transparent: 0.32, roughness: 0.18, metalness: 0.17, doubleSide: true });
  part(
    root,
    geo.lathe(
      [
        [0.113, 0.47],
        [0.201, 0.55],
        [0.229, 0.704],
        [0.215, 0.824],
        [0.146, 0.896],
        [0.119, 0.941],
      ],
      24,
    ),
    glass,
  );
  for (const y of [0.526, 0.9, 0.943])
    hardware(root, geo.torus(y < 0.6 ? 0.19 : y < 0.91 ? 0.146 : 0.125, 0.016, TAU, 28), BRASS, [0, y, 0], HORIZONTAL);
  for (let i = 0; i < 6; i++) {
    const rib = group(root, undefined, [0, (TAU * (i + 0.5)) / 6, 0]);
    hardware(
      rib,
      geo.tube(
        [
          [0, 0.5, 0.176],
          [0, 0.625, 0.221],
          [0, 0.766, 0.23],
          [0, 0.85, 0.196],
          [0, 0.916, 0.134],
        ],
        0.012,
        16,
        6,
      ),
      BRASS,
    );
    hardware(rib, geo.octa(0.043), BRASS, [0, 0.564, 0.21], [-0.22, 0, 0], [0.84, 1.92, 0.47]);
    cloth(rib, geo.octa(0.026), JADE, [0, 0.564, 0.221], [-0.22, 0, 0], [0.85, 1.88, 0.62]);
  }
  mirrored((s) => {
    const handle = group(root, undefined, [0, (s * Math.PI) / 2, 0]);
    hardware(
      handle,
      geo.tube(
        [
          [0, 0.578, 0.202],
          [0, 0.684, 0.319],
          [0, 0.83, 0.336],
          [0, 0.891, 0.267],
          [0, 0.867, 0.221],
          [0, 0.821, 0.227],
        ],
        0.025,
        24,
        8,
      ),
      BRASS,
    );
    hardware(handle, geo.octa(0.047), BRASS, [0, 0.782, 0.337], undefined, [0.84, 1.46, 0.65]);
    part(handle, geo.octa(0.026), glow(color, 1.45), [0, 0.782, 0.359]);
  });
  const lid = node(root, 'seal', [0, 0.939, 0]);
  cloth(lid, geo.cyl(0.186, 0.146, 0.044, 12), JADE, [0, 0.021, 0]);
  hardware(
    lid,
    geo.lathe(
      [
        [0.19, 0.039],
        [0.182, 0.067],
        [0.12, 0.073],
        [0.063, 0.122],
        [0, 0.122],
      ],
      16,
    ),
    BRASS,
  );
  hardware(lid, geo.torus(0.058, 0.012, TAU, 16), BRASS, [0, 0.149, 0]);
  part(lid, geo.octa(0.042), glow(MINT, 1.55), [0, 0.149, 0], undefined, [0.78, 1.14, 0.71]);
  const soul = node(root, 'soul', [0, 0.712, 0]);
  part(soul, geo.octa(0.146), glow(color, 1.34), undefined, undefined, [0.86, 1.2, 0.86]);
  mirrored((s) => {
    part(soul, geo.octa(0.031), glow(MINT, 1.7), [s * 0.143, 0.049, 0], undefined, [0.65, 1.81, 0.65]);
    part(soul, geo.sphere(0.026, 10, 7), mat('#052d32'), [s * 0.044, 0.015, 0.093], [0, s * 0.46, s * 0.32], [1.13, 0.76, 0.62]);
  });
  anchor(soul, ANCHOR_HAND, [0, 0, 0.119]);
}

function inscriptions(root: THREE.Group, color: string) {
  const ring = node(root, 'runes', [0, 0.671, 0]);
  for (let i = 0; i < 4; i++) {
    const gem = group(ring, undefined, [0, (i * TAU) / 4, 0]);
    const stone = group(gem, [0, i % 2 ? 0.133 : -0.073, 0.433], [0.16, 0, 0]);
    const tablet = geo.slab(
      [
        [0, 0.102],
        [0.061, 0],
        [0, -0.102],
        [-0.061, 0],
      ],
      0.027,
      0.006,
    );
    hardware(stone, tablet, BRASS);
    mirrored((s) => {
      cloth(stone, tablet, CHARCOAL, [0, 0, s * 0.01], undefined, [0.8, 0.81, 0.58]);
      part(stone, geo.octa(0.033), glow(color, 1.45), [0, 0, s * 0.021], undefined, [0.75, 1.64, 0.36]);
    });
  }
  const wisps = node(root, 'escape', [0, 0.891, 0]);
  mirrored((s) => {
    part(
      wisps,
      geo.tube(
        [
          [s * 0.065, 0, 0],
          [s * 0.138, 0.068, 0.047],
          [s * 0.231, 0.113, -0.03],
          [s * 0.251, 0.189, -0.063],
        ],
        0.009,
        16,
        5,
      ),
      glow(color, 1.48),
    );
    part(wisps, geo.octa(0.037), glow(MINT, 1.7), [s * 0.251, 0.194, -0.063], undefined, [0.78, 1.68, 0.78]);
  });
}

function bindPose(root: THREE.Group) {
  const soul = root.getObjectByName('soul')!;
  const seal = root.getObjectByName('seal')!;
  const runes = root.getObjectByName('runes')!;
  const wisps = root.getObjectByName('escape')!;
  wisps.visible = false;
  return ({ time, cast }: ModelPose) => {
    const pulse = Math.sin(time * 2.8);
    soul.position.y = 0.712 + 0.023 * pulse + 0.099 * cast;
    soul.scale.setScalar(0.93 + 0.06 * pulse + 0.17 * cast);
    soul.rotation.y = 0.28 * Math.sin(time * 1.3);
    seal.position.y = 0.939 + 0.124 * cast;
    seal.rotation.y = cast * 0.65;
    runes.position.y = 0.671 + 0.027 * Math.sin(time * 2.1);
    runes.rotation.y = time * 0.51 + 0.66 * cast;
    runes.scale.setScalar(1 + 0.24 * cast);
    wisps.visible = cast > 0.02;
    wisps.scale.setScalar(cast);
    wisps.rotation.y = 0.63 * cast;
  };
}

export function phylactery(color: string): ModelSpec {
  const root = new THREE.Group();
  pedestal(root, color);
  urn(root, color);
  inscriptions(root, color);
  anchor(root, ANCHOR_HEAD, [0, 1.19, 0]);
  return { root, height: 1.19, radius: 0.39, bindPose };
}
