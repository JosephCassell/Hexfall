/** Rogue: a low, asymmetric guard, winged split mantle and paired moonsteel talons. */
import * as THREE from 'three';
import { anchor, ANCHOR_HAND, ANCHOR_HEAD, geo, glow, group, mirrored, node, part, type ModelSpec, type Vec3 } from '../kit';
import type { ModelPose } from '../types';
import { cloth, hardware, panel, piping, type Pattern } from './surfaces';
import { GILT, HIDE, INK, mantle, maskedHead, OXBLOOD, SLATE, STEEL } from './rogueCloth';

const HEIGHT = 1.19;
const TAU = Math.PI * 2;
const BLACK = '#120f1a';
const EDGE = '#edf6ff';
const TRIM = '#af6f44';
type Side = -1 | 1;

/** A local y-axis from one joint to the next, so garments follow the bent limbs. */
function segment(parent: THREE.Group, start: Vec3, end: Vec3) {
  const axis = new THREE.Vector3(...end).sub(new THREE.Vector3(...start));
  const frame = group(parent, start);
  const length = axis.length();
  frame.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), axis.normalize());
  return { frame, length };
}

function band(p: THREE.Group, y: number, radius: number, width: number, tint: string, depth = 1, angle = 0) {
  const belt = group(p, [0, y, 0], [0, 0, angle]);
  cloth(belt, geo.cyl(radius, radius, width, 20), tint, undefined, undefined, [1, 1, depth]);
  mirrored((s) => hardware(belt, geo.torus(radius, 0.002, TAU, 20, 4), TRIM,
    [0, s * width / 2, 0], [Math.PI / 2, 0, 0], [1, depth, 1]));
}

/** A curved, overlapping plate with a turned-down beak and a bright hammered edge. */
function lamella(p: THREE.Group, pos: Vec3, radius: number, drop: number, tint: string, rot?: Vec3) {
  const plate = group(p, pos, rot);
  const profile: Pattern = (u, v) => {
    const a = (u - 0.5) * 3.48;
    const r = radius * (0.76 + 0.26 * Math.sin(v * 1.72));
    return [r * Math.sin(a), -drop * (v + 0.33 * v * Math.cos(a) ** 5), r * (Math.cos(a) + 0.116 * Math.exp(-9 * Math.abs(a)))];
  };
  panel(plate, profile, 16, 5, tint, (u, v) => 0.42 + v * 0.7 + 0.2 * Math.cos(12 * u), true);
  piping(plate, (t) => profile(t, 1), GILT, 0.0027, 14);
}

function leg(root: THREE.Group, s: Side) {
  const front = s === -1;
  const ankle: Vec3 = [s * 0.166, 0.075, front ? 0.084 : -0.184];
  const knee: Vec3 = [s * 0.148, front ? 0.298 : 0.264, front ? 0.184 : -0.006];
  const hip: Vec3 = [s * 0.086, 0.52, -0.048];
  const foot = group(root, [ankle[0], 0, ankle[2]], [0, s * (front ? 0.16 : 0.64), 0]);
  // Shaped soles, insteps and toe caps follow the same last.
  cloth(foot, geo.lathe([[0, 0], [0.057, 0], [0.063, 0.012], [0.061, 0.028], [0, 0.031]], 18),
    BLACK, [0, 0, 0.041], undefined, [1, 1, 1.94]);
  cloth(foot, geo.sphere(1), HIDE, [0, 0.044, 0.044], [0.13, 0, 0], [0.062, 0.041, 0.113]);
  cloth(foot, geo.sphere(1), '#31212a', [0, 0.068, -0.002], [0.15, 0, 0], [0.062, 0.065, 0.078]);
  hardware(foot, geo.dome(1), STEEL, [0, 0.031, 0.102], [0.082, 0, 0], [0.056, 0.045, 0.062]);
  piping(foot, (t) => [0.056 * Math.cos(t * Math.PI), 0.032 + 0.045 * Math.sin(t * Math.PI), 0.103], TRIM, 0.003);
  const { frame: boot, length: shin } = segment(root, ankle, knee);
  cloth(boot, geo.lathe([[0.048, -0.016], [0.053, 0.025], [0.046, 0.069],
    [0.062, shin * 0.65], [0.06, shin - 0.023], [0.047, shin]]), '#34212a');
  band(boot, 0.035, 0.055, 0.021, BLACK);
  band(boot, shin * 0.73, 0.065, 0.03, HIDE, 1, s * 0.09);
  mirrored((d) => {
    cloth(boot, geo.tube([[-d * 0.04, 0.05, 0.03], [0, shin * 0.43, 0.058], [d * 0.052, shin * 0.7, 0.036]], 0.006, 8), '#774536');
  });
  hardware(boot, geo.box(0.019, 0.018, 0.008), GILT, [0, shin * 0.73, 0.066]);
  cloth(root, geo.sphere(0.062), INK, knee);
  lamella(root, [knee[0], knee[1] + 0.038, knee[2] + 0.009], 0.067, 0.076, STEEL, [-0.12, s * 0.25, 0]);
  const { frame: thigh, length } = segment(root, knee, hip);
  cloth(thigh, geo.lathe([[0.055, 0], [0.059, 0.05], [0.054, 0.07], [0.071, length * 0.57],
    [0.076, length * 0.82], [0.066, length]]), '#292536');
  band(thigh, length * 0.43, 0.07, 0.029, HIDE, 1, -s * 0.16);
}

