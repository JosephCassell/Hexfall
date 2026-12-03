/** Rift Inquisitor (Act III twin elite): an iron-indigo inquisitor in a pointed mitre helm wielding a crackling lightning twin-glaive. */

import * as THREE from 'three';
import { anchor, ANCHOR_HAND, ANCHOR_HEAD, geo, glow, group, idle, mat, metal, mirrored, node, part, type ModelSpec } from '../kit';
import { eyes } from './common';

export function riftInquisitor(color: string): ModelSpec {
  const root = new THREE.Group();
  const indigo = mat('#1e1b4b', { roughness: 0.68, flat: true });
  const trimCloth = mat('#312e81', { roughness: 0.6, flat: true });
  const darkIron = metal('#334155');
  const silver = metal('#cbd5e1');
  const lightning = glow(color, 3.2);

  // Armored inquisitor boots and greaves.
  mirrored((s) => {
    part(root, geo.box(0.1, 0.06, 0.18), darkIron, [s * 0.11, 0.035, 0.03]);
    part(root, geo.cyl(0.052, 0.045, 0.42, 7), darkIron, [s * 0.11, 0.26, 0]);
  });

  // Flared iron-indigo cassock, cuirass, stole, and sweeping cape.
  part(
    root,
    geo.lathe(
      [
        [0.24, 0.16],
        [0.21, 0.46],
        [0.15, 0.72],
        [0.2, 1.04],
        [0.13, 1.16],
      ],
      10,
    ),
    indigo,
  );
  part(root, geo.box(0.28, 0.32, 0.2), darkIron, [0, 0.92, 0.02]);
  part(root, geo.box(0.13, 0.62, 0.03), trimCloth, [0, 0.52, 0.16], [-0.08, 0, 0]);
  part(root, geo.torus(0.17, 0.022, Math.PI * 2, 12), silver, [0, 0.74, 0], [Math.PI / 2, 0, 0]);
  part(root, geo.octa(0.05), lightning, [0, 0.94, 0.14]);
  part(root, geo.cape(0.46, 0.98, 0.15, 1.35, 0.04), trimCloth, [0, 1.12, -0.11]);

  // Bladed inquisitorial pauldrons.
  mirrored((s) => {
    part(root, geo.dome(0.13, 10, 6), darkIron, [s * 0.23, 1.08, 0], [0, 0, s * -0.35]);
    part(root, geo.cone(0.04, 0.18, 4), silver, [s * 0.26, 1.2, -0.02], [0, 0, s * -0.28]);
  });

  // Iron faceplate & tall pointed mitre helm.
  part(root, geo.cyl(0.095, 0.105, 0.18, 8), darkIron, [0, 1.22, 0.02]);
  part(root, geo.box(0.02, 0.1, 0.03), silver, [0, 1.21, 0.11]);
  eyes(root, [0, 1.23, 0.108], color, 0.038, 0.016);
  part(root, geo.torus(0.105, 0.018, Math.PI * 2, 10), silver, [0, 1.27, 0.02], [Math.PI / 2 - 0.06, 0, 0]);
  part(root, geo.cone(0.105, 0.26, 6), indigo, [0, 1.35, 0.02], [-0.06, 0, 0], [1, 1, 0.68]);
  part(root, geo.cone(0.032, 0.26, 4), silver, [0, 1.35, 0.03], [-0.06, 0, 0]);

  // Spinning rift-sigil halo behind the mitre.
  const sigil = idle(node(root, 'sigil', [0, 1.33, -0.13]), { spin: 1.5 });
  part(sigil, geo.torus(0.16, 0.013, Math.PI * 2, 14), silver);
  mirrored((s) => part(sigil, geo.octa(0.032), lightning, [s * 0.16, 0, 0]));

  // Left arm (+x): rift-binding gauntlet channeling an arc orb.
  const left = group(root, [0.24, 1.04, 0.04], [-0.55, 0, 0.2]);
  part(left, geo.cyl(0.042, 0.036, 0.36, 7), darkIron, [0, -0.17, 0]);
  part(left, geo.octa(0.048), lightning, [0, -0.38, 0.04]);

  // Right arm ('weapon' at -x): crackling lightning twin-glaive held diagonally above floor.
  const weapon = node(root, 'weapon', [-0.24, 1.04, 0.04], [-0.45, 0, -0.15]);
  part(weapon, geo.cyl(0.044, 0.038, 0.36, 7), darkIron, [0, -0.17, 0]);

  const glaive = group(weapon, [0, -0.36, 0.06], [1.05, 0, 0.18]);
  part(glaive, geo.cyl(0.02, 0.02, 0.96, 8), darkIron, [0, 0.16, 0]);
  // Upper glaive blade & lightning prong.
  part(glaive, geo.torus(0.055, 0.015, Math.PI * 2, 10), silver, [0, 0.64, 0], [Math.PI / 2, 0, 0]);
  part(glaive, geo.cone(0.062, 0.34, 4), silver, [0, 0.82, 0.02], [0.12, 0, 0], [0.48, 1, 1.15]);
  part(glaive, geo.cone(0.032, 0.24, 4), lightning, [0, 0.78, 0.07], [0.24, 0, 0]);
  // Lower counter-blade & lightning prong (cleanly above y = 0.22).
  part(glaive, geo.torus(0.05, 0.014, Math.PI * 2, 10), silver, [0, -0.32, 0], [Math.PI / 2, 0, 0]);
  part(glaive, geo.cone(0.056, 0.28, 4), silver, [0, -0.46, -0.01], [Math.PI - 0.1, 0, 0], [0.48, 1, 1.1]);
  part(glaive, geo.cone(0.028, 0.2, 4), lightning, [0, -0.43, -0.06], [Math.PI - 0.22, 0, 0]);
  // Crackling rift-lightning conduit arcing between the twin blades.
  part(
    glaive,
    geo.tube(
      [
        [0, -0.3, 0.03],
        [0.04, -0.05, 0.05],
        [-0.04, 0.22, 0.05],
        [0, 0.62, 0.03],
      ],
      0.012,
      10,
      5,
    ),
    lightning,
  );

  anchor(glaive, ANCHOR_HAND, [0, 0.36, 0.04]);
  anchor(root, ANCHOR_HEAD, [0, 1.48, 0]);
  return { root, height: 1.48, radius: 0.38 };
}
