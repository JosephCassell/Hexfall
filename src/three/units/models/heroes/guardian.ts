/** Guardian of the north star. Local +Z faces the enemy. */
import * as THREE from 'three';
import { STANCE_ORDER, getStance } from '../../../../engine/data/stances';
import { anchor, ANCHOR_HAND, ANCHOR_HEAD, geo, glow, group, mirrored, node, part, type ModelSpec, type Vec3 } from '../kit';
import type { ModelPose } from '../types';
import { cloth, hardware, panel, piping, type Pattern } from './surfaces';

const GOLD = '#ffc467';
const SILVER = '#d7ebff';
const STEEL = '#738eb6';
const DARK = '#233556';
const INK = '#10182c';
const BLUE = '#1645aa';
const HEIGHT = 1.52;
const TAU = Math.PI * 2;

function trim(p: THREE.Group, y: number, r: number, depth = 1, tint = GOLD) {
  hardware(p, geo.torus(r, 0.007, TAU, 24, 5), tint, [0, y, 0], [Math.PI / 2, 0, 0], [1, depth, 1]);
}

function star(p: THREE.Group, pos: Vec3, size: number) {
  const badge = group(p, pos);
  const points = Array.from({ length: 16 }, (_, i): [number, number] => {
    const a = i * TAU / 16;
    const r = size * (i % 2 ? 0.28 : i % 4 ? 0.57 : 1);
    return [r * Math.sin(a), r * Math.cos(a) * 1.28];
  });
  hardware(badge, geo.slab(points, 0.009, 0.002), GOLD);
  hardware(badge, geo.sphere(1), DARK, [0, 0, 0.009], undefined, [size * 0.27, size * 0.27, 0.012]);
  return badge;
}

function leg(root: THREE.Group, side: number) {
  const boot = group(root, [side * 0.145, 0, side * 0.094], [0, side * 0.23, side * 0.08]);
  const foot = group(boot, [0, 0, 0], [0, 0, -side * 0.08]);
  hardware(foot, geo.lathe([[0, 0], [0.082, 0], [0.082, 0.025], [0.071, 0.066], [0, 0.067]]),
    INK, [0, 0, 0.045], undefined, [1, 1, 1.78]);
  for (let i = 0; i < 3; i++) {
    hardware(foot, geo.dome(1), i === 1 ? STEEL : SILVER, [0, 0.026 + i * 0.016, 0.119 - i * 0.052],
      [0.18, 0, 0], [0.078, 0.059 + i * 0.01, 0.076]);
  }
  hardware(boot, geo.lathe([[0.068, 0.08], [0.061, 0.14], [0.085, 0.248], [0.072, 0.307]]), STEEL);
  trim(boot, 0.127, 0.064);
  trim(boot, 0.249, 0.085);
  hardware(boot, geo.sphere(1), DARK, [0, 0.394, -side * 0.04], [side * -0.42, 0, 0], [0.086, 0.17, 0.087]);
  hardware(boot, geo.sphere(1), SILVER, [0, 0.297, 0.035], undefined, [0.091, 0.084, 0.075]);
  hardware(boot, geo.slab([[0, 0.072], [0.042, 0.025], [0, -0.068], [-0.042, 0.025]], 0.01), GOLD, [0, 0.296, 0.106]);
}

function mantle(body: THREE.Group, color: string) {
  const cape = node(body, 'mantle', [0, 0.414, -0.116]);
  const folds: Pattern = (u, v) => {
    const x = 2 * u - 1;
    return [x * (0.278 + 0.18 * v), -v * (0.79 - 0.126 * x * x + 0.022 * Math.cos(4 * Math.PI * x)),
      -0.103 - 0.252 * v + 0.168 * x * x + (0.026 + v * 0.029) * Math.cos(5 * Math.PI * x)];
  };
  panel(cape, folds, 50, 16, BLUE, (u, v) => 0.92 + 0.46 * Math.cos(10 * Math.PI * u) - 0.27 * v);
  for (const v of [0.91, 0.98]) piping(cape, t => folds(t, v), GOLD, 0.006, 48);
  mirrored(s => {
    piping(cape, t => folds((s + 1) / 2, t), GOLD, 0.008);
    for (let i = 0; i < 3; i++) {
      piping(cape, t => folds(0.5 + s * t * (0.38 - i * 0.082), 0.56 + i * 0.064 - 0.256 * t), color, 0.011, 24);
    }
  });
  // Follow the pleats so the embroidery stays on the outside of the mantle.
  const embroidery: Pattern = (u, v) => {
    const span = 0.021 + 0.132 * (1 - Math.abs(2 * v - 1)) ** 4;
    const [x, y, z] = folds(0.5 + (u * 2 - 1) * span, 0.157 + 0.429 * v);
    return [x, y, z - 0.006];
  };
  panel(cape, embroidery, 16, 24, GOLD, u => 0.8 + u * 0.4, true);
}

