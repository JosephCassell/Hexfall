/**
 * Mage: layered arcane robes with gold filigree, visible expressive face with hair and pointed hat,
 * articulated shoulders/elbows/wrists/hands/fingers gripping a crystal-topped staff and channeling magic.
 */

import * as THREE from 'three';
import { anchor, ANCHOR_HAND, ANCHOR_HEAD, geo, glow, group, idle, mat, metal, mirrored, node, PAL, part, type ModelSpec } from '../kit';

function addGrippingHand(
  elbow: THREE.Object3D,
  skinMat: THREE.Material,
): THREE.Group {
  const hand = group(elbow, [0, -0.16, 0]);
  // Wrist joint.
  part(hand, geo.cyl(0.026, 0.024, 0.032, 8), skinMat, [0, 0.006, 0]);
  // Palm on the outer (-x) side of the staff grip (staff center at x = 0.02, y = -0.03, r = 0.023).
  part(hand, geo.box(0.022, 0.044, 0.048), skinMat, [-0.012, -0.028, 0.012]);
  // Four fingers spaced along the staff axis (z), wrapping cleanly outside the r = 0.023 grip.
  for (let i = 0; i < 4; i++) {
    const z = -0.007 + i * 0.013;
    // Proximal segment along the bottom (-y) of the grip.
    part(hand, geo.capsule(0.0068, 0.024), skinMat, [0.012, -0.058, z], [0, 0, 1.32]);
    // Distal segment curling up the inner (+x) side of the grip.
  }
  // Thumb wrapping over the top (+y) of the grip from the outer (-x) side.
  part(hand, geo.capsule(0.0075, 0.024), skinMat, [0.012, -0.001, 0.033], [0.25, 0, -1.25]);
  return hand;
}

function addCastingHand(
  elbow: THREE.Object3D,
  skinMat: THREE.Material,
): THREE.Group {
  const hand = group(elbow, [0, -0.16, 0], [0.25, 0, 0.15]);
  // Wrist joint.
  part(hand, geo.cyl(0.026, 0.024, 0.032, 8), skinMat, [0, 0.006, 0]);
  // Open palm.
  part(hand, geo.box(0.042, 0.046, 0.022), skinMat, [0, -0.024, 0.004]);
  // Four gracefully splayed fingers.
  for (let i = 0; i < 4; i++) {
    const x = -0.016 + i * 0.011;
    const spread = (i - 1.5) * 0.12;
    part(hand, geo.capsule(0.0065, 0.028), skinMat, [x, -0.056, 0.012], [-0.45, 0, spread]);
  }
  // Thumb on the outer (+x) side of the palm-up left hand.
  part(hand, geo.capsule(0.0075, 0.022), skinMat, [0.026, -0.026, 0.014], [-0.3, 0, 0.65]);
  return hand;
}