function belt(root: THREE.Group, color: string) {
  const waist = group(root, [0, 0.52, -0.045]);
  cloth(waist, geo.sphere(1), INK, [0, -0.019, 0], undefined, [0.162, 0.09, 0.108]);
  mirrored((s) => {
    // The open coat sweeps back from the raised knee rather than forming a closed skirt.
    const skirt: Pattern = (u, v) => {
      const a = 0.18 + u * 3.03 + v * (0.92 - u * 0.9);
      return [s * (0.15 + 0.089 * v) * Math.sin(a), 0.025 - v * (0.174 + u * 0.088 + 0.033 * Math.cos(12 * u)),
        (0.119 + v * 0.11) * Math.cos(a) - v * 0.042];
    };
    panel(waist, skirt, 20, 10, '#442136', (u, v) => 0.52 + 0.26 * Math.cos(22 * u) + 0.28 * v);
    piping(waist, (v) => skirt(0, v), TRIM, 0.004);
    piping(waist, (u) => skirt(u, 1), OXBLOOD, 0.006);
  });
  band(waist, 0.056, 0.145, 0.056, color, 0.78, 0.07);
  band(waist, 0.014, 0.164, 0.047, HIDE, 0.765, -0.072);
  hardware(waist, geo.torus(0.032, 0.007, TAU, 4, 6), GILT, [0, 0.014, 0.133], [0, 0, 0.07], [1.26, 1, 1]);
  hardware(waist, geo.octa(0.018), color, [0, 0.014, 0.139], [0, 0, 0.07], [1, 1.2, 0.66]);
  const pouch = group(waist, [-0.132, -0.011, 0.091], [-0.15, -0.73, 0.11]);
  cloth(pouch, geo.slab([[-0.039, 0.033], [0.039, 0.033], [0.035, -0.037], [-0.034, -0.037]], 0.035), HIDE);
  cloth(pouch, geo.slab([[-0.038, 0.031], [0.038, 0.031], [0.034, 0], [0, -0.018], [-0.034, 0]], 0.013, 0.004), '#86503b', [0, 0, 0.024]);
  hardware(pouch, geo.sphere(0.008, 8, 6), GILT, [0, -0.004, 0.036]);
  for (let i = 0; i < 2; i++) {
    const vial = group(waist, [0.098 + i * 0.036, -0.006 - i * 0.008, 0.113 - i * 0.029], [0, 0, 0.22]);
    part(vial, geo.lathe([[0, -0.032], [0.014, -0.027], [0.016, 0.012], [0.009, 0.026], [0, 0.028]], 10), glow(color, 1.36));
    hardware(vial, geo.cyl(0.013, 0.011, 0.013, 10), GILT, [0, 0.028, 0]);
    cloth(vial, geo.cyl(0.017, 0.017, 0.014, 10), HIDE);
  }
}