function helm(body: THREE.Group, color: string, accent: string) {
  const head = node(body, 'helm', [0, 0.615, 0.025]);
  hardware(head, geo.lathe([[0, -0.161], [0.125, -0.138], [0.162, -0.038], [0.16, 0.058],
    [0.126, 0.132], [0.068, 0.167], [0, 0.18]], 24), DARK);
  hardware(head, geo.lathe([[0.17, 0.021], [0.17, 0.071], [0.134, 0.142], [0.067, 0.18], [0, 0.184]], 24), SILVER);
  trim(head, 0.058, 0.172);
  // Wrap the chevron visor and fluted bevor around the face.
  const mask: Pattern = (u, v) => {
    const a = (u - 0.5) * 2.96;
    const ridge = Math.exp(-5 * Math.abs(a));
    return [(0.171 - v * 0.036) * Math.sin(a), -0.039 - 0.117 * v + 0.046 * Math.abs(a),
      (0.18 - 0.029 * v) * Math.cos(a) + 0.036 * ridge];
  };
  panel(head, mask, 32, 6, SILVER, u => 0.8 + 0.19 * Math.cos(32 * Math.PI * u), true);
  piping(head, t => mask(t, 1), GOLD, 0.007);
  mirrored(s => {
    const eye = group(head, [s * 0.072, 0.003, 0.155], [0, s * 0.46, s * 0.22]);
    hardware(eye, geo.box(0.144, 0.053, 0.024), INK);
    part(eye, geo.box(0.102, 0.013, 0.009), glow(accent, 1.6), [0, 0, 0.014]);
    hardware(eye, geo.box(0.157, 0.016, 0.044), GOLD, [0, 0.031, 0]);
    for (let i = 0; i < 3; i++) {
      piping(head, t => mask(0.5 + s * (0.067 + i * 0.053), 0.18 + t * 0.56), DARK, 0.006);
      hardware(head, geo.slab([[-0.03, 0], [0.019, -0.015], [0.057, 0.153], [-0.014, 0.078]], 0.014, 0.003),
        i === 0 ? GOLD : SILVER, [s * (0.16 + i * 0.006), 0.001, -i * 0.036], [0, s * 1.32, -s * (0.29 + i * 0.25)]);
    }
  });
  hardware(head, geo.slab([[0, 0.145], [0.026, 0.044], [0, -0.126], [-0.026, 0.044]], 0.022, 0.004), GOLD, [0, 0.012, 0.182], [-0.24, 0, 0]);
  const crest = node(head, 'crest', [0, 0.155, 0.054]);
  for (let i = -2; i <= 2; i++) {
    const feather: Pattern = (u, t) => {
      const a = u * TAU;
      const width = (1 - t ** 3) * (0.6 + 0.4 * Math.sin(t * Math.PI));
      return [i * 0.021 * (1 + 0.46 * t) + 0.016 * width * Math.cos(a),
        0.177 * Math.sin(t * 3.62) + 0.052 * width * Math.sin(a) - 0.012 * i * i,
        -0.46 * t + 0.072 * width * Math.sin(a) * (1 - t)];
    };
    panel(crest, feather, 10, 26, i % 2 ? BLUE : color, u => 0.78 + 0.22 * Math.sin(u * TAU));
  }
}

