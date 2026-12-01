/** Archer: poised ranger in a sculpted hood and cloak, articulated limbs with bracers and hands, recurve bow with nocked arrow, and back quiver. */

import * as THREE from 'three';
import { anchor, ANCHOR_HAND, ANCHOR_HEAD, geo, group, mat, metal, mirrored, node, PAL, part, type ModelSpec } from '../kit';

function addHand(
  elbow: THREE.Object3D,
  side: 1 | -1,
  wristMat: THREE.Material,
  gloveMat: THREE.Material,
  skinMat: THREE.Material,
  openFingers = true,
): THREE.Group {
  const hand = group(elbow, [0, -0.18, 0]);
  // Wrist joint.
  part(hand, geo.cyl(0.032, 0.03, 0.03, 8), wristMat, [0, 0.005, 0]);
  // Gripping hands build their own palm and fingers around the held shaft (see gripHand).
  if (!openFingers) return hand;
  // Palm.
  part(hand, geo.box(0.04, 0.046, 0.032), gloveMat, [0, -0.026, 0.004]);
  // Curled fingers.
  for (let i = 0; i < 3; i++) {
    part(hand, geo.capsule(0.0085, 0.023), skinMat, [-side * 0.015, -0.015 - i * 0.012, 0.023], [0, 0, side * 1.1]);
  }
  // Thumb wrapping over the grip.
  part(hand, geo.capsule(0.0095, 0.021), skinMat, [-side * 0.021, -0.008, 0.014], [0.6, 0, side * 0.7]);
  return hand;
}

/**
 * A frame inside `hand` (at the fist centre) whose axes are aligned to the model's WORLD axes rotated by
 * `worldRot`, so held items can be placed in simple, predictable world terms no matter how the arm is posed.
 * Must be called after the arm chain is attached to the root (the root is at identity while building).
 */
function alignedFrame(root: THREE.Object3D, hand: THREE.Object3D, pos: readonly [number, number, number], worldRot: THREE.Quaternion): THREE.Group {
  const frame = group(hand, pos);
  root.updateMatrixWorld(true);
  const handWorld = new THREE.Quaternion();
  hand.getWorldQuaternion(handWorld);
  frame.quaternion.copy(handWorld.invert().multiply(worldRot));
  return frame;
}

const UP = new THREE.Vector3(0, 1, 0);

/** Euler rotation that turns a part's +y axis to point along `dir`. */
function aim(dir: THREE.Vector3): [number, number, number] {
  const e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, dir.clone().normalize()));
  return [e.x, e.y, e.z];
}

/** A capsule "bone" running from `a` to `b` (joints overlap slightly so segments read as one finger). */
function segment(p: THREE.Object3D, a: THREE.Vector3, b: THREE.Vector3, r: number, m: THREE.Material): void {
  const d = b.clone().sub(a);
  const mid = a.clone().add(b).multiplyScalar(0.5);
  part(p, geo.capsule(r, Math.max(d.length() - r, 0.002)), m, [mid.x, mid.y, mid.z], aim(d));
}

/**
 * A gripping hand around a shaft that runs along `frame`'s local y axis through its origin:
 * a gloved palm lying against the shaft on the wrist side, four fingers (three jointed segments each,
 * index on top, pinky smallest) curling around the far side, knuckle bumps, and a two-segment thumb over the top.
 * `side` mirrors which way the palm faces so left and right hands are correct mirror images.
 */
