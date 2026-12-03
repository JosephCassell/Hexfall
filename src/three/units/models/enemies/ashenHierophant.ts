/** Ashen Hierophant (Act I boss): high pyre-priest clad in charred bronze vestments with a blazing censer-staff. */

import * as THREE from 'three';
import { anchor, ANCHOR_HAND, ANCHOR_HEAD, geo, glow, group, idle, mat, metal, mirrored, node, PAL, part, type ModelSpec } from '../kit';
import { skull } from './common';

export function ashenHierophant(color: string): ModelSpec {
  const root = new THREE.Group();
  const robe = mat('#1c1917', { roughness: 0.88, flat: true });
  const crimson = mat('#7c2d12', { roughness: 0.75, flat: true });
  const bronze = metal('#b45309');
  const ash = mat('#a8a29e', { roughness: 0.8, flat: true });
  const fire = glow(color, 3.2);

  // Layered ceremonial robes sweeping down to the flagstones.
  part(
    root,
    geo.lathe(
      [
        [0.4, 0.02],
        [0.35, 0.34],
        [0.24, 0.76],
        [0.27, 1.18],
        [0.18, 1.38],
      ],
      12,
    ),
    robe,
  );
  part(root, geo.box(0.22, 0.92, 0.05), crimson, [0, 0.56, 0.24], [-0.08, 0, 0]);
  part(root, geo.cape(0.56, 1.18, 0.16, 1.4, 0.05), crimson, [0, 1.32, -0.14]);
  part(root, geo.torus(0.25, 0.03, Math.PI * 2, 14), bronze, [0, 0.82, 0], [Math.PI / 2, 0, 0]);

  // Braided bronze mantle & twin shoulder braziers.
  mirrored((s) => {
    part(root, geo.dome(0.18, 10, 6), bronze, [s * 0.34, 1.3, 0], [0, 0, s * -0.35]);
    part(root, geo.cyl(0.09, 0.06, 0.1, 8), bronze, [s * 0.36, 1.44, -0.02]);
    part(root, geo.octa(0.065), fire, [s * 0.36, 1.53, -0.02]);
  });

  // Skull visage beneath a towering sun-miter crown.
  skull(root, [0, 1.48, 0.06], 0.13, PAL.oldBone, color);
  part(root, geo.cone(0.14, 0.36, 6), crimson, [0, 1.72, 0.02], [-0.08, 0, 0]);
  part(root, geo.torus(0.15, 0.022, Math.PI * 2, 12), bronze, [0, 1.56, 0.03], [Math.PI / 2 - 0.08, 0, 0]);

  // Floating solar-pyre halo behind the miter.
  const halo = idle(node(root, 'halo', [0, 1.62, -0.14]), { spin: 0.9 });
  part(halo, geo.torus(0.28, 0.016, Math.PI * 2, 18), bronze);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    part(halo, geo.octa(0.045), fire, [Math.cos(a) * 0.28, Math.sin(a) * 0.28, 0]);
  }

  // Left arm raised with a scorched scripture tablet (+x).
  const left = group(root, [0.34, 1.24, 0.06], [-0.55, 0, 0.22]);
  part(left, geo.cyl(0.06, 0.08, 0.38, 7), robe, [0, -0.18, 0]);
  part(left, geo.box(0.16, 0.22, 0.04), ash, [0.02, -0.4, 0.1], [0.4, 0, 0]);

  // Right arm ('weapon' at -x) wielding a tall bronze pyre-staff & swinging censer.
  const weapon = node(root, 'weapon', [-0.36, 1.26, 0.08], [-0.35, 0, -0.12]);
  part(weapon, geo.cyl(0.06, 0.075, 0.36, 7), robe, [0, -0.16, 0]);
  part(weapon, geo.cyl(0.026, 0.03, 1.48, 8), bronze, [0, -0.22, 0.12]);
  part(weapon, geo.torus(0.12, 0.02, Math.PI * 2, 12), bronze, [0, 0.56, 0.12]);
  part(weapon, geo.octa(0.09), fire, [0, 0.56, 0.12]);
  // Hanging censer bowl below the staff head.
  part(weapon, geo.cyl(0.08, 0.04, 0.12, 8), bronze, [0, 0.3, 0.24]);
  part(weapon, geo.octa(0.055), fire, [0, 0.36, 0.24]);

  anchor(weapon, ANCHOR_HAND, [0, 0.36, 0.18]);
  anchor(root, ANCHOR_HEAD, [0, 1.92, 0]);
  return { root, height: 1.92, radius: 0.56 };
}