function shield(arm: THREE.Group) {
  const face = node(arm, 'shield', [0.042, -0.225, 0.331], [-0.13, 0.31, 0]);
  const profile = [[0, 0.427], [0.235, 0.326], [0.254, 0.246], [0.209, -0.222],
    [0, -0.428], [-0.209, -0.222], [-0.254, 0.246], [-0.235, 0.326]] as const;
  for (const [scale, z, tint] of [[1, 0, DARK], [0.98, 0.025, GOLD], [0.89, 0.044, STEEL], [0.84, 0.057, BLUE]] as const) {
    hardware(face, geo.slab(profile, 0.021, 0.005), tint, [0, 0, z], undefined, [scale, scale, 1]);
  }
  mirrored(s => {
    for (let i = 0; i < 3; i++) {
      const wing = group(face, [0, 0.064 - 0.069 * i, 0.076]);
      hardware(wing, geo.slab([[s * 0.02, 0], [s * (0.183 - i * 0.018), 0.128],
        [s * (0.171 - i * 0.018), 0.071], [s * 0.02, -0.043]], 0.009, 0.002), i === 0 ? GOLD : SILVER);
    }
    for (const y of [-0.2, 0.276]) hardware(face, geo.sphere(0.014, 8, 6), SILVER, [s * (y > 0 ? 0.212 : 0.185), y, 0.043]);
  });
  hardware(face, geo.torus(0.107, 0.009, TAU, 32, 6), GOLD, [0, 0, 0.094]);
  const badge = star(face, [0, 0, 0.108], 0.167);
  for (const id of STANCE_ORDER) {
    const gem = node(badge, 'sigil:' + id, [0, 0, 0.023]);
    part(gem, geo.sphere(1, 8, 6), glow(getStance(id).color, 0.84), undefined, undefined, [0.035, 0.043, 0.021]);
    gem.visible = id === 'sentinel';
  }
}

function sword(arm: THREE.Group, accent: string) {
  const hilt = node(arm, 'weapon', [-0.042, -0.225, 0.235], [0.42, 0, 0.19]);
  hardware(hilt, geo.cyl(0.023, 0.024, 0.244, 10), INK);
  hardware(hilt, geo.sphere(0.04, 10, 8), GOLD, [0, -0.134, 0]);
  hardware(hilt, geo.slab([[-0.143, 0.057], [-0.118, 0], [0, -0.031], [0.118, 0], [0.143, 0.057],
    [0.079, 0.024], [0, 0.043], [-0.079, 0.024]], 0.039, 0.005), GOLD, [0, 0.101, 0]);
  hardware(hilt, geo.slab([[-0.049, 0], [-0.037, 0.566], [0, 0.692], [0.037, 0.566], [0.049, 0]], 0.019, 0.005),
    SILVER, [0, 0.127, 0]);
  mirrored(s => {
    hardware(hilt, geo.slab([[-0.024, 0], [0, 0.574], [0.024, 0]], 0.004, 0.001), STEEL, [0, 0.143, s * 0.016]);
    part(hilt, geo.box(0.007, 0.374, 0.003), glow(accent, 0.7), [0, 0.34, s * 0.021]);
  });
  star(hilt, [0, 0.11, 0.033], 0.057);
  anchor(hilt, ANCHOR_HAND, [0, 0.48, 0]);
}

function armouredArm(body: THREE.Group, s: number) {
  const shoulder = group(body, [s * 0.295, 0.364, 0], [0, 0, -s * 0.38]);
  for (let i = 0; i < 3; i++) {
    const r = 0.19 - 0.012 * i;
    const y = 0.022 - 0.063 * i;
    hardware(shoulder, geo.dome(1), [SILVER, STEEL, DARK][i], [0, y, 0], undefined, [r, 0.131, r]);
    trim(shoulder, y, r);
  }
  const arm = node(body, s > 0 ? 'guard' : 'swing', [s * 0.334, 0.348, 0]);
  hardware(arm, geo.cyl(0.08, 0.068, 0.233, 14), DARK, [0, -0.121, 0]);
  hardware(arm, geo.sphere(0.084), STEEL, [0, -0.225, 0]);
  const sleeve = group(arm, [0, -0.225, 0], [Math.PI / 2, 0, -s * 0.17]);
  hardware(sleeve, geo.cyl(0.063, 0.087, 0.185, 16), STEEL, [0, 0.109, 0]);
  trim(sleeve, 0.041, 0.084);
  trim(sleeve, 0.186, 0.068);
  hardware(sleeve, geo.sphere(0.069), DARK, [0, 0.237, 0]);
  for (let i = 0; i < 4; i++) hardware(sleeve, geo.box(0.085, 0.051, 0.023), SILVER, [0, 0.269, i * 0.026 - 0.039]);
  if (s > 0) shield(arm);
  else sword(arm, '#bcf4ff');
}