function gripHand(frame: THREE.Object3D, hand: THREE.Object3D, side: 1 | -1, skinMat: THREE.Material, gloveMat: THREE.Material, shaftR: number): void {
  // Basis in the frame: `a` points from the shaft toward the wrist, `n` is the palm side, y is the shaft.
  frame.updateMatrixWorld(true);
  const wrist = frame.worldToLocal(hand.getWorldPosition(new THREE.Vector3()));
  const a = new THREE.Vector3(wrist.x, 0, wrist.z).normalize();
  const n0 = new THREE.Vector3(-a.z, 0, a.x);
  const n = n0.clone().multiplyScalar(side);
  const at = (da: number, dn: number, y: number) => a.clone().multiplyScalar(da).addScaledVector(n, dn).setY(y);
  const around = (deg: number, r: number, y: number) => {
    const t = (deg * Math.PI) / 180;
    return at(Math.cos(t) * r, Math.sin(t) * r, y);
  };

  // Palm: a flat gloved block against the shaft, running from the knuckles back toward the wrist.
  const palmC = at(0.006, shaftR + 0.011, 0.002);
  const basis = new THREE.Matrix4().makeBasis(a, UP, n0);
  const palmRot = new THREE.Euler().setFromRotationMatrix(basis);
  part(frame, geo.box(0.05, 0.052, 0.02), gloveMat, [palmC.x, palmC.y, palmC.z], [palmRot.x, palmRot.y, palmRot.z]);

  // Fingers: index (top) to pinky (bottom), each knuckle -> 3 segments wrapping around the far side of the shaft.
  const fingers: [number, number][] = [
    [0.019, 0.0068],
    [0.0065, 0.007],
    [-0.006, 0.0066],
    [-0.0175, 0.0058],
  ];
  for (const [y, r] of fingers) {
    const R = shaftR + r;
    const knuckle = at(-0.02, shaftR + 0.008, y);
    const j1 = around(200, R, y);
    const j2 = around(250, R, y);
    const tip = around(295, R, y);
    part(frame, geo.sphere(r * 1.2, 6, 5), gloveMat, [knuckle.x, knuckle.y, knuckle.z]);
    segment(frame, knuckle, j1, r, skinMat);
    segment(frame, j1, j2, r * 0.95, skinMat);
    segment(frame, j2, tip, r * 0.9, skinMat);
  }

  // Thumb: from the base of the palm, over the top of the shaft, pressing down beside the index finger.
  const tBase = at(0.016, shaftR + 0.012, 0.02);
  const tJoint = around(45, shaftR + 0.008, 0.03);
  const tTip = around(-15, shaftR + 0.007, 0.03);
  segment(frame, tBase, tJoint, 0.0078, skinMat);
  segment(frame, tJoint, tTip, 0.0072, skinMat);
}