function doublet(body: THREE.Group, color: string) {
  cloth(body, geo.lathe([[0.132, 0], [0.126, 0.096], [0.15, 0.202], [0.17, 0.286],
    [0.161, 0.322], [0.103, 0.374], [0.076, 0.423], [0, 0.43]], 22), INK, undefined, undefined, [1, 1, 0.757]);
  for (let i = 0; i < 4; i++) {
    const scales: Pattern = (u, v) => {
      const a = (u - 0.5) * 3.85;
      const r = 0.142 + i * 0.011 - 0.008 * v;
      return [r * Math.sin(a), 0.151 + i * 0.051 - v * 0.056 - 0.032 * Math.cos(a) ** 6, r * 0.788 * Math.cos(a)];
    };
    panel(body, scales, 24, 5, '#434056', (_, v) => 0.35 + 0.8 * v, true);
    piping(body, (u) => scales(u, 1), '#968176', 0.0028);
  }
  // Fitted cross-body strap, with the buckle sitting on the curve of the chest.
  const strap: Pattern = (u, v) => {
    const x = -0.124 + v * 0.258 + (u - 0.5) * 0.044;
    return [x, 0.328 - 0.312 * v + (u - 0.5) * 0.034, 0.151 - 3.08 * x * x - 0.019 * v - 0.059 * v ** 12];
  };
  panel(body, strap, 6, 16, HIDE, (u) => 0.8 + 0.35 * Math.sin(u * Math.PI));
  piping(body, (v) => strap(0, v), TRIM, 0.002);
  piping(body, (v) => strap(1, v), TRIM, 0.002);
  hardware(body, geo.torus(0.027, 0.005, TAU, 4, 6), GILT, strap(0.5, 0.46), [0, 0, 0.07]);
  for (let i = 0; i < 4; i++) hardware(body, geo.sphere(0.006, 7, 5), GILT, strap(0.5, 0.57 + i * 0.073));

  // Three bias-cut folds of crimson silk sit above the cuirass.
  for (let i = 0; i < 3; i++) {
    const collar: Pattern = (u, v) => {
      const a = u * TAU;
      const r = 0.174 - 0.014 * i + 0.012 * Math.sin(v * Math.PI);
      return [r * Math.sin(a), 0.364 + i * 0.036 - v * 0.053 - 0.046 * Math.cos(a + i * 0.48),
        r * 0.912 * Math.cos(a) + 0.021];
    };
    panel(body, collar, 36, 6, i ? '#bf173e' : OXBLOOD, (_, v) => 0.46 + 0.74 * Math.sin(v * Math.PI));
    if (!i) piping(body, (u) => collar((u * 0.6 + 0.7) % 1, 1), color, 0.004, 24);
  }
  const pin = group(body, [-0.124, 0.31, 0.16], [-0.15, -0.78, 0.08]);
  hardware(pin, geo.cyl(0.031, 0.026, 0.019, 8), '#603428', [0, 0, -0.01], [Math.PI / 2, 0, 0]);
  hardware(pin, geo.torus(0.029, 0.005, TAU, 8, 6), GILT);
  hardware(pin, geo.octa(0.025), color, [0, 0, 0.003], undefined, [0.68, 1.07, 0.63]);
  mantle(body, color);
}

/** Hand-painted facets on the two curved, oppositely held fantasy blades. */
function talon(grip: THREE.Group, s: Side, color: string) {
  const blade = group(grip, [0, 0, 0], [0, 0, s === -1 ? Math.PI : 0]);
  hardware(blade, geo.cyl(0.013, 0.014, 0.139, 10), HIDE);
  hardware(blade, geo.octa(0.021), GILT, [0, -0.077, 0], undefined, [0.8, 1.33, 0.8]);
  hardware(blade, geo.slab([[-0.074, 0.042], [-0.048, 0.073], [0, 0.057], [0.045, 0.075],
    [0.07, 0.097], [0.054, 0.055], [0, 0.04]], 0.017, 0.003), GILT);
  hardware(blade, geo.octa(0.023), color, [0, 0.058, 0.006], undefined, [0.76, 1.4, 0.6]);
  const ridge = [0, 0.24, 0.49, 0.72, 1];
  const shades = [EDGE, '#647692', '#aebed1', EDGE];
  mirrored((face) => {
    for (let i = 0; i < 4; i++) {
      const facet: Pattern = (u, v) => {
        const along = THREE.MathUtils.lerp(ridge[i], ridge[i + 1], u);
        const taper = (1 - v ** 2.6) * (1 - 0.21 * Math.sin(v * TAU));
        return [
          0.054 * v ** 3 + (along - 0.5) * 0.076 * taper,
          0.061 + 0.312 * v,
          face * (0.002 + 0.012 * (1 - Math.abs(along * 2 - 1))) * taper,
        ];
      };
      panel(blade, facet, 1, 15, shades[i], (_, v) => 0.84 + v * 0.34, true);
    }
    piping(blade, (t) => [0.053 * (0.78 * t) ** 3, 0.081 + t * 0.219, face * (0.014 - t * 0.004)], OXBLOOD, 0.0035);
  });
  const rune = node(blade, s === -1 ? 'talon:R' : 'talon:L', [0, 0.081, 0]);
  rune.visible = false;
  mirrored((face) => {
    part(rune, geo.tube([[0, 0, face * 0.017], [0.001, 0.084, face * 0.017], [0.011, 0.16, face * 0.016],
      [0.026, 0.219, face * 0.012]], 0.0055, 14, 5), glow(color, 3.4));
  });
}