function bindPose(root: THREE.Group) {
  const joint = (name: string) => root.getObjectByName(name)!;
  const body = joint('cuirass');
  const head = joint('helm');
  const crest = joint('crest');
  const cape = joint('mantle');
  const left = joint('guard');
  const right = joint('swing');
  const face = joint('shield');
  const blade = joint('weapon');
  const gems = STANCE_ORDER.map(id => ({ id, gem: joint('sigil:' + id) }));
  return ({ time, dt, step = 0, strike, cast, stance = 'sentinel' }: ModelPose) => {
    const brace = Number(stance === 'bastion');
    const attack = Number(stance === 'vanguard');
    const wind = Math.sin(time * 2.36);
    const ease = 1 - Math.exp(-14 * dt);
    body.rotation.y += (-0.14 - 0.29 * brace + 0.38 * attack + 0.47 * strike - body.rotation.y) * ease;
    body.rotation.x = 0.037 + 0.016 * wind + 0.11 * step + 0.093 * strike;
    head.rotation.y = -body.rotation.y * 0.93 + 0.063 * Math.sin(time);
    head.rotation.x = -body.rotation.x - 0.117;
    crest.rotation.x = 0.065 * wind + 0.18 * step;
    cape.rotation.x = 0.043 * wind + 0.28 * step + 0.19 * strike;
    cape.rotation.y = 0.055 * Math.cos(time * 1.63);
    left.rotation.x += (-0.36 * brace - 0.42 * cast + 0.16 * attack - left.rotation.x) * ease;
    face.rotation.x = -0.14 - left.rotation.x;
    face.rotation.y = 0.23 - body.rotation.y;
    right.rotation.x = -0.22 * attack - 0.99 * strike + 0.028 * wind;
    blade.rotation.x = 0.42 + 0.49 * attack * (1 - strike) + 1.12 * strike - right.rotation.x;
    for (const { id, gem } of gems) {
      gem.visible = id === stance;
      gem.scale.setScalar(1 + 0.07 * wind + 0.32 * cast);
    }
  };
}

export function guardian(color: string, accent: string): ModelSpec {
  const root = new THREE.Group();
  const body = node(root, 'cuirass', [0, 0.51, 0], [0, -0.14, 0]);
  mirrored(s => {
    leg(root, s);
    armouredArm(body, s);
  });
  for (let i = 0; i < 3; i++) {
    const r = 0.233 + 0.021 * i;
    hardware(root, geo.cyl(r - 0.033, r, 0.098, 20), i === 0 ? STEEL : DARK, [0, 0.493 - i * 0.064, 0], undefined, [1, 1, 0.79]);
    trim(root, 0.446 - i * 0.064, r, 0.79);
  }
  const tabard = group(root, [0, 0.496, 0.202], [-0.19, 0, 0]);
  hardware(tabard, geo.slab([[-0.098, 0], [0.098, 0], [0.08, -0.242], [0, -0.308], [-0.08, -0.242]], 0.01), GOLD);
  cloth(tabard, geo.slab([[-0.089, 0], [0.089, 0], [0.07, -0.235], [0, -0.291], [-0.07, -0.235]], 0.01), BLUE, [0, 0, 0.013]);
  star(tabard, [0, -0.164, 0.03], 0.052);
  hardware(body, geo.lathe([[0.192, -0.038], [0.216, 0.123], [0.284, 0.275], [0.254, 0.37], [0.138, 0.449], [0, 0.452]], 24),
    STEEL, undefined, undefined, [1, 1, 0.8]);
  for (let i = 0; i < 3; i++) {
    const rib: Pattern = (u, v) => {
      const a = (u - 0.5) * 2.85;
      const r = 0.294 - i * 0.026 - v * 0.013;
      return [r * Math.sin(a), 0.332 - 0.067 * i - 0.087 * v - 0.081 * Math.cos(a) ** 4, r * 0.845 * Math.cos(a)];
    };
    panel(body, rib, 28, 4, i ? STEEL : SILVER, u => 0.83 + 0.22 * Math.cos(12 * u), true);
    piping(body, t => rib(t, 1), GOLD, 0.006);
  }
  hardware(body, geo.cyl(0.225, 0.226, 0.069, 24), INK, undefined, undefined, [1, 1, 0.86]);
  trim(body, 0.034, 0.226, 0.86);
  trim(body, -0.034, 0.226, 0.86);
  hardware(body, geo.box(0.118, 0.073, 0.049), GOLD, [0, 0, 0.205]);
  cloth(body, geo.torus(0.178, 0.058, TAU, 24), BLUE, [0, 0.417, 0], [Math.PI / 2, 0, 0]);
  star(body, [0, 0.324, 0.251], 0.089);
  mantle(body, color);
  helm(body, color, accent);
  anchor(root, ANCHOR_HEAD, [0, HEIGHT, 0]);
  return { root, height: HEIGHT, radius: 0.42, bindPose };
}