export function mage(color: string, accent: string): ModelSpec {
  const root = new THREE.Group();
  const robe = mat('#2b124c', { roughness: 0.84, doubleSide: true });
  const innerRobe = mat('#431c73', { roughness: 0.8 });
  const team = mat(color, { roughness: 0.72 });
  const gold = metal(PAL.gold);
  const leather = mat('#3b2318', { roughness: 0.76 });
  const skin = mat(PAL.skin, { roughness: 0.65 });
  const hair = mat('#3d201c', { roughness: 0.76 });
  const wood = mat('#5c3a21', { roughness: 0.78 });
  const parchment = mat('#fef3c7', { roughness: 0.85 });
  const crystalGlow = glow(color, 2.8);
  const accentGlow = glow(accent, 2.0);

  // Pointed arcane boots peeking under the front hem of the robe.
  mirrored((s) => {
    const x = s * 0.095;
    part(root, geo.capsule(0.036, 0.065), leather, [x, 0.036, 0.09], [Math.PI / 2, 0, 0]);
    part(root, geo.cone(0.035, 0.075, 8), leather, [x, 0.028, 0.155], [Math.PI / 2 - 0.12, 0, 0]);
    part(root, geo.torus(0.036, 0.007, Math.PI * 2, 10), gold, [x, 0.065, 0.08], [Math.PI / 2, 0, 0]);
  });

  // Layered flowing robe skirt (y = 0.02 to 0.46).
  part(
    root,
    geo.lathe(
      [
        [0.32, 0.02],
        [0.3, 0.08],
        [0.25, 0.24],
        [0.195, 0.4],
        [0.165, 0.47],
      ],
      20,
    ),
    robe,
    [0, 0, 0],
    [0, 0, 0],
    [1, 1, 0.88],
  );
  // Gold embroidered hem trim.
  part(root, geo.torus(0.315, 0.018, Math.PI * 2, 24), gold, [0, 0.03, 0], [Math.PI / 2, 0, 0], [1, 0.88, 1]);

  // Upper body group (subtle poised stance).
  const body = group(root, [0, 0.45, 0], [0.04, 0, 0]);

  // Fitted arcane bodice.
  part(
    body,
    geo.lathe(
      [
        [0.17, -0.02],
        [0.145, 0.07],
        [0.172, 0.22],
        [0.15, 0.34],
        [0.075, 0.4],
      ],
      18,
    ),
    innerRobe,
    [0, 0, 0],
    [0, 0, 0],
    [1, 1, 0.84],
  );

  // Front stole / tabard hanging down the skirt with glowing rune sigils.
  part(
    body,
    geo.slab(
      [
        [-0.055, 0.04],
        [0.055, 0.04],
        [0.095, -0.39],
        [0, -0.43],
        [-0.095, -0.39],
      ],
      0.016,
      0.004,
    ),
    team,
    [0, 0.01, 0.175],
    [-0.22, 0, 0],
  );
  for (let i = 0; i < 3; i++) {
    part(body, geo.torus(0.022, 0.005, Math.PI * 2, 10), accentGlow, [0, -0.06 - i * 0.088, 0.2 + i * 0.02], [-0.22, 0, 0]);
  }

  // Draped waist sash, leather belt, gold buckle, side sash tail, grimoire (+x) and mana vial (-x).
  part(body, geo.torus(0.165, 0.024, Math.PI * 2, 18), team, [0, 0.05, 0], [Math.PI / 2, 0, 0], [1, 0.88, 1]);
  part(body, geo.torus(0.172, 0.014, Math.PI * 2, 18), leather, [0, 0.02, 0], [Math.PI / 2, 0, 0], [1, 0.88, 1]);
  part(body, geo.box(0.056, 0.042, 0.022), gold, [0, 0.02, 0.158]);
  part(body, geo.slab([[-0.032, 0], [0.032, 0], [0.048, -0.22], [0, -0.26], [-0.048, -0.22]], 0.014, 0.003), team, [0.14, 0.03, 0.08], [-0.15, 0.65, 0.15]);

  // Chained spellbook / grimoire on left hip (+x).
  const book = group(body, [0.185, -0.04, 0.03], [0.1, 0.2, -0.22]);
  part(book, geo.box(0.045, 0.14, 0.11), leather);
  part(book, geo.box(0.032, 0.125, 0.095), parchment, [0.005, 0, 0]);
  part(book, geo.box(0.048, 0.02, 0.03), gold, [0, 0, 0.05]);

  // Mana pouch + glowing vial on right hip (-x).
  part(body, geo.box(0.055, 0.065, 0.045), leather, [-0.18, 0.0, 0.04], [0, -0.4, 0]);
  part(body, geo.cyl(0.016, 0.016, 0.058, 8), accentGlow, [-0.185, 0.045, 0.068]);
  part(body, geo.cyl(0.012, 0.014, 0.014, 8), gold, [-0.185, 0.078, 0.068]);

  // Shoulder mantle with open front V-neck + arcane amulet.
  part(
    body,
    geo.lathe(
      [
        [0.24, 0.25],
        [0.21, 0.32],
        [0.14, 0.37],
        [0.09, 0.39],
      ],
      18,
    ),
    robe,
    [0, 0, 0],
    [0, 0, 0],
    [1, 1, 0.85],
  );
  // Gold mantle trim (front arc only so it never pokes through the back cape) & glowing chest amulet.
  part(body, geo.torus(0.24, 0.009, Math.PI, 16), gold, [0, 0.252, 0], [Math.PI / 2, 0, 0], [1, 0.85, 1]);
  part(body, geo.torus(0.026, 0.005, Math.PI * 2, 12), gold, [0, 0.305, 0.175], [0.15, 0, 0]);
  part(body, geo.octa(0.018), accentGlow, [0, 0.305, 0.182], [0, 0, 0], [0.8, 1.2, 0.6]);

  // Flowing back cape.
  part(body, geo.cape(0.42, 0.66, 0.14, 1.32, 0), robe, [0, 0.36, -0.135], [0.16, 0, 0]);

  // Slender exposed neck.
  part(body, geo.cyl(0.048, 0.054, 0.11, 10), skin, [0, 0.415, 0.005]);

  // Head: clearly visible, expressive face, framed hair locks, and wide-brimmed mage hat tilted back.
  const head = group(body, [0, 0.51, 0.015], [-0.04, 0, 0]);
  part(head, geo.sphere(0.102, 16, 12), skin, [0, 0, 0], [0, 0, 0], [0.92, 1.06, 0.98]);
  // Delicate nose.
  part(head, geo.cone(0.013, 0.036, 6), skin, [0, -0.01, 0.098], [Math.PI / 2, 0, 0]);
  // Subtle lips.
  part(head, geo.capsule(0.0055, 0.02), mat('#b86b64', { roughness: 0.55 }), [0, -0.044, 0.09], [0, 0, Math.PI / 2]);
  // Expressive eyes with arcane iris glint and arched brows.
  mirrored((s) => {
    part(head, geo.sphere(0.014, 8, 6), mat('#1e1b2e', { roughness: 0.2 }), [s * 0.035, 0.01, 0.088]);
    part(head, geo.sphere(0.0065, 6, 5), crystalGlow, [s * 0.035, 0.01, 0.098]);
    part(head, geo.box(0.034, 0.008, 0.01), hair, [s * 0.036, 0.032, 0.09], [0, 0, s * 0.16]);
  });

  // Hair: crown cap, framing side locks, and flowing back hair.
  part(head, geo.dome(0.106, 16, 10), hair, [0, 0.012, -0.008], [-0.22, 0, 0], [0.98, 1.08, 1.02]);
  mirrored((s) => {
    part(
      head,
      geo.tube(
        [
          [s * 0.085, 0.04, 0.025],
          [s * 0.098, -0.02, 0.032],
          [s * 0.082, -0.09, 0.015],
        ],
        0.018,
        10,
        6,
      ),
      hair,
    );
  });
  part(head, geo.cone(0.085, 0.22, 10), hair, [0, -0.05, -0.075], [Math.PI + 0.2, 0, 0], [1.15, 1, 0.65]);

  // Pointed Mage Hat: tilted slightly back so the brim frames her forehead without hiding her face.
  const hat = group(head, [0, 0.068, -0.015], [-0.14, 0, 0]);
  part(
    hat,
    geo.lathe(
      [
        [0.125, 0.0],
        [0.21, -0.008],
        [0.31, 0.004],
        [0.32, 0.018],
        [0.21, 0.012],
        [0.125, 0.018],
      ],
      24,
    ),
    robe,
  );
  part(hat, geo.lathe([[0.135, 0.012], [0.118, 0.14], [0.08, 0.26], [0.042, 0.34]], 18), robe);
  part(hat, geo.cone(0.044, 0.19, 10), robe, [0, 0.4, -0.055], [-0.62, 0, 0]);
  part(hat, geo.torus(0.132, 0.015, Math.PI * 2, 20), gold, [0, 0.032, 0], [Math.PI / 2, 0, 0]);
  part(hat, geo.octa(0.026), accentGlow, [0, 0.048, 0.132], [0, 0, 0], [0.8, 1.2, 0.6]);

  // Articulated Right Arm (-x): shoulder -> upper arm -> elbow -> forearm -> wrist/hand/fingers gripping the staff.
  const rShoulder = group(body, [-0.185, 0.32, 0.01], [-0.35, 0.1, -0.22]);
  part(rShoulder, geo.dome(0.065, 10, 8), team, [0, 0.01, 0], [0, 0, 0.4], [1, 0.75, 1]);
  part(rShoulder, geo.cyl(0.042, 0.036, 0.17, 10), innerRobe, [0, -0.085, 0]);
  const rElbow = group(rShoulder, [0, -0.17, 0], [-0.95, 0, 0.15]);
  part(rElbow, geo.sphere(0.038, 8, 6), innerRobe, [0, 0, 0]);
  part(rElbow, geo.cyl(0.038, 0.03, 0.16, 10), robe, [0, -0.08, 0]);
  part(rElbow, geo.torus(0.036, 0.008, Math.PI * 2, 12), team, [0, -0.135, 0], [Math.PI / 2, 0, 0]);
  part(rElbow, geo.torus(0.032, 0.005, Math.PI * 2, 12), gold, [0, -0.155, 0], [Math.PI / 2, 0, 0]);
  const rHand = addGrippingHand(rElbow, skin);

  // Arcane Staff held in the right hand (origin sits inside the palm/fingers so casts pivot naturally).
  const staff = node(rHand, 'weapon', [0.02, -0.03, 0.012], [1.3, 0, 0.12]);
  part(
    staff,
    geo.tube(
      [
        [0, -0.56, 0],
        [0.01, -0.25, 0.005],
        [-0.008, 0.15, -0.004],
        [0.008, 0.48, 0.004],
        [0, 0.68, 0],
      ],
      0.02,
      20,
      6,
    ),
    wood,
  );
  part(staff, geo.cyl(0.023, 0.023, 0.09, 8), leather, [0, 0, 0]);
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    part(
      staff,
      geo.tube(
        [
          [0, 0.66, 0],
          [Math.sin(a) * 0.065, 0.76, Math.cos(a) * 0.065],
          [Math.sin(a) * 0.038, 0.86, Math.cos(a) * 0.038],
        ],
        0.009,
        8,
        4,
      ),
      gold,
    );
  }
  const crystal = idle(node(staff, 'crystal', [0, 0.83, 0]), { spin: 1.2, bob: 0.025, bobSpeed: 2.6 });
  part(crystal, geo.octa(0.068), crystalGlow, [0, 0, 0], [0, 0, 0], [0.8, 1.3, 0.8]);
  const ring = idle(node(staff, 'ring', [0, 0.83, 0], [0.5, 0, 0.3]), { spin: -2 });
  part(ring, geo.torus(0.115, 0.006, Math.PI * 1.4, 20), accentGlow, [0, 0, 0], [Math.PI / 2, 0, 0]);
  anchor(staff, ANCHOR_HAND, [0, 0.83, 0]);

  // Articulated Left Arm (+x): raised in a spellcasting gesture with open hand + floating arcane wisp.
  const lShoulder = group(body, [0.185, 0.32, 0.01], [-0.45, -0.15, 0.25]);
  part(lShoulder, geo.dome(0.065, 10, 8), team, [0, 0.01, 0], [0, 0, -0.4], [1, 0.75, 1]);
  part(lShoulder, geo.cyl(0.042, 0.036, 0.17, 10), innerRobe, [0, -0.085, 0]);
  const lElbow = group(lShoulder, [0, -0.17, 0], [-0.95, 0.2, -0.15]);
  part(lElbow, geo.sphere(0.038, 8, 6), innerRobe, [0, 0, 0]);
  part(lElbow, geo.cyl(0.038, 0.03, 0.16, 10), robe, [0, -0.08, 0]);
  part(lElbow, geo.torus(0.036, 0.008, Math.PI * 2, 12), team, [0, -0.135, 0], [Math.PI / 2, 0, 0]);
  part(lElbow, geo.torus(0.032, 0.005, Math.PI * 2, 12), gold, [0, -0.155, 0], [Math.PI / 2, 0, 0]);
  const lHand = addCastingHand(lElbow, skin);
  const wisp = idle(node(lHand, 'wisp', [0, -0.05, 0.045]), { spin: 2.2, bob: 0.012, bobSpeed: 3.2 });
  part(wisp, geo.octa(0.022), accentGlow);

  anchor(root, ANCHOR_HEAD, [0, 1.5, 0]);
  return { root, height: 1.5, radius: 0.36 };
}