function arm(body: THREE.Group, s: Side, color: string) {
  const right = s === -1;
  const shoulder = node(body, right ? 'weapon' : 'guard', [s * 0.176, 0.307, 0.002], [right ? 0 : 0.48, 0, s * (right ? 0.39 : 0.54)]);
  cloth(shoulder, geo.lathe([[0.049, -0.212], [0.057, -0.167], [0.052, -0.153], [0.061, -0.119],
    [0.069, -0.049], [0.061, 0.031], [0, 0.063]]), SLATE);
  // Crow-feather spaulders: a longer stack on the forward side.
  const pauldron = group(shoulder, [0, 0.012, 0], [0, s * 1.05, 0]);
  const cap: Pattern = (u, v) => {
    const a = TAU * (u - 0.5);
    const r = 0.098 * Math.sin(v * Math.PI / 2);
    const beak = Math.max(0, Math.cos(a)) ** 5;
    return [r * Math.sin(a), 0.075 * Math.cos(v * Math.PI / 2) - (0.024 + 0.021 * beak) * v,
      r * (Math.cos(a) + 0.085 * beak)];
  };
  panel(pauldron, cap, 32, 12, STEEL, (u, v) => 0.88 + 0.12 * Math.cos(u * TAU * 8) - 0.32 * v, true);
  piping(pauldron, (t) => cap(t, 1), GILT, 0.003, 32);
  mirrored((d) => {
    piping(pauldron, (t) => cap(0.5 + 0.192 * t * d, 0.86 - 0.46 * t), TRIM, 0.002);
    for (let i = 1; i <= 3; i++) hardware(pauldron, geo.sphere(0.005, 8, 6), GILT, cap(0.5 + 0.07 * d * i, 0.93));
  });
  for (let i = 1; i < (right ? 3 : 2); i++) {
    lamella(pauldron, [0, 0.033 - i * 0.039, 0], 0.097 - i * 0.006, 0.057, '#51526b');
  }
  band(shoulder, -0.148, 0.061, 0.026, OXBLOOD);
  const elbow = group(shoulder, [0, -0.201, 0], [right ? -1.305 : -1.736, 0, -s * 0.157]);
  cloth(elbow, geo.sphere(0.053, 12, 8), INK);
  cloth(elbow, geo.cyl(0.055, 0.033, 0.179, 12), HIDE, [0, -0.094, 0]);
  band(elbow, -0.049, 0.054, 0.026, BLACK);
  band(elbow, -0.154, 0.044, 0.031, BLACK);
  lamella(elbow, [0, -0.034, 0], 0.053, 0.089, STEEL, [0, s * 0.55, 0]);
  const hand = node(elbow, right ? 'wrist:R' : 'wrist:L', [0, -0.207, 0]);
  // Align the grips in torso space, then let each arm carry its entire assembly.
  const rest = new THREE.Euler(right ? -0.59 : 0.36, 0, right ? -0.91 : -0.69, 'ZXY');
  hand.quaternion.copy(shoulder.quaternion).multiply(elbow.quaternion).invert().multiply(new THREE.Quaternion().setFromEuler(rest));
  cloth(hand, geo.sphere(1), BLACK, [0, 0, -0.015], undefined, [0.043, 0.048, 0.037]);
  for (let i = 0; i < 4; i++) {
    const y = 0.029 - i * 0.019;
    cloth(hand, geo.tube([[s * 0.023, y, -0.015], [s * 0.029, y, 0.009], [s * 0.012, y, 0.024],
      [-s * 0.012, y, 0.021], [-s * 0.019, y, 0.007]], 0.01, 10, 6), '#49333a');
    hardware(hand, geo.sphere(0.008, 7, 5), STEEL, [s * 0.025, y, 0.016]);
  }
  cloth(hand, geo.capsule(0.013, 0.034), HIDE, [-s * 0.026, 0.013, 0.009], [0.48, 0, s * 0.51]);
  talon(hand, s, color);
  if (right) anchor(hand, ANCHOR_HAND, [0, 0, 0.025]);
}

