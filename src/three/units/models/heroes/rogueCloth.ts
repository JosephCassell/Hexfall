/** Pattern pieces for the Rogue. Colours and fold shadows are baked into the template. */
import * as THREE from 'three';
import { cloth, hardware, panel, piping, type Pattern } from './surfaces';
import { geo, glow, group, mirrored, node, part } from '../kit';

export const INK = '#181827';
export const SLATE = '#393950';
export const OXBLOOD = '#86132f';
export const HIDE = '#513032';
export const GILT = '#d89955';
export const STEEL = '#545a78';
const TAU = Math.PI * 2;

/** Loft a continuous cowl from the peaked opening, over the scalp and down to the nape. */
function hood(head: THREE.Group, color: string) {
  const aperture = new THREE.CatmullRomCurve3([
    [0, 0.089, 0.166], [0.051, 0.068, 0.148], [0.086, 0.024, 0.104],
    [0.102, -0.046, 0.085], [0.128, -0.141, 0.078], [0.064, -0.168, 0.065],
    [0, -0.17, 0.07], [-0.064, -0.168, 0.065], [-0.128, -0.141, 0.078],
    [-0.102, -0.046, 0.085], [-0.086, 0.024, 0.104], [-0.051, 0.068, 0.148],
  ].map(([x, y, z]) => new THREE.Vector3(x, y, z)), true);
  const shell: Pattern = (u, v) => {
    const lip = aperture.getPoint(u);
    const a = u * TAU;
    const t = 1 - (1 - v) ** 3;
    const close = Math.sqrt(1 - v ** 2.7);
    const crease = 0.009 * Math.cos(8 * a + v * 4) + 0.005 * Math.sin(13 * a - v * 3);
    const x = THREE.MathUtils.lerp(lip.x, (0.164 + crease) * Math.sin(a), t);
    const y = THREE.MathUtils.lerp(lip.y, (0.187 + crease) * Math.cos(a), t);
    return [
      x * close + v ** 3 * 0.026,
      y * close + 0.024 * Math.sin(Math.PI * v) + 0.031 * Math.max(0, Math.cos(a)) ** 12 * Math.sin(v * Math.PI),
      lip.z * (1 - v) - 0.165 * v - 0.026 * t,
    ];
  };
  panel(head, shell, 60, 26, '#414159', (u, v) =>
    (0.83 + 0.24 * Math.cos(8 * u * TAU + v * 4)) * (0.67 + 0.33 * Math.cos(TAU * u)) * (0.73 + 0.43 * Math.sin(v * Math.PI)));
  panel(head, (u, v) => {
    const [x, y, z] = shell(u, 0);
    return [x * (1 - v * 0.085), y - 0.012 * v, z - 0.036 * v];
  }, 48, 3, OXBLOOD, (_, v) => 1.6 - v);
  const brim = (t: number) => (t * 0.66 + 0.67) % 1;
  piping(head, (t) => shell(brim(t), 0), GILT, 0.004, 44);
  piping(head, (t) => shell(brim(t), 0.044), color, 0.003, 44);
  mirrored((s) => {
    piping(head, (t) => shell(0.5 + s * (0.29 + 0.15 * t), 0.05 + 0.89 * t), '#876b65', 0.003);
    piping(head, (t) => shell(0.5 + s * (0.265 + 0.116 * t), 0.06 + 0.86 * t), INK, 0.005);
    panel(head, (u, v) => {
      const [x, y, z] = shell(0.5 + s * (0.43 - 0.142 * u), 0.054 + u * (0.4 - 0.25 * v));
      return [x - 0.002 * s, y + 0.002, z];
    }, 16, 4, '#78233e', (u, v) => 0.67 + 0.27 * Math.sin(7 * u + 4 * v));
  });
  // Inset lozenge at the centre of the brow.
  hardware(head, geo.octa(1), GILT, [0, 0.102, 0.152], [-0.87, 0, 0], [0.02, 0.054, 0.009]);
  hardware(head, geo.octa(1), color, [0, 0.11, 0.158], [-0.87, 0, 0], [0.01, 0.029, 0.006]);
}

