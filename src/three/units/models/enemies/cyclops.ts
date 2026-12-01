/** Cyclops: a towering one-eyed giant with thick hide, fur pelt, tusks, and a boulder-headed war-club. */
import * as THREE from 'three';
import { anchor, ANCHOR_HAND, ANCHOR_HEAD, geo, glow, group, mat, metal, mirrored, node, PAL, part, type ModelSpec } from '../kit';
export function cyclops(color: string): ModelSpec {
  const root = new THREE.Group();
  const skin = mat(color, { roughness: 0.72, flat: true });
  const skinDark = mat('#8c5338', { roughness: 0.78, flat: true });
  const leather = mat(PAL.darkLeather, { roughness: 0.85, flat: true });
  const fur = mat('#5c4033', { roughness: 0.92, flat: true });
  const iron = metal('#4b5563');
  const stone = mat('#78716c', { roughness: 0.88, flat: true });
  const bone = mat(PAL.bone, { roughness: 0.65, flat: true });
  const iris = glow('#f59e0b', 2.8);
  const pupil = mat('#09090b', { roughness: 0.2 });
  // Heavy, wide-planted legs with bare 3-toed giant feet and leather knee wraps.
  mirrored((s) => {
    part(root, geo.box(0.18, 0.06, 0.22), skin, [s * 0.21, 0.03, 0.02]);
    for (let t = -1; t <= 1; t++) {
      part(root, geo.box(0.05, 0.045, 0.09), skin, [s * 0.21 + t * 0.055, 0.0225, 0.145]);
      part(root, geo.cone(0.02, 0.045, 4), skinDark, [s * 0.21 + t * 0.055, 0.0225, 0.2], [Math.PI / 2, 0, 0]);
    }
    const thigh = group(root, [s * 0.21, 0.52, 0], [-0.22, 0, s * 0.04]);
    part(thigh, geo.cyl(0.125, 0.098, 0.24, 8), skin, [0, -0.12, 0]);
    part(thigh, geo.sphere(0.105, 8, 6), skinDark, [0, -0.24, 0]);
    part(thigh, geo.cyl(0.105, 0.1, 0.07, 8), leather, [0, -0.24, 0]);
    part(thigh, geo.sphere(0.04, 6, 4), iron, [0, -0.24, 0.085]);
    const shin = group(thigh, [0, -0.24, 0], [0.42, 0, 0]);
    part(shin, geo.cyl(0.095, 0.105, 0.23, 8), skin, [0, -0.115, 0]);
    part(shin, geo.sphere(0.078, 6, 5), skinDark, [0, -0.23, 0]);
  });
  // Leather & fur kilt with iron-buckled belt.
  part(root, geo.lathe([[0.001, 0.45], [0.28, 0.45], [0.32, 0.55], [0.29, 0.67], [0.001, 0.67]], 10), leather);
  part(root, geo.torus(0.305, 0.042, Math.PI * 2, 14, 6), fur, [0, 0.61, 0], [Math.PI / 2, 0, 0]);
  part(root, geo.cyl(0.315, 0.31, 0.07, 10), iron, [0, 0.61, 0]);
  part(root, geo.box(0.14, 0.11, 0.06), iron, [0, 0.61, 0.3]);
  part(root, geo.box(0.08, 0.06, 0.07), skinDark, [0, 0.61, 0.305]);
  // Hanging fur lappets around the kilt hem.
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.3;
    part(root, geo.cone(0.07, 0.14, 4), fur, [Math.sin(a) * 0.29, 0.43, Math.cos(a) * 0.29], [Math.PI, a, 0]);
  }
  // Trophy horn hanging from the left hip.
  part(root, geo.tube([[0.31, 0.56, 0.06], [0.36, 0.47, 0.1], [0.33, 0.39, 0.14]], 0.025, 8, 5), bone);
  // Massive muscular barrel torso, pectorals, abs, hunched back, and diagonal leather baldric.
  part(
    root,
    geo.lathe(
      [
        [0.001, 0.64],
        [0.28, 0.66],
        [0.35, 0.84],
        [0.42, 1.03],
        [0.36, 1.16],
        [0.001, 1.16],
      ],
      10,
    ),
    skin,
    [0, 0, 0],
    [0, 0, 0],
    [1.12, 1, 0.88],
  );
  mirrored((s) => {
    part(root, geo.sphere(0.17, 9, 7), skin, [s * 0.16, 0.99, 0.21], [0, 0, 0], [1.05, 0.85, 0.72]);
    part(root, geo.box(0.11, 0.08, 0.07), skinDark, [s * 0.08, 0.83, 0.26]);
    part(root, geo.box(0.1, 0.07, 0.06), skinDark, [s * 0.075, 0.73, 0.25]);
  });
  part(root, geo.sphere(0.24, 9, 7), skin, [0, 1.09, -0.14], [0, 0, 0], [1.35, 0.75, 0.85]);
  // Diagonal leather baldric strap across chest & back.
  part(root, geo.tube([[0.34, 1.15, 0.16], [0.1, 0.95, 0.32], [-0.26, 0.68, 0.26]], 0.032, 12, 6), leather);
  part(root, geo.tube([[0.34, 1.15, 0.16], [0.22, 1.12, -0.22], [-0.26, 0.68, -0.24]], 0.032, 12, 6), leather);
  part(root, geo.torus(0.055, 0.016, Math.PI * 2, 12, 5), iron, [0.08, 0.94, 0.32], [0.2, 0.2, 0]);
  // Left shoulder fur pelt & iron clasp; right massive deltoid.
  part(root, geo.dome(0.24, 9, 6), fur, [0.42, 1.1, -0.01], [0, 0, -0.42]);
  for (let i = 0; i < 3; i++) {
    part(root, geo.cone(0.055, 0.16, 4), fur, [0.44 + i * 0.04, 1.03 - i * 0.04, -0.06 + i * 0.06], [Math.PI, 0, -0.45]);
  }
  part(root, geo.sphere(0.045, 6, 5), iron, [0.34, 1.14, 0.16]);
  part(root, geo.sphere(0.2, 9, 7), skin, [-0.44, 1.06, 0]);