function bindPose(root: THREE.Group) {
  root.traverse((o) => {
    if (o instanceof THREE.Mesh) o.receiveShadow = true;
  });
  const joint = (name: string) => root.getObjectByName(name)!;
  const body = joint('doublet');
  const head = joint('cowl');
  const right = joint('weapon');
  const left = joint('guard');
  const wrist = joint('wrist:R');
  const rest = wrist.quaternion.clone();
  const sweep = new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.78, -0.08, 1.52, 'ZXY'));
  const swing = new THREE.Quaternion();
  const cape = joint('mantle');
  const tails = joint('streamers');
  const mark = joint('malice');
  const runes = [joint('talon:R'), joint('talon:L')];
  let charge = 0;
  return ({ time, cast, strike, step = 0, blink = 0, malice }: ModelPose) => {
    const breath = Math.sin(time * 2.1);
    const wind = Math.sin(time * 2.8);
    body.rotation.x = 0.155 + breath * 0.017 + 0.09 * strike + 0.065 * step;
    body.rotation.y = 0.16 - 0.32 * cast + 0.36 * strike;
    head.rotation.x = -body.rotation.x - 0.135 - 0.09 * cast;
    head.rotation.y = -body.rotation.y * 0.91 + Math.sin(time * 0.91) * 0.119;
    right.rotation.x = 0.038 * wind + 0.48 * cast - 1.314 * strike;
    right.rotation.z = -0.39 - 0.22 * cast + 0.22 * strike;
    left.rotation.x = 0.48 - 0.052 * wind - 0.48 * cast + 0.53 * strike;
    left.rotation.z = 0.54 + 0.33 * cast;
    // Keep the end of the sweep ahead of the torso even when cast and lunge overlap.
    swing.copy(right.quaternion).multiply(wrist.parent!.quaternion).invert().multiply(sweep);
    wrist.quaternion.copy(rest).slerp(swing, strike);
    cape.rotation.x = 0.044 + 0.037 * wind + 0.23 * step + 0.21 * strike + 0.43 * blink;
    cape.rotation.y = 0.054 * breath - 0.14 * strike;
    tails.rotation.x = 0.112 * wind + 0.27 * cast + 0.46 * blink;
    tails.rotation.y = 0.086 * breath - 0.34 * step - 0.34 * strike;
    if (malice !== undefined) charge = malice;
    const energy = Math.min(1, Math.max(charge, cast, strike, blink));
    mark.visible = energy > 0;
    mark.scale.setScalar(0.5 + 0.54 * energy + 0.06 * wind);
    for (const rune of runes) {
      rune.visible = energy > 0;
      // The channel bends cubically, so its lateral offset grows with the cube of its length.
      if (rune.visible) rune.scale.set(0.2 + 0.8 * energy ** 3, energy, 1);
    }
  };
}

export function rogue(color: string, accent: string): ModelSpec {
  const root = new THREE.Group();
  const body = node(root, 'doublet', [0, 0.515, -0.045], [0.155, 0.16, 0]);
  mirrored((s) => {
    leg(root, s);
    arm(body, s, color);
  });
  belt(root, color);
  doublet(body, color);
  maskedHead(body, color, accent);
  anchor(root, ANCHOR_HEAD, [0, HEIGHT, 0]);
  return { root, height: HEIGHT, radius: 0.36, bindPose };
}
