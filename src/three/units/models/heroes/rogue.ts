/** Rogue: crouched, hooded and masked assassin, articulated limbs, curved boots, twin curved daggers in-hand. */

import * as THREE from 'three';
import { anchor, ANCHOR_HAND, ANCHOR_HEAD, geo, glow, group, mat, metal, mirrored, node, PAL, part, type ModelSpec } from '../kit';

/** `flip` mirrors the blade's curve so a left-hand dagger sweeps the opposite way to the right-hand one. */
function curvedDagger(p: THREE.Object3D, accent: string, bladeMat: THREE.Material, hiltMat: THREE.Material, flip = false): void {
  // Curved assassin blade with wicked tip and notched spine.
  const sx = flip ? -1 : 1;
  part(
    p,
    geo.slab(
      (
        [
          [-0.016, 0],
          [0.02, 0],
          [0.025, 0.09],
          [0.013, 0.21],
          [-0.018, 0.3],
          [-0.012, 0.17],
          [-0.008, 0.08],
        ] as const
      ).map(([x, y]) => [x * sx, y] as const),
      0.009,
      0.003,
    ),
    bladeMat,
    [0, 0.045, 0],
  );
  // Guard, wrapped hilt (centered at y = 0 inside the hand), and pommel.
  part(p, geo.slab([[-0.048, 0.01], [0.048, 0.01], [0.035, -0.01], [-0.035, -0.01]], 0.022, 0.003), mat(accent, { metalness: 0.55, roughness: 0.35 }), [0, 0.042, 0]);
  part(p, geo.cyl(0.015, 0.016, 0.09, 8), hiltMat, [0, -0.005, 0]);
  part(p, geo.octa(0.02), mat(accent, { metalness: 0.6, roughness: 0.3 }), [0, -0.06, 0]);
}

function addHand(
  elbow: THREE.Object3D,
  side: 1 | -1,
  wristMat: THREE.Material,
  gloveMat: THREE.Material,
  skinMat: THREE.Material,
): THREE.Group {
  const hand = group(elbow, [0, -0.18, 0]);
  // Wrist joint.
  part(hand, geo.cyl(0.034, 0.032, 0.032, 8), wristMat, [0, 0.005, 0]);
  // Palm.
  part(hand, geo.box(0.042, 0.048, 0.034), gloveMat, [0, -0.028, 0.004]);
  // Curled fingers gripping the hilt.
  for (let i = 0; i < 3; i++) {
    part(hand, geo.capsule(0.009, 0.024), skinMat, [-side * 0.016, -0.016 - i * 0.013, 0.024], [0, 0, side * 1.1]);
  }
  // Thumb wrapping over the top/side of the grip.
  part(hand, geo.capsule(0.01, 0.022), skinMat, [-side * 0.022, -0.008, 0.015], [0.6, 0, side * 0.7]);
  return hand;
}