export function maskedHead(body: THREE.Group, color: string, accent: string) {
  const head = node(body, 'cowl', [0, 0.484, 0.036], [-0.28, -0.16, 0]);
  head.scale.setScalar(0.95);
  cloth(head, geo.sphere(1, 24, 16), '#100c19', [0, -0.005, -0.005], undefined, [0.121, 0.135, 0.126]);
  mirrored((s) => {
    // An inset almond under a heavy brow; keep the lower edge clear of the mask.
    const socket = group(head, [0.048 * s, 0.017, 0.104], [0, s * 0.43, s * 0.23]);
    cloth(socket, geo.sphere(1, 12, 8), '#653333', undefined, undefined, [0.049, 0.025, 0.011]);
    cloth(socket, geo.sphere(1, 12, 8), INK, [0, 0, 0.006], undefined, [0.04, 0.015, 0.008]);
    hardware(socket, geo.slab([[-s * 0.029, 0], [s * 0.008, 0.01], [s * 0.034, 0.008], [s * 0.016, -0.005], [0, -0.008]], 0.002, 0.001),
      '#e38281', [0, 0, 0.015]);
    part(socket, geo.sphere(1, 12, 8), glow(color, 2), [0, 0, 0.017], undefined, [0.015, 0.008, 0.003]);
    part(socket, geo.sphere(0.0045, 8, 6), glow(accent, 2.1), [0, 0.002, 0.02]);
    cloth(socket, geo.sphere(1, 12, 8), '#100d19', [0, 0.02, 0.011], [0, 0, s * 0.05], [0.053, 0.013, 0.012]);
  });
  const mask: Pattern = (u, v) => {
    const a = (u - 0.5) * 3.2;
    const crest = Math.exp(-Math.abs(a) * 3.3);
    const r = 0.123 - 0.025 * v + (0.03 - 0.028 * v) * crest;
    return [r * Math.sin(a), -0.02 + crest * 0.026 * (1 - v) - v * 0.122 - 0.019 * v * Math.cos(a), r * Math.cos(a) + 0.004];
  };
  panel(head, mask, 28, 10, '#700e28', (u, v) => 1.45 - v + 0.22 * Math.sin(22 * v + u * 7));
  for (let i = 0; i < 3; i++) {
    panel(head, (u, v) => {
      const [x, y, z] = mask(u, 0.13 + 0.23 * i + 0.26 * v + 0.19 * Math.sin(u * 4 + 0.55 * i));
      return [x, y, z + 0.003 + Math.sin(v * Math.PI) * 0.008];
    }, 26, 4, '#ad183a', (_, v) => 0.24 + 0.78 * Math.sin(v * Math.PI));
  }
  hood(head, color);
}

/** A gathered mantle, edge binding and a winged insignia stitched across its folds. */
export function mantle(body: THREE.Group, color: string) {
  const cape = node(body, 'mantle', [0, 0.357, -0.07]);
  const drape: Pattern = (u, v) => {
    const a = 2 * u - 1;
    const pleat = Math.cos(4 * Math.PI * a + 0.95 * v);
    const split = 0.19 * Math.max(0, 1 - Math.abs(a) * 4);
    return [
      a * (0.174 + 0.148 * v) + 0.03 * Math.sin(5 * v) - 0.065 * v * v,
      -v * (0.695 - 0.131 * a * a) + (split + 0.033 * Math.cos(4 * Math.PI * a)) * v ** 4,
      -0.065 - 0.195 * v + (0.09 + 0.032 * v) * a * a + (0.011 + 0.028 * v) * pleat,
    ];
  };
  panel(cape, drape, 48, 28, '#443b5a', (u, v) => 0.66 - 0.31 * Math.cos(u * TAU * 4 + 0.95 * v) - 0.2 * v);
  panel(cape, (u, v) => {
    const [x, y, z] = drape(u, 0.93 + v * 0.07);
    return [x, y, z - 0.003];
  }, 48, 3, OXBLOOD, (_, v) => 1 - v * 0.45);
  piping(cape, (u) => drape(u, 0.923), GILT, 0.003, 96);
  mirrored((s) => {
    piping(cape, (v) => drape(s === 1 ? 1 : 0, v), color, 0.005);
    for (let i = 0; i < 3; i++) {
      panel(cape, (u, v) => {
        const [x, y, z] = drape(0.5 + s * (0.041 + u * (0.296 - i * 0.071)), 0.244 + i * 0.079 - u * u * 0.11 + (1 - u) * 0.046 * v);
        return [x, y, z - 0.006];
      }, 16, 2, i === 0 ? GILT : color, (u) => 0.55 + u, true);
    }
  });
  const [x, y, z] = drape(0.5, 0.321);
  hardware(cape, geo.octa(1), GILT, [x, y, z - 0.017], [0.22, 0, 0], [0.029, 0.089, 0.014]);
  hardware(cape, geo.octa(1), OXBLOOD, [x, y, z - 0.026], [0.22, 0, 0], [0.017, 0.055, 0.013]);
  const mark = node(cape, 'malice', [x, y, z - 0.033], [0.22, 0, 0]);
  mark.visible = false;
  part(mark, geo.octa(1), glow(color, 2), [0, 0, 0], undefined, [0.015, 0.052, 0.01]);

  // The scarf lifts clear of the shoulders and streams to one side of the cloak.
  const scarf = node(body, 'streamers', [-0.067, 0.383, -0.114]);
  for (let i = 0; i < 2; i++) {
    const tail: Pattern = (u, v) => {
      const w = (u - 0.5) * (1 - v * 0.45);
      return [
        -v * (0.454 - i * 0.133) + 0.036 * Math.sin(v * 5) + w * 0.044,
        0.076 * Math.sin(v * 7 + i * 0.27) - (0.11 + 0.22 * i) * v + w * 0.116 + Math.abs(w) * 0.16 * v ** 5,
        -0.37 * v - 0.055 * Math.sin(v * 4) - w * Math.cos(v * 6) * 0.071,
      ];
    };
    panel(scarf, tail, 8, 26, i ? OXBLOOD : color, (u, v) => 0.66 + 0.22 * Math.sin(v * 11 + u * 4));
    piping(scarf, (t) => tail(1, t), GILT, 0.0025);
  }
}
