/** Star Weaver (Act III elite): a giant six-legged astral arachnid horror with obsidian chitin, cyan starlight abdomen, and crystal chelicerae. */

import * as THREE from 'three';
import { anchor, ANCHOR_HAND, ANCHOR_HEAD, geo, glow, group, idle, mat, metal, mirrored, node, part, type ModelSpec } from '../kit';
import { eyes } from './common';

export function starWeaver(color: string): ModelSpec {
  const root = new THREE.Group();
  const obsidian = mat('#0f172a', { roughness: 0.38, metalness: 0.35, flat: true });
  const carapace = mat('#1e293b', { roughness: 0.5, metalness: 0.25, flat: true });
  const astralSilver = metal('#cbd5e1');
  const nebula = mat('#083344', { roughness: 0.3, metalness: 0.2, transparent: 0.78 });
  const starlight = glow(color, 3.2);

  // Six giant arched obsidian legs (3 pairs) grounded cleanly at y >= 0.05.
  const legZ = [0.22, -0.02, -0.26];
  const legSpread = [0.5, 0.58, 0.48];
  const legArch = [0.72, 0.78, 0.7];
  mirrored((s) => {
    for (let i = 0; i < 3; i++) {
      const z = legZ[i];
      const sx = s * legSpread[i];
      const arch = legArch[i];
      part(
        root,
        geo.tube(
          [
            [s * 0.18, 0.46, z * 0.65],
            [sx * 0.72, arch, z * 0.9],
            [sx, 0.05, z * 1.15],
          ],
          0.036,
          12,
          6,
        ),
        obsidian,
      );
      part(root, geo.octa(0.055), carapace, [sx * 0.72, arch, z * 0.9]);
      part(root, geo.cone(0.032, 0.16, 4), astralSilver, [sx * 0.72, arch + 0.09, z * 0.9], [0, 0, s * -0.25]);
      part(root, geo.octa(0.028), starlight, [sx * 0.86, 0.38, z * 1.02]);
    }
  });

  // Obsidian cephalothorax & dorsal carapace spines.
  part(root, geo.sphere(0.23, 12, 10), obsidian, [0, 0.5, 0.14], [0, 0, 0], [1.06, 0.82, 1.22]);
  part(root, geo.dome(0.22, 10, 6), carapace, [0, 0.52, 0.12], [-0.15, 0, 0], [1.1, 0.65, 1.2]);
  for (let i = 0; i < 3; i++) {
    part(root, geo.cone(0.04, 0.22 + i * 0.04, 4), obsidian, [0, 0.68 + i * 0.04, 0.2 - i * 0.11], [-0.45, 0, 0]);
  }

  // Elevated astral abdomen (-z) enclosing a blazing cyan starlight core within obsidian ribs.
  const abdomen = group(root, [0, 0.76, -0.34], [0.34, 0, 0]);
  part(abdomen, geo.sphere(0.25, 12, 10), starlight, [0, 0, -0.02], [0, 0, 0], [0.95, 0.9, 1.22]);
  part(abdomen, geo.sphere(0.31, 14, 10), nebula, [0, 0, 0], [0, 0, 0], [1.0, 0.95, 1.28]);
  part(abdomen, geo.torus(0.29, 0.028, Math.PI * 1.35, 12, 5), obsidian, [0, 0.05, 0.08], [Math.PI / 2, 0, Math.PI * 0.825]);
  part(abdomen, geo.torus(0.27, 0.026, Math.PI * 1.35, 12, 5), obsidian, [0, 0.02, -0.1], [Math.PI / 2, 0, Math.PI * 0.825]);
  part(abdomen, geo.torus(0.21, 0.022, Math.PI * 1.35, 10, 5), astralSilver, [0, -0.02, -0.26], [Math.PI / 2, 0, Math.PI * 0.825]);
  part(abdomen, geo.cone(0.065, 0.22, 5), starlight, [0, 0, -0.46], [-Math.PI / 2, 0, 0]);

  // Orbiting constellation ring & starlight apex above the abdomen (rising to ~1.45).
  const stars = idle(node(root, 'constellation', [0, 1.22, -0.26]), { spin: 0.9, bob: 0.025, bobSpeed: 2.1 });
  part(stars, geo.torus(0.2, 0.013, Math.PI * 2, 16), astralSilver, [0, 0, 0], [0.35, 0, 0.2]);
  part(stars, geo.octa(0.065), starlight, [0, 0.165, 0]);
  mirrored((s) => part(stars, geo.octa(0.038), starlight, [s * 0.2, 0, 0]));

  // Multi-eyed arachnid head with 8 glowing eyes & twin crystal chelicerae.
  const head = group(root, [0, 0.54, 0.38]);
  part(head, geo.octa(0.15), obsidian, [0, 0.04, 0], [0, 0, 0], [1.1, 0.85, 1.0]);
  eyes(head, [0, 0.06, 0.135], color, 0.042, 0.024);
  eyes(head, [0, 0.11, 0.115], color, 0.078, 0.018);
  eyes(head, [0, 0.02, 0.145], color, 0.02, 0.015);
  eyes(head, [0, 0.09, 0.08], color, 0.105, 0.015);
  mirrored((s) => {
    part(head, geo.octa(0.045), carapace, [s * 0.085, -0.03, 0.12]);
    part(head, geo.cone(0.038, 0.2, 4), starlight, [s * 0.075, -0.11, 0.17], [Math.PI * 0.72, 0, s * -0.22]);
  });

  // Left pedipalp crystal scythe (+x) & right astral weaving foreclaw ('weapon' at -x).
  const left = group(root, [0.22, 0.56, 0.32], [-0.45, 0, 0.24]);
  part(left, geo.cyl(0.04, 0.032, 0.3, 6), obsidian, [0, -0.12, 0.06], [0.5, 0, 0]);
  part(left, geo.cone(0.045, 0.28, 4), starlight, [0, -0.28, 0.2], [Math.PI * 0.72, 0, 0]);

  const weapon = node(root, 'weapon', [-0.22, 0.58, 0.32], [-0.52, 0, -0.22]);
  part(weapon, geo.cyl(0.044, 0.035, 0.32, 6), obsidian, [0, -0.13, 0.06], [0.5, 0, 0]);
  part(weapon, geo.cone(0.052, 0.32, 4), astralSilver, [0, -0.3, 0.21], [Math.PI * 0.72, 0, 0]);
  part(weapon, geo.octa(0.048), starlight, [0, -0.36, 0.28]);

  anchor(weapon, ANCHOR_HAND, [0, -0.34, 0.26]);
  anchor(root, ANCHOR_HEAD, [0, 1.45, 0]);
  return { root, height: 1.45, radius: 0.56 };
}
