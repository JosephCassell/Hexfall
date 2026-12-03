/** Null Automaton: four-legged obsidian antimagic obelisk construct with a cyan rune core and crushing monolith arm. */

import * as THREE from 'three';
import { anchor, ANCHOR_HAND, ANCHOR_HEAD, geo, glow, group, idle, mat, metal, mirrored, node, part, type ModelSpec } from '../kit';

export function nullAutomaton(color: string): ModelSpec {
  const root = new THREE.Group();
  const obsidian = mat('#111827', { roughness: 0.34, metalness: 0.45, flat: true });
  const ironPlate = metal('#334155');
  const trim = metal('#94a3b8');
  const cyanCore = glow(color, 3.1);

  // Four articulated obsidian-and-iron walker legs planted cleanly on y = 0.
  const legAngles = [Math.PI * 0.25, Math.PI * 0.75, -Math.PI * 0.25, -Math.PI * 0.75];
  for (const a of legAngles) {
    const leg = group(root, [0, 0, 0], [0, a, 0]);
    part(leg, geo.sphere(0.065, 8, 6), ironPlate, [0.2, 0.44, 0]);
    part(leg, geo.box(0.22, 0.075, 0.085), ironPlate, [0.28, 0.47, 0], [0, 0, 0.22]);
    part(leg, geo.octa(0.06), trim, [0.38, 0.49, 0]);
    part(leg, geo.cyl(0.055, 0.07, 0.44, 6), obsidian, [0.38, 0.26, 0]);
    part(leg, geo.box(0.14, 0.06, 0.14), ironPlate, [0.38, 0.03, 0]);
    part(leg, geo.box(0.02, 0.24, 0.08), cyanCore, [0.43, 0.26, 0]);
  }

  // Central octagonal chassis & tapering antimagic obelisk monolith.
  part(root, geo.cyl(0.26, 0.22, 0.16, 8), ironPlate, [0, 0.46, 0]);
  part(root, geo.cyl(0.18, 0.26, 0.74, 4), obsidian, [0, 0.9, 0], [0, Math.PI / 4, 0]);
  part(root, geo.cone(0.255, 0.26, 4), obsidian, [0, 1.4, 0], [0, Math.PI / 4, 0]);

  // Angular armored flank plates & exposed cyan rune core.
  mirrored((s) => {
    part(root, geo.box(0.1, 0.52, 0.28), ironPlate, [s * 0.24, 0.92, 0], [0, 0, s * -0.1]);
    part(root, geo.box(0.08, 0.18, 0.22), trim, [s * 0.28, 1.12, 0], [0, 0, s * -0.18]);
  });
  part(root, geo.torus(0.11, 0.022, Math.PI * 2, 8), trim, [0, 0.94, 0.19]);
  part(root, geo.octa(0.085), cyanCore, [0, 0.94, 0.2]);
  part(root, geo.box(0.04, 0.48, 0.02), cyanCore, [0, 0.94, 0.195]);
  part(root, geo.box(0.16, 0.04, 0.03), cyanCore, [0, 1.22, 0.18]);

  // Spinning antimagic ward crown around the obelisk apex.
  const crown = idle(node(root, 'nullCrown', [0, 1.36, 0]), { spin: -1.3 });
  part(crown, geo.torus(0.22, 0.015, Math.PI * 2, 8), trim, [0, 0, 0], [Math.PI / 2, 0, 0]);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    part(crown, geo.octa(0.035), cyanCore, [Math.cos(a) * 0.22, 0, Math.sin(a) * 0.22]);
  }

  // Left arm (+x) antimagic emitter pylon.
  const leftArm = group(root, [0.32, 1.04, 0.02], [-0.35, 0, 0.18]);
  part(leftArm, geo.box(0.13, 0.44, 0.15), obsidian, [0, -0.22, 0]);
  part(leftArm, geo.box(0.15, 0.12, 0.17), trim, [0, -0.4, 0]);
  part(leftArm, geo.octa(0.05), cyanCore, [0, -0.48, 0.02]);

  // Right arm ('weapon' at -x) crushing monolith gauntlet.
  const weapon = node(root, 'weapon', [-0.34, 1.06, 0.02], [-0.48, 0, -0.15]);
  part(weapon, geo.box(0.15, 0.3, 0.16), ironPlate, [0, -0.14, 0]);
  part(weapon, geo.box(0.2, 0.36, 0.22), obsidian, [0, -0.44, 0.03]);
  part(weapon, geo.box(0.21, 0.05, 0.23), cyanCore, [0, -0.46, 0.03]);
  part(weapon, geo.octa(0.065), cyanCore, [0, -0.62, 0.04]);

  anchor(weapon, ANCHOR_HAND, [0, -0.58, 0.06]);
  anchor(root, ANCHOR_HEAD, [0, 1.54, 0]);
  return { root, height: 1.54, radius: 0.46 };
}