// Thick neck & craggy Cyclops head with heavy brow, tusks, and giant glowing single eye.
part(root, geo.cyl(0.14, 0.18, 0.16, 8), skin, [0, 1.18, 0.05], [0.18, 0, 0]);
part(root, geo.sphere(0.195, 12, 9), skin, [0, 1.38, 0.14], [0, 0, 0], [0.98, 1.08, 1.04]);
part(root, geo.box(0.24, 0.13, 0.21), skin, [0, 1.24, 0.21], [0.1, 0, 0]);
part(root, geo.box(0.14, 0.07, 0.08), skinDark, [0, 1.19, 0.3]);
// Upward-curving lower tusks.
mirrored((s) => {
  part(root, geo.cone(0.026, 0.1, 5), bone, [s * 0.078, 1.28, 0.315], [0.22, 0, s * -0.18]);
});
// Heavy furrowed brow ridge.
part(root, geo.box(0.28, 0.065, 0.12), skinDark, [0, 1.44, 0.28], [0.14, 0, 0]);
// Giant central eye: dark socket, lid rim, bone-white sclera, glowing amber iris, dark pupil.
part(root, geo.sphere(0.085, 10, 8), skinDark, [0, 1.37, 0.28]);
part(root, geo.torus(0.078, 0.018, Math.PI * 2, 14, 6), skinDark, [0, 1.37, 0.31]);
part(root, geo.sphere(0.072, 12, 10), bone, [0, 1.37, 0.315]);
part(root, geo.sphere(0.044, 10, 8), iris, [0, 1.37, 0.352]);
part(root, geo.sphere(0.022, 8, 6), pupil, [0, 1.37, 0.382]);
// Pointed giant ears + iron ear-ring.
mirrored((s) => {
  part(root, geo.cone(0.045, 0.13, 4), skinDark, [s * 0.21, 1.37, 0.1], [0, 0, s * -1.15]);
});
part(root, geo.torus(0.028, 0.008, Math.PI * 2, 10, 4), iron, [0.23, 1.33, 0.1], [0, Math.PI / 2, 0]);
// Wild fur/hair crest along the crown.
for (let i = 0; i < 4; i++) {
  part(root, geo.cone(0.048, 0.13, 5), fur, [0, 1.56 - i * 0.02, 0.18 - i * 0.055], [-0.3 - i * 0.2, 0, 0]);
}
// Left arm: muscular upper arm, leather-wrapped forearm, and curled giant fist.
const left = group(root, [0.52, 1.02, 0.04], [-0.18, 0, 0.2]);
part(left, geo.cyl(0.115, 0.085, 0.27, 8), skin, [0, -0.135, 0]);
part(left, geo.sphere(0.098, 7, 5), skinDark, [0, -0.27, 0]);
const leftFore = group(left, [0, -0.27, 0], [-0.58, 0, -0.06]);
part(leftFore, geo.cyl(0.082, 0.098, 0.25, 8), skin, [0, -0.125, 0]);
part(leftFore, geo.cyl(0.112, 0.105, 0.12, 8), leather, [0, -0.16, 0]);
part(leftFore, geo.cyl(0.116, 0.116, 0.025, 8), iron, [0, -0.12, 0]);
part(leftFore, geo.box(0.095, 0.11, 0.13), skin, [0, -0.27, 0.01]);
for (let f = 0; f < 4; f++) {
  const fz = 0.055 - f * 0.034;
  part(leftFore, geo.box(0.032, 0.045, 0.032), skinDark, [-0.015, -0.33, fz], [0, 0, -0.4]);
}
part(leftFore, geo.box(0.038, 0.055, 0.038), skinDark, [-0.048, -0.29, 0.078], [0.3, 0, 0.4]);
// Right arm (weapon node): swings a massive boulder-headed war-club.
const arm = node(root, 'weapon', [-0.52, 1.02, 0.04], [-0.25, 0, -0.18]);
part(arm, geo.cyl(0.115, 0.085, 0.27, 8), skin, [0, -0.135, 0]);
part(arm, geo.sphere(0.098, 7, 5), skinDark, [0, -0.27, 0]);
const rightFore = group(arm, [0, -0.27, 0], [-0.48, 0, 0.04]);
part(rightFore, geo.cyl(0.082, 0.098, 0.25, 8), skin, [0, -0.125, 0]);
part(rightFore, geo.cyl(0.112, 0.105, 0.12, 8), leather, [0, -0.16, 0]);
part(rightFore, geo.cyl(0.116, 0.116, 0.025, 8), iron, [0, -0.12, 0]);
part(rightFore, geo.box(0.095, 0.11, 0.13), skin, [0, -0.26, 0.02]);
// Massive boulder-headed maul held upward & forward.
const grip = group(rightFore, [0, -0.27, 0.04], [1.05, 0, -0.08]);
part(grip, geo.cyl(0.045, 0.052, 0.62, 8), leather, [0, 0.24, 0]);
part(grip, geo.sphere(0.062, 7, 5), iron, [0, -0.09, 0]);
part(grip, geo.cyl(0.058, 0.058, 0.05, 8), iron, [0, 0.36, 0]);
// Faceted boulder head bound in iron straps.
part(grip, geo.octa(0.19), stone, [0, 0.56, 0], [0.2, 0.4, 0.15], [1.05, 1.18, 0.95]);
part(grip, geo.box(0.24, 0.22, 0.22), stone, [0, 0.56, 0], [0.35, 0.6, 0.2]);
part(grip, geo.torus(0.175, 0.02, Math.PI * 2, 12, 5), iron, [0, 0.56, 0], [Math.PI / 2, 0.2, 0]);
part(grip, geo.torus(0.165, 0.018, Math.PI * 2, 12, 5), iron, [0, 0.56, 0], [0, 0.3, 0]);
// Curled fingers around the haft.
for (let f = 0; f < 4; f++) {
  const fy = -0.03 + f * 0.034;
  part(grip, geo.tube([[-0.05, fy, 0.02], [0, fy, 0.064], [0.05, fy, 0.02]], 0.017, 8, 5), skinDark);
}
part(grip, geo.tube([[0.048, 0.09, 0.01], [0.02, 0.095, 0.062], [-0.032, 0.08, 0.055]], 0.019, 8, 5), skinDark);
anchor(rightFore, ANCHOR_HAND, [0, -0.28, 0.06]);
anchor(root, ANCHOR_HEAD, [0, 1.62, 0]);
return { root, height: 1.62, radius: 0.56 };
}