export function archer(color: string, accent: string): ModelSpec {
  const root = new THREE.Group();
  const team = mat(color, { roughness: 0.78 });
  const sleeveMat = mat('#2a3b26', { roughness: 0.82 });
  const cloak = mat('#1f4d2e', { roughness: 0.9, doubleSide: true });
  const pants = mat('#3d3a2a', { roughness: 0.85 });
  const leather = mat(PAL.leather, { roughness: 0.75 });
  const darkLeather = mat(PAL.darkLeather, { roughness: 0.78 });
  const wood = mat(PAL.wood, { roughness: 0.6 });
  const brass = metal(PAL.gold);
  const steel = metal('#d7dde6');
  const skin = mat(PAL.skin, { roughness: 0.65 });
  const accentMat = mat(accent, { roughness: 0.55 });

  // Poised ranger legs: slight athletic knee bend, rounded boots, knee pads.
  mirrored((s) => {
    const x = s * 0.105;
    // Rounded boot: heel/instep capsule + tapered rounded toe cap + sole.
    part(root, geo.capsule(0.044, 0.072), darkLeather, [x, 0.044, 0.005], [Math.PI / 2, 0, 0]);
    part(root, geo.sphere(0.043, 10, 8), darkLeather, [x, 0.032, 0.078], [0.14, 0, 0], [0.95, 0.72, 1.3]);
    // Shin tilted slightly forward (+x rot tilts +y toward +z) from ankle to knee.
    part(root, geo.cyl(0.055, 0.046, 0.21, 10), leather, [x, 0.16, 0.008], [0.22, 0, 0]);
    // Folded leather boot cuff.
    part(root, geo.torus(0.056, 0.013, Math.PI * 2, 12), darkLeather, [x, 0.232, 0.024], [Math.PI / 2 + 0.22, 0, 0]);
    // Forward-facing knee joint + stitched leather knee pad.
    part(root, geo.sphere(0.055, 10, 8), pants, [x, 0.268, 0.032]);
    part(root, geo.dome(0.048, 10, 8), darkLeather, [x, 0.268, 0.046], [Math.PI / 2, 0, 0], [1, 0.65, 1]);
    // Thigh angled back (-x rot) from knee up into the tunic skirt.
    part(root, geo.cyl(0.064, 0.055, 0.21, 10), pants, [x, 0.362, 0.008], [-0.26, 0, 0]);
  });

  // Upright, slightly poised torso.
  const body = group(root, [0, 0.44, -0.01], [0.07, 0, 0]);

  // Tunic with flared hip skirt (wide enough to cover the thigh tops cleanly).
  part(
    body,
    geo.lathe(
      [
        [0.215, -0.14],
        [0.2, -0.06],
        [0.175, 0.02],
        [0.165, 0.09],
        [0.185, 0.24],
        [0.175, 0.34],
        [0.115, 0.41],
        [0, 0.42],
      ],
      16,
    ),
    team,
    [0, 0, 0],
    [0, 0, 0],
    [1, 1, 0.86],
  );

  // Fitted leather ranger jerkin / chest vest over the tunic.
  part(
    body,
    geo.slab(
      [
        [-0.105, 0.14],
        [0.105, 0.14],
        [0.135, 0.35],
        [0.055, 0.39],
        [0, 0.24],
        [-0.055, 0.39],
        [-0.135, 0.35],
      ],
      0.032,
      0.008,
    ),
    leather,
    [0, 0, 0.125],
    [-0.06, 0, 0],
  );

  // Belt, brass buckle, hip pouch (-x) and hunting knife sheath (+x).
  part(body, geo.torus(0.185, 0.02, Math.PI * 2, 18), darkLeather, [0, 0.035, 0], [Math.PI / 2, 0, 0], [1, 0.88, 1]);
  part(body, geo.box(0.06, 0.044, 0.024), brass, [0, 0.035, 0.172]);
  part(body, geo.box(0.065, 0.072, 0.048), darkLeather, [-0.185, 0.015, 0.06], [0, -0.4, 0]);
  // Hunting knife at right-side/left-hip belt.
  part(body, geo.cyl(0.016, 0.012, 0.13, 8), darkLeather, [0.185, -0.02, 0.04], [0.25, 0, -0.2]);
  part(body, geo.cyl(0.013, 0.015, 0.05, 6), wood, [0.195, 0.045, 0.025], [0.25, 0, -0.2]);

  // Curved diagonal quiver strap across chest + brass buckle.
  part(
    body,
    geo.tube(
      [
        [0.115, 0.38, 0.105],
        [0.02, 0.24, 0.155],
        [-0.09, 0.12, 0.142],
        [-0.15, 0.05, 0.05],
      ],
      0.016,
      16,
      6,
    ),
    darkLeather,
  );
  part(body, geo.box(0.04, 0.034, 0.018), brass, [0.02, 0.24, 0.165], [0, 0, -0.75]);

  // Layered shoulder pauldrons with team trim.
  mirrored((s) => {
    part(body, geo.dome(0.092, 12, 8), sleeveMat, [s * 0.195, 0.355, 0], [0, 0, s * -0.5], [1.05, 0.72, 1.05]);
    part(body, geo.torus(0.088, 0.011, Math.PI * 2, 14), leather, [s * 0.2, 0.34, 0], [Math.PI / 2, s * 0.5, 0]);
  });

  // Draped cowl collar around the neck.
  part(body, geo.lathe([[0.132, 0.38], [0.145, 0.43], [0.12, 0.475], [0.095, 0.495]], 16), cloak);

  // Flowing cloak from the shoulders, tilted cleanly back (+x rot swings -y toward -z) so it clears the tunic.
  part(body, geo.cape(0.42, 0.64, 0.13, 1.28, 0.04), cloak, [0, 0.41, -0.14], [0.2, 0, 0]);

  // Quiver with fletched arrows, worn cleanly OUTSIDE the cape so there is zero clipping.
  const quiver = group(body, [0.105, 0.25, -0.235], [0.24, 0, 0.32]);
  part(quiver, geo.cyl(0.055, 0.044, 0.36, 10), leather);
  part(quiver, geo.torus(0.055, 0.011, Math.PI * 2, 12), brass, [0, 0.155, 0], [Math.PI / 2, 0, 0]);
  part(quiver, geo.torus(0.048, 0.009, Math.PI * 2, 12), darkLeather, [0, -0.04, 0], [Math.PI / 2, 0, 0]);
  for (let i = 0; i < 4; i++) {
    const x = (i % 2) * 0.028 - 0.014;
    const z = Math.floor(i / 2) * 0.028 - 0.014;
    part(quiver, geo.cyl(0.0055, 0.0055, 0.16, 4), wood, [x, 0.24, z]);
    part(quiver, geo.cone(0.016, 0.055, 3), accentMat, [x, 0.31, z]);
  }

  // Head: expressive face under a smooth sculpted ranger hood (no spiky horn on top) + side feather.
  const head = group(body, [0, 0.525, 0.01], [-0.07, 0, 0]);
  part(head, geo.sphere(0.108, 16, 12), skin, [0, 0, 0], [0, 0, 0], [0.95, 1.05, 1]);
  part(head, geo.cone(0.017, 0.042, 6), skin, [0, -0.01, 0.105], [Math.PI / 2, 0, 0]);
  mirrored((s) => {
    part(head, geo.sphere(0.014, 8, 6), mat('#1f2937', { roughness: 0.2 }), [s * 0.038, 0.012, 0.094]);
    part(head, geo.box(0.038, 0.01, 0.012), mat('#4a3426'), [s * 0.038, 0.034, 0.095], [0, 0, s * 0.14]);
  });
  // Smooth sculpted hood tilted back so the front rim frames the brow cleanly without clipping.
  part(head, geo.dome(0.136, 16, 10), cloak, [0, 0.008, -0.014], [-0.26, 0, 0], [1.0, 1.12, 1.1]);
  // Soft draped hood tail hanging down the back of the neck.
  part(head, geo.cone(0.068, 0.16, 8), cloak, [0, -0.005, -0.14], [-2.15, 0, 0]);
  // Ranger feather tucked into the left side of the hood with a brass pin.
  part(head, geo.sphere(0.012, 6, 5), brass, [0.124, 0.052, -0.015]);
  part(head, geo.slab([[0, 0], [0.022, 0.06], [0.008, 0.165], [-0.012, 0.075]], 0.006, 0.002), accentMat, [0.128, 0.055, -0.015], [-0.4, 0.15, -0.45]);

  // Articulated arms: shoulder -> upper arm -> elbow joint -> bracer forearm -> wrist/hand/fingers.
  // Left arm (+x): extended forward-left, elbow slightly bent, holding the recurve bow.
  const lShoulder = group(body, [0.2, 0.32, 0.01], [-0.65, 0.25, 0.18]);
  part(lShoulder, geo.cyl(0.048, 0.042, 0.18, 8), sleeveMat, [0, -0.09, 0]);
  const lElbow = group(lShoulder, [0, -0.18, 0], [-0.65, 0, -0.08]);
  part(lElbow, geo.sphere(0.043, 8, 6), sleeveMat, [0, 0, 0]);
  part(lElbow, geo.dome(0.042, 8, 6), darkLeather, [0, 0, -0.014], [-Math.PI / 2, 0, 0], [1, 0.65, 1]);
  part(lElbow, geo.cyl(0.044, 0.036, 0.17, 8), leather, [0, -0.085, 0]);
  // Archer's armguard / bracer cuff.
  part(lElbow, geo.torus(0.039, 0.008, Math.PI * 2, 10), brass, [0, -0.145, 0], [Math.PI / 2, 0, 0]);
  const lHand = addHand(lElbow, 1, darkLeather, darkLeather, skin, false);

  // Bow hand: a fist frame aligned to the world (bow upright, canted slightly outward, string toward the archer),
  // so the grip runs straight through the curled fingers instead of floating beside the hand.
  const bowGrip = alignedFrame(root, lHand, [0, -0.04, 0.006], new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, -0.12)));
  gripHand(bowGrip, lHand, 1, skin, darkLeather, 0.017);
  // Recurve bow (weapon node pivots on the grip).
  const bow = node(bowGrip, 'weapon');
  part(
    bow,
    geo.tube(
      [
        [0, -0.44, -0.03],
        [0, -0.3, 0.05],
        [0, -0.06, -0.02],
        [0, 0.06, -0.02],
        [0, 0.3, 0.05],
        [0, 0.44, -0.03],
      ],
      0.017,
      28,
      6,
    ),
    wood,
  );
  part(bow, geo.cyl(0.017, 0.017, 0.12, 8), leather);
  part(bow, geo.cyl(0.003, 0.003, 0.88, 3), mat('#e5e7eb'), [0, 0, -0.035]);
  mirrored((s) => part(bow, geo.cone(0.012, 0.05, 5), accentMat, [0, s * 0.45, -0.04], [s > 0 ? 0 : Math.PI, 0, 0]));
  anchor(bow, ANCHOR_HAND, [0, 0, 0.2]);

  // Right arm (-x): poised across/ready to draw from the bowstring or hip.
  const rShoulder = group(body, [-0.2, 0.32, 0.01], [-0.25, -0.15, -0.22]);
  part(rShoulder, geo.cyl(0.048, 0.042, 0.18, 8), sleeveMat, [0, -0.09, 0]);
  const rElbow = group(rShoulder, [0, -0.18, 0], [-1.05, 0.35, 0.2]);
  part(rElbow, geo.sphere(0.043, 8, 6), sleeveMat, [0, 0, 0]);
  part(rElbow, geo.dome(0.042, 8, 6), darkLeather, [0, 0, -0.014], [-Math.PI / 2, 0, 0], [1, 0.65, 1]);
  part(rElbow, geo.cyl(0.044, 0.036, 0.17, 8), leather, [0, -0.085, 0]);
  part(rElbow, geo.torus(0.039, 0.008, Math.PI * 2, 10), brass, [0, -0.145, 0], [Math.PI / 2, 0, 0]);
  const rHand = addHand(rElbow, -1, darkLeather, darkLeather, skin, false);

  // Arrow hand: holds a loose arrow upright, mirroring the bow (tip up, canted slightly outward), gripped just ahead
  // of the fletching so only the short nock end sits below the fist.
  const arrowDir = new THREE.Vector3(-Math.sin(0.12), Math.cos(0.12), 0);
  const arrowGrip = alignedFrame(root, rHand, [0, -0.04, 0.006], new THREE.Quaternion().setFromUnitVectors(UP, arrowDir));
  gripHand(arrowGrip, rHand, -1, skin, darkLeather, 0.0055);
  // Shaft along the frame's +y (toward the tip): 0.1 behind the fist, 0.46 ahead of it.
  part(arrowGrip, geo.cyl(0.0055, 0.0055, 0.56, 5), wood, [0, 0.18, 0]);
  part(arrowGrip, geo.cone(0.015, 0.055, 4), steel, [0, 0.485, 0]);
  for (let i = 0; i < 3; i++) {
    const ang = (i / 3) * Math.PI * 2;
    part(arrowGrip, geo.slab([[0, 0], [0.016, 0.01], [0.016, 0.045], [0, 0.055]], 0.002, 0), accentMat, [0, -0.095, 0], [0, ang, 0]);
  }
  part(arrowGrip, geo.cyl(0.008, 0.007, 0.012, 6), darkLeather, [0, -0.1, 0]);

  anchor(root, ANCHOR_HEAD, [0, 1.14, 0]);
  return { root, height: 1.14, radius: 0.34 };
}
