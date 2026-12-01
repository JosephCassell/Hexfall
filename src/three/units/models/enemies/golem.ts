/** Runic Golem: an ancient stone automaton carved with glowing cyan ward glyphs. */

import * as THREE from 'three';
import { anchor, ANCHOR_HAND, ANCHOR_HEAD, geo, glow, group, mat, mirrored, node, part, type ModelSpec } from '../kit';
import { eyes } from './common';

export function golem(color: string): ModelSpec {
  const root = new THREE.Group();
  const stone = mat(color, { roughness: 0.85, flat: true });
  const darkStone = mat('#44403c', { roughness: 0.9, flat: true });
  const rune = glow('#38bdf8', 2.8);

  // Heavy stone pillar legs.
  mirrored((s) => {
    part(root, geo.box(0.18, 0.08, 0.24), darkStone, [s * 0.2, 0.04, 0.04]);
    part(root, geo.cyl(0.12, 0.1, 0.45, 6), stone, [s * 0.2, 0.28, 0]);
    part(root, geo.box(0.14, 0.06, 0.14), rune, [s * 0.2, 0.36, 0.08]);
  });
  // Massive torso of blocky carved stone.
  part(root, geo.box(0.46, 0.44, 0.32), stone, [0, 0.76, 0]);
  part(root, geo.box(0.38, 0.04, 0.33), darkStone, [0, 0.58, 0]);
  // Warding glyphs carved in the chest.
  part(root, geo.box(0.04, 0.22, 0.02), rune, [0, 0.78, 0.165]);
  part(root, geo.box(0.2, 0.04, 0.02), rune, [0, 0.82, 0.165]);
  part(root, geo.octa(0.045), rune, [0, 0.78, 0.17]);
  // Heavy stone shoulders with defensive studs.
  mirrored((s) => {
    part(root, geo.box(0.2, 0.18, 0.22), darkStone, [s * 0.35, 1.02, 0], [0, 0, s * -0.2]);
    part(root, geo.cone(0.04, 0.12, 4), stone, [s * 0.35, 1.15, 0]);
  });
  // Square stone head sunk between the shoulders.
  part(root, geo.box(0.2, 0.18, 0.18), darkStone, [0, 1.12, 0.04]);
  part(root, geo.box(0.16, 0.04, 0.02), rune, [0, 1.14, 0.135]);
  eyes(root, [0, 1.14, 0.138], '#38bdf8', 0.045, 0.016);
  // Left stone arm resting.
  const left = group(root, [0.38, 0.9, 0], [-0.2, 0, 0.15]);
  part(left, geo.cyl(0.09, 0.08, 0.44, 6), stone, [0, -0.22, 0]);
  part(left, geo.box(0.14, 0.16, 0.14), darkStone, [0, -0.48, 0.02]);
  // Right stone arm swinging the stone fist (weapon node).
  const arm = node(root, 'weapon', [-0.38, 0.9, 0], [-0.55, 0, -0.15]);
  part(arm, geo.cyl(0.09, 0.08, 0.44, 6), stone, [0, -0.22, 0]);
  part(arm, geo.box(0.16, 0.2, 0.16), darkStone, [0, -0.52, 0.02]);
  part(arm, geo.box(0.12, 0.03, 0.04), rune, [0, -0.52, 0.105]);
  anchor(arm, ANCHOR_HAND, [0, -0.6, 0.04]);
  anchor(root, ANCHOR_HEAD, [0, 1.25, 0]);
  return { root, height: 1.25, radius: 0.48 };
}