export function rogue(color: string, accent: string): ModelSpec {
  const root = new THREE.Group();
  const leather = mat('#2b211a', { roughness: 0.72 });
  const darkLeather = mat(PAL.darkLeather, { roughness: 0.78 });
  const cloth = mat('#161922', { roughness: 0.9, doubleSide: true });
  const cloakMat = mat('#3b0a18', { roughness: 0.88, doubleSide: true });
  const team = mat(color, { roughness: 0.72 });
  const steel = metal('#d7dde6');
  const darkSteel = metal(PAL.darkSteel);
  const gold = metal(PAL.gold);
  const skin = mat(PAL.skinShade, { roughness: 0.7 });
  const eyeGlow = glow(accent, 2.6);

  // Agile crouched legs: knees bent FORWARD (+z), curved leather boots.
  mirrored((s) => {
    const x = s * 0.115;
    // Curved shoe: rounded heel/instep capsule + tapered rounded toe cap.
    part(root, geo.capsule(0.045, 0.075), darkLeather, [x, 0.045, 0.005], [Math.PI / 2, 0, 0]);
    part(root, geo.sphere(0.044, 10, 8), darkLeather, [x, 0.033, 0.08], [0.15, 0, 0], [0.95, 0.72, 1.3]);
    // Shin tilted forward (+x rot tilts +y toward +z) from ankle up to knee.
    part(root, geo.cyl(0.056, 0.048, 0.21, 10), leather, [x, 0.165, 0.012], [0.34, 0, 0]);
    part(root, geo.torus(0.056, 0.013, Math.PI * 2, 12), darkLeather, [x, 0.235, 0.036], [Math.PI / 2 + 0.34, 0, 0]);
    // Forward-facing knee joint + knee guard.
    part(root, geo.sphere(0.058, 10, 8), cloth, [x, 0.27, 0.048]);
    part(root, geo.dome(0.052, 10, 8), darkSteel, [x, 0.27, 0.062], [Math.PI / 2, 0, 0], [1, 0.65, 1]);
    // Thigh tilted back (-x rot) from knee up to hip.
    // >>> EDIT (rogue leg clipping fix): thigh top radius 0.072 -> 0.064 so the hips stay inside the coat skirt.
    part(root, geo.cyl(0.064, 0.058, 0.21, 10), cloth, [x, 0.36, 0.012], [-0.42, 0, 0]);
  });

  // Forward-leaning torso.
  const body = group(root, [0, 0.43, -0.02], [0.16, 0, 0]);

  // Tailored leather jerkin with a flared coat-tail hem, long and wide enough to cover the tops of the thighs.
  part(
    body,
    geo.lathe(
      [
        [0.218, -0.165],
        [0.2, -0.09],
        [0.168, 0.0],
        [0.145, 0.08],
        [0.175, 0.24],
        [0.185, 0.35],
        [0.125, 0.42],
        [0, 0.43],
      ],
      16,
    ),
    leather,
    [0, 0, 0],
    [0, 0, 0],
    [1, 1, 0.82],
  );

  // >>> EDIT (rogue leg clipping fix): separate coat skirt over the hips. The jerkin above is squashed front-to-back (z 0.82) and
  // pinched at the waist, so the thighs poked out at the front and sides. This skirt is rounder (z 0.92), wider at the
  // waist, hangs a bit lower, and closes inward at the top so it blends into the jerkin without a visible rim.
  part(
    body,
    geo.lathe(
      [
        [0.235, -0.17],
        [0.215, -0.09],
        [0.205, 0.0],
        [0.2, 0.07],
        [0.17, 0.11],
        [0.15, 0.13],
      ],
      16,
    ),
    leather,
    [0, 0, 0],
    [0, 0, 0],
    [1, 1, 0.92],
  );

  // Chest armor vest / layered lapels.
  part(body, geo.slab([[-0.11, 0.18], [0.11, 0.18], [0.14, 0.36], [0.06, 0.4], [0, 0.26], [-0.06, 0.4], [-0.14, 0.36]], 0.03, 0.008), darkLeather, [0, 0, 0.125], [-0.08, 0, 0]);

  // Crimson waist sash + leather belt + gold buckle.
  // >>> EDIT (rogue leg clipping fix): sash, belt and buckle widened/moved out to sit on the new skirt instead of inside it.
  part(body, geo.torus(0.2, 0.024, Math.PI * 2, 18), team, [0, 0.07, 0], [Math.PI / 2, 0, 0], [1, 0.92, 1]);
  part(body, geo.torus(0.208, 0.018, Math.PI * 2, 18), darkLeather, [0, 0.02, 0], [Math.PI / 2, 0, 0], [1, 0.92, 1]);
  part(body, geo.box(0.065, 0.048, 0.025), gold, [0, 0.02, 0.193]);

  // Side pouches & glowing poison vial on belt.
  // >>> EDIT (rogue leg clipping fix): pouches and vial pushed outward so the wider skirt doesn't swallow them.
  part(body, geo.box(0.065, 0.075, 0.05), darkLeather, [0.2, 0.01, 0.07], [0, 0.45, 0]);
  part(body, geo.box(0.065, 0.075, 0.05), darkLeather, [-0.2, 0.01, 0.07], [0, -0.45, 0]);
  part(body, geo.cyl(0.018, 0.018, 0.065, 8), eyeGlow, [0.205, 0.06, 0.1]);

  // Curved chest bandolier strap with 2 tucked throwing knives.
  part(
    body,
    geo.tube(
      [
        [-0.12, 0.38, 0.11],
        [-0.03, 0.25, 0.155],
        [0.08, 0.12, 0.145],
        [0.15, 0.04, 0.06],
      ],
      0.016,
      16,
      6,
    ),
    darkLeather,
  );
  for (let i = 0; i < 2; i++) {
    const t = i * 0.07;
    part(body, geo.slab([[-0.01, 0], [0.01, 0], [0, 0.09]], 0.006, 0.002), steel, [-0.04 + t, 0.26 - t * 0.9, 0.16], [0.1, 0, -0.65]);
  }

  // Sleek layered shoulder pauldrons with team trim.
  mirrored((s) => {
    part(body, geo.dome(0.1, 12, 8), darkLeather, [s * 0.21, 0.37, 0], [0, 0, s * -0.55], [1.05, 0.72, 1.05]);
    part(body, geo.torus(0.095, 0.012, Math.PI * 2, 14), team, [s * 0.215, 0.355, 0], [Math.PI / 2, s * 0.55, 0]);
  });

  // Draped scarf collar + sleek trailing scarf tail.
  part(body, geo.lathe([[0.132, 0.39], [0.142, 0.44], [0.118, 0.485], [0.095, 0.505]], 16), team);
  part(
    body,
    geo.tube(
      [
        [0.055, 0.43, -0.11],
        [0.09, 0.33, -0.19],
        [0.065, 0.21, -0.25],
        [0.095, 0.11, -0.29],
      ],
      0.02,
      16,
      6,
    ),
    team,
  );

  // Flowing cloak from the shoulders, tilted back (+x rot swings -y toward -z) so it hangs cleanly outside the torso.
  part(body, geo.cape(0.42, 0.6, 0.14, 1.3, 0.06), cloakMat, [0, 0.41, -0.145], [0.18, 0, 0]);

  // Head: smooth sculpted cowl, fitted lower mask, shadowed face, sharp glowing eyes.
  const head = group(body, [0, 0.54, 0.01], [-0.14, 0, 0]);
  // Inner shadowed face so mask & hood contrast cleanly.
  part(head, geo.sphere(0.105, 14, 10), mat('#7a5c48', { roughness: 0.75 }), [0, 0, 0]);
  // Fitted lower-face mask (wraps around jaw & nose bridge).
  part(head, geo.lathe([[0.11, -0.07], [0.115, -0.02], [0.112, 0.022], [0.08, 0.04]], 16), cloth, [0, -0.018, 0.01], [0.12, 0, 0], [0.96, 1, 1.08]);
  // Sharp slanted glowing eyes under the cowl shadow.
  mirrored((s) => {
    part(head, geo.box(0.036, 0.015, 0.02), eyeGlow, [s * 0.038, 0.028, 0.11], [0, 0, s * -0.22]);
  });
  // Smooth deep hooded cowl + draped back tail (no protruding side flaps or flat visor).
  part(head, geo.dome(0.135, 16, 10), cloth, [0, -0.005, -0.01], [-0.22, 0, 0], [1.0, 1.15, 1.1]);
  part(head, geo.cone(0.075, 0.2, 8), cloth, [0, 0.015, -0.15], [-1.85, 0, 0]);

  // Articulated arms: shoulder -> upper arm -> elbow joint -> bent forearm + bracer -> wrist/hand/fingers -> dagger.
  // Right arm (-x): upper arm slightly back/out, elbow bent forward for slash.
  const rShoulder = group(body, [-0.21, 0.33, 0.02], [0.15, 0, -0.24]);
  part(rShoulder, geo.cyl(0.05, 0.044, 0.18, 8), cloth, [0, -0.09, 0]);
  const rElbow = group(rShoulder, [0, -0.18, 0], [-1.15, 0.15, 0.1]);
  part(rElbow, geo.sphere(0.045, 8, 6), cloth, [0, 0, 0]);
  part(rElbow, geo.dome(0.044, 8, 6), darkSteel, [0, 0, -0.015], [-Math.PI / 2, 0, 0], [1, 0.65, 1]);
  part(rElbow, geo.cyl(0.046, 0.038, 0.17, 8), darkLeather, [0, -0.085, 0]);
  part(rElbow, geo.torus(0.04, 0.008, Math.PI * 2, 10), darkSteel, [0, -0.15, 0], [Math.PI / 2, 0, 0]);
  const rHand = addHand(rElbow, -1, darkLeather, darkLeather, skin);
  const main = node(rHand, 'weapon', [0, -0.032, 0.015], [1.35, 0, 0.1]);
  curvedDagger(main, accent, steel, darkLeather);
  anchor(main, ANCHOR_HAND, [0, 0.22, 0]);

  // Left arm (+x): upper arm angled out, elbow bent forward with forward-grip dagger.
  const lShoulder = group(body, [0.21, 0.33, 0.02], [0.15, 0, 0.24]);
  part(lShoulder, geo.cyl(0.05, 0.044, 0.18, 8), cloth, [0, -0.09, 0]);
  const lElbow = group(lShoulder, [0, -0.18, 0], [-1.15, -0.15, -0.1]);
  part(lElbow, geo.sphere(0.045, 8, 6), cloth, [0, 0, 0]);
  part(lElbow, geo.dome(0.044, 8, 6), darkSteel, [0, 0, -0.015], [-Math.PI / 2, 0, 0], [1, 0.65, 1]);
  part(lElbow, geo.cyl(0.046, 0.038, 0.17, 8), darkLeather, [0, -0.085, 0]);
  part(lElbow, geo.torus(0.04, 0.008, Math.PI * 2, 10), darkSteel, [0, -0.15, 0], [Math.PI / 2, 0, 0]);
  const lHand = addHand(lElbow, 1, darkLeather, darkLeather, skin);
  const off = group(lHand, [0, -0.032, 0.015], [1.35, 0, -0.1]);
  curvedDagger(off, accent, steel, darkLeather, true);

  anchor(root, ANCHOR_HEAD, [0, 1.09, 0]);
  return { root, height: 1.09, radius: 0.34 };
}
