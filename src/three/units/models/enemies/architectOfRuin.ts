/** Architect of Ruin (Act III final boss): a colossal obsidian-and-gold celestial construct-god with spinning astrolabes, floating monolith shoulders, and lightning lance. */

import * as THREE from 'three';
import { anchor, ANCHOR_HAND, ANCHOR_HEAD, geo, glow, group, idle, mat, metal, mirrored, node, PAL, part, type ModelSpec } from '../kit';
import { eyes } from './common';

export function architectOfRuin(color: string): ModelSpec {
  const root = new THREE.Group();
  const obsidian = mat('#0d0d14', { roughness: 0.32, metalness: 0.45, flat: true });
  const gold = metal('#eab308');
  const bronze = metal('#92400e');
  const porcelain = mat(PAL.white, { roughness: 0.25 });
  const divine = glow(color, 3.2);

  // Architectural obsidian-and-gold pillar greaves & stepped plinth feet.
  mirrored((s) => {
    part(root, geo.box(0.22, 0.03, 0.3), gold, [s * 0.24, 0.02, 0.04]);
    part(root, geo.box(0.2, 0.08, 0.28), obsidian, [s * 0.24, 0.05, 0.04]);
    part(root, geo.cyl(0.11, 0.13, 0.56, 8), obsidian, [s * 0.24, 0.36, 0]);
    part(root, geo.torus(0.12, 0.022, Math.PI * 2, 10), gold, [s * 0.24, 0.64, 0], [Math.PI / 2, 0, 0]);
    part(root, geo.octa(0.05), divine, [s * 0.24, 0.64, 0.11]);
    part(root, geo.cyl(0.13, 0.105, 0.34, 8), bronze, [s * 0.24, 0.82, 0]);
  });

  // Sculpted construct-god torso, golden geometric apron, sovereign heart, and obsidian mantle.
  part(
    root,
    geo.lathe(
      [
        [0.22, 0.88],
        [0.32, 0.98],
        [0.22, 1.18],
        [0.38, 1.5],
        [0.24, 1.68],
      ],
      8,
    ),
    obsidian,
  );
  part(
    root,
    geo.slab(
      [
        [-0.11, 0],
        [0.11, 0],
        [0.15, 0.52],
        [-0.15, 0.52],
      ],
      0.03,
      0.006,
    ),
    gold,
    [0, 0.42, 0.22],
    [-0.05, 0, 0],
  );
  part(root, geo.torus(0.28, 0.028, Math.PI * 2, 12), gold, [0, 1.04, 0], [Math.PI / 2, 0, 0]);
  part(root, geo.torus(0.32, 0.026, Math.PI * 1.2, 12), gold, [0, 1.54, 0.04], [Math.PI / 2 + 0.2, 0, -Math.PI * 0.1]);
  part(root, geo.torus(0.13, 0.022, Math.PI * 2, 14), gold, [0, 1.38, 0.26]);
  part(root, geo.octa(0.095), divine, [0, 1.38, 0.26]);
  part(root, geo.cape(0.68, 1.28, 0.18, 1.38, 0), obsidian, [0, 1.56, -0.18]);

  // Precessing outer & inner golden astrolabe rings behind the torso.
  const outerRing = idle(node(root, 'astrolabeOuter', [0, 1.48, -0.22]), { spin: 0.75 });
  const g1 = group(outerRing, [0, 0, 0], [0.28, 0, 0.38]);
  part(g1, geo.torus(0.48, 0.022, Math.PI * 2, 24), gold);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    part(g1, geo.octa(0.045), divine, [Math.cos(a) * 0.48, Math.sin(a) * 0.48, 0]);
  }

  const innerRing = idle(node(root, 'astrolabeInner', [0, 1.48, -0.22]), { spin: -1.35 });
  const g2 = group(innerRing, [0, 0, 0], [-0.35, 0, -0.42]);
  part(g2, geo.torus(0.34, 0.018, Math.PI * 2, 20), gold);
  mirrored((s) => part(g2, geo.octa(0.036), bronze, [0, s * 0.34, 0]));

  // Floating carved obsidian monolith shoulders with inlaid golden & lightning runes.
  const monoliths = idle(node(root, 'monoliths', [0, 1.62, 0]), { bob: 0.035, bobSpeed: 1.8 });
  mirrored((s) => {
    part(monoliths, geo.box(0.16, 0.44, 0.16), obsidian, [s * 0.52, 0, -0.02], [0, 0, s * -0.18]);
    part(monoliths, geo.cone(0.115, 0.14, 4), gold, [s * 0.56, 0.27, -0.02], [0, Math.PI / 4, s * -0.18]);
    part(monoliths, geo.cone(0.1, 0.12, 4), obsidian, [s * 0.48, -0.27, -0.02], [Math.PI, Math.PI / 4, s * 0.18]);
    part(monoliths, geo.box(0.04, 0.3, 0.17), divine, [s * 0.52, 0, -0.02], [0, 0, s * -0.18]);
    part(monoliths, geo.torus(0.13, 0.015, Math.PI * 2, 8), gold, [s * 0.52, 0, -0.02], [Math.PI / 2, 0, s * -0.18]);
  });

  // Serene porcelain & gold bisected face-plate crowned with golden spires (rising to 2.05).
  part(root, geo.cyl(0.135, 0.12, 0.24, 10), obsidian, [0, 1.78, 0.02]);
  part(root, geo.sphere(0.135, 12, 10), porcelain, [0, 1.77, 0.06], [0, 0, 0], [0.88, 1.08, 0.85]);
  part(root, geo.box(0.022, 0.22, 0.04), gold, [0, 1.77, 0.17]);
  part(root, geo.torus(0.13, 0.016, Math.PI, 12), gold, [0, 1.78, 0.06]);
  eyes(root, [0, 1.78, 0.172], color, 0.046, 0.02);
  part(root, geo.torus(0.14, 0.02, Math.PI * 2, 12), gold, [0, 1.88, 0.03], [Math.PI / 2, 0, 0]);
  part(root, geo.cone(0.038, 0.22, 4), gold, [0, 1.94, 0.04]);
  mirrored((s) => part(root, geo.cone(0.03, 0.16, 4), gold, [s * 0.11, 1.92, 0.04], [0, 0, s * -0.22]));

  // Left arm (+x): construct hand cradling a levitating celestial octahedron.
  const left = group(root, [0.42, 1.48, 0.06], [-0.52, 0, 0.16]);
  part(left, geo.cyl(0.065, 0.055, 0.56, 8), obsidian, [0, -0.26, 0]);
  part(left, geo.torus(0.068, 0.015, Math.PI * 2, 10), gold, [0, -0.46, 0], [Math.PI / 2, 0, 0]);
  part(left, geo.octa(0.075), divine, [0, -0.62, 0.08]);
  part(left, geo.torus(0.1, 0.012, Math.PI * 2, 12), gold, [0, -0.62, 0.08], [0.5, 0.4, 0]);

  // Right arm ('weapon' at -x): sovereign golden lightning lance angled upward.
  const weapon = node(root, 'weapon', [-0.44, 1.5, 0.08], [-0.55, 0, -0.12]);
  part(weapon, geo.cyl(0.068, 0.058, 0.56, 8), obsidian, [0, -0.26, 0]);
  part(weapon, geo.sphere(0.072, 8, 6), gold, [0, -0.54, 0]);
  part(weapon, geo.cyl(0.026, 0.032, 1.7, 8), gold, [0, -0.56, 0.51], [Math.PI / 2, 0, 0]);
  part(weapon, geo.cone(0.14, 0.22, 8), obsidian, [0, -0.56, 0.34], [Math.PI / 2, 0, 0]);
  part(weapon, geo.torus(0.145, 0.018, Math.PI * 2, 12), gold, [0, -0.56, 0.24]);
  part(weapon, geo.torus(0.09, 0.016, Math.PI * 2, 12), divine, [0, -0.56, 1.18]);
  part(weapon, geo.cone(0.075, 0.48, 4), divine, [0, -0.56, 1.56], [Math.PI / 2, Math.PI / 4, 0]);
  mirrored((s) => part(weapon, geo.cone(0.032, 0.32, 4), gold, [s * 0.085, -0.56, 1.38], [Math.PI / 2, 0, s * -0.12]));

  anchor(weapon, ANCHOR_HAND, [0, -0.56, 1.18]);
  anchor(root, ANCHOR_HEAD, [0, 2.05, 0]);
  return { root, height: 2.05, radius: 0.64 };
}
