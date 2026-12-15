/** Shared ossuary carvings, spirit fire and masonry for the first crypt encounters. */
import * as THREE from 'three';
import { geo, glow, group, mirrored, part, type Vec3 } from '../kit';
import { cloth, hardware } from '../heroes/surfaces';
import { cranium, joint, BONE } from './colossusBone';

export const BRASS = '#d99a4c';
export const SLATE = '#394055';
export const CHARCOAL = '#1c2031';
export const MINT = '#42ffc7';
export const TAU = Math.PI * 2;

/** Use the small skull field even for the main effigy. These enemies can appear in groups. */
export function deathMask(parent: THREE.Group, light: string) {
  cranium(parent, false);
  mirrored((s) => {
    joint(parent, [s * 0.338, -0.024, 0.451], [0.212, 0.136, 0.098], '#161320', [0, s * 0.18, s * 0.31]);
    part(
      parent,
      geo.sphere(1, 10, 7),
      glow(light, 1.85),
      [s * 0.335, -0.026, 0.54],
      [0, s * 0.18, s * 0.32],
      [0.136, 0.076, 0.068],
    );
  });
  for (let i = -2; i <= 2; i++)
    joint(parent, [i * 0.116, -0.565, 0.62 - i * i * 0.023], [0.057, 0.09 + 0.012 * (i % 2), 0.078], BONE, [0, 0, i * 0.05]);
}

export function masonry(parent: THREE.Group, edge: string) {
  cloth(parent, geo.cyl(0.356, 0.377, 0.081, 8), CHARCOAL, [0, 0.041, 0]);
  cloth(parent, geo.cyl(0.287, 0.335, 0.094, 8), SLATE, [0, 0.129, 0]);
  hardware(parent, geo.cyl(0.302, 0.314, 0.021, 8), edge, [0, 0.177, 0]);
  for (let i = 0; i < 8; i++) {
    const buttress = group(parent, undefined, [0, (i * TAU) / 8, 0]);
    cloth(
      buttress,
      geo.slab(
        [
          [-0.068, 0],
          [0.068, 0],
          [0.055, 0.115],
          [0, 0.18],
          [-0.055, 0.115],
        ],
        0.085,
        0.006,
      ),
      SLATE,
      [0, 0.022, 0.319],
      [-0.39, 0, 0],
    );
    hardware(buttress, geo.octa(0.042), edge, [0, 0.103, 0.341], [-0.39, 0, 0], [0.71, 1.34, 0.4]);
  }
}

/** Curving flame, with forked tips. Built once and scaled at the wick during playback. */
export function flame(parent: THREE.Group, pos: Vec3, color: string, scale = 1) {
  const wick = group(parent, pos);
  wick.scale.setScalar(scale);
  const fire = glow(color, 1.58);
  part(wick, geo.sphere(0.054, 10, 8), fire, [0, 0.061, 0], undefined, [1, 1.34, 0.87]);
  part(
    wick,
    geo.slab(
      [
        [-0.045, 0.063],
        [0.042, 0.055],
        [0.03, 0.126],
        [0.057, 0.192],
        [-0.008, 0.142],
        [-0.033, 0.181],
        [-0.02, 0.116],
      ],
      0.025,
      0.003,
    ),
    fire,
  );
  return wick;
}
