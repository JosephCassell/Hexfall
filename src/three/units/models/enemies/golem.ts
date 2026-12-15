import * as THREE from 'three';
import { anchor, ANCHOR_HAND, ANCHOR_HEAD, geo, glow, type Vec3, group, mirrored, node, part, type ModelSpec } from '../kit';
import type { ModelPose } from '../types';
import { hardware } from '../heroes/surfaces';
import { ivory } from './colossusBone';
import { TAU } from './relics';
const granite = '#414359',
  basalt = '#242634',
  sand = '#ad9474',
  brass = '#d39547',
  energy = '#21c6ff';

/** Chamfered masonry shared by the foundation, the shoulders and the knuckles. */
function block(parent: THREE.Group, pos: Vec3, size: Vec3, tint: string, rot?: Vec3) {
  const [w, h, d] = size;
  const b = Math.min(w, h, d) * 0.107,
    x = w / 2 - b,
    y = h / 2 - b,
    c = Math.min(x, y) * 0.41;
  // Tint a private copy so blocks of every hue can merge into one mineral surface.
  const stone = geo
    .slab(
      [
        [-x + c, -y],
        [x - c, -y],
        [x, -y + c],
        [x, y - c],
        [x - c, y],
        [-x + c, y],
        [-x, y - c],
        [-x, -y + c],
      ],
      d - 2 * b,
      b,
    )
    .clone();
  const color = new THREE.Color(tint);
  const { position, uv } = stone.attributes;
  const paint = new THREE.BufferAttribute(new Float32Array(position.count * 3), 3);
  for (let i = 0; i < position.count; i++) {
    const light = 1.09 + (0.24 * position.getY(i)) / h;
    paint.setXYZ(i, color.r * light, color.g * light, color.b * light);
    uv.setXY(i, uv.getX(i) * 2.6, uv.getY(i) * 2.6);
  }
  stone.setAttribute('color', paint);
  part(parent, stone, ivory(), pos, rot);
}

function glyph(parent: THREE.Group, pos: Vec3, scale: number) {
  const g = group(parent, pos);
  g.scale.setScalar(scale);
  const lit = glow(energy, 1.65);
  part(g, geo.torus(0.074, 0.012, TAU, 4, 5), lit);
  mirrored((s) => {
    part(g, geo.box(0.013, 0.082, 0.014), lit, [0, s * 0.093, 0]);
    part(g, geo.box(0.049, 0.013, 0.014), lit, [s * 0.093, 0, 0]);
  });
}

function carapace(body: THREE.Group, color: string) {
  block(body, [0, 0.216, 0], [0.573, 0.472, 0.411], granite);
  block(body, [0, 0.25, 0.147], [0.649, 0.317, 0.196], color);
  block(body, [0, 0.012, 0.004], [0.491, 0.163, 0.417], basalt);
  for (let i = 0; i < 3; i++) block(body, [0, 0.078 * i - 0.018, 0.184], [0.37 + i * 0.069, 0.068, 0.102], sand);
  mirrored((s) => {
    const rib = group(body, [s * 0.201, 0.272, 0.242], [0, s * 0.215, s * 0.512]);
    block(rib, [0, 0, 0], [0.258, 0.268, 0.11], sand);
    block(rib, [0, 0, 0.052], [0.188, 0.23, 0.039], granite);
    block(rib, [0, 0, 0.069], [0.148, 0.195, 0.037], color);
    for (const j of [-1, 1]) hardware(rib, geo.octa(0.024), brass, [0, j * 0.064, 0.087]);
  });
  const crest = group(body, [0, 0.218, 0.312]);
  block(crest, [0, 0, 0], [0.238, 0.238, 0.089], basalt, [0, 0, Math.PI / 4]);
  hardware(crest, geo.torus(0.152, 0.014, TAU, 4), brass, [0, 0, 0.043]);
  glyph(crest, [0, 0, 0.058], 0.963);
  const back = group(body, [0, 0.233, -0.228], [0, Math.PI, 0]);
  hardware(back, geo.cyl(0.229, 0.229, 0.097, 10), basalt, undefined, [Math.PI / 2, 0, 0]);
  hardware(back, geo.torus(0.151, 0.024, TAU, 10), brass, [0, 0, 0.063]);
  for (let i = 0; i < 8; i++) {
    const spoke = group(back, undefined, [0, 0, (i * TAU) / 8]);
    block(spoke, [0, 0.212, 0.059], [0.114, 0.098, 0.096], i % 2 ? color : sand);
  }
  const core = node(back, 'exposedCore', [0, 0, 0.074]);
  part(core, geo.octa(0.121), glow(energy, 1.84), undefined, undefined, [0.857, 1.11, 0.903]);
  hardware(core, geo.torus(0.118, 0.012, TAU, 4), granite, [0, 0, 0.054]);
  const head = node(body, 'monolith', [0, 0.527, 0.088]);
  block(head, [0, 0, 0], [0.308, 0.283, 0.282], basalt);
  block(head, [0, 0.088, 0.008], [0.336, 0.124, 0.321], sand);
  block(head, [0, -0.084, 0.019], [0.283, 0.119, 0.293], color);
  part(head, geo.box(0.224, 0.039, 0.025), glow(energy, 1.72), [0, 0.001, 0.14]);
  hardware(head, geo.octa(0.063), brass, [0, 0.075, 0.177], undefined, [0.787, 1.26, 0.341]);
  mirrored((s) => block(head, [s * 0.119, -0.043, 0.148], [0.059, 0.143, 0.084], granite, [0, 0, s * 0.145]));
  for (let i = -1; i <= 1; i++) block(head, [i * 0.045, -0.092, 0.168], [0.023, 0.085, 0.018], basalt);
}

export function golem(color: string): ModelSpec {
  const root = new THREE.Group(),
    body = node(root, 'construct', [0, 0.534, 0]);
  carapace(body, color);
  mirrored((s) => {
    const leg = group(root, [s * 0.194, 0, 0]);
    block(leg, [0, 0.089, 0.056], [0.291, 0.178, 0.396], granite);
    block(leg, [0, 0.376, 0], [0.211, 0.396, 0.258], basalt);
    for (let i = -1; i <= 1; i++) block(leg, [0.084 * i, 0.063, 0.221], [0.077, 0.115, 0.128], color);
    block(leg, [0, 0.239, 0], [0.264, 0.164, 0.306], color);
    block(leg, [0, 0.352, 0.116], [0.216, 0.193, 0.121], sand);
    block(leg, [0, 0.352, 0.18], [0.148, 0.145, 0.029], granite);
    glyph(leg, [0, 0.352, 0.204], 0.492);
    const pad = group(body, [s * 0.412, 0.406, 0], [0, 0, -s * 0.218]);
    block(pad, [0, 0, 0], [0.361, 0.302, 0.476], granite);
    block(pad, [0, 0.089, 0], [0.39, 0.197, 0.494], color);
    block(pad, [0, 0.176, 0], [0.312, 0.089, 0.412], sand);
    block(pad, [0, 0.047, 0.237], [0.252, 0.179, 0.066], basalt);
    glyph(pad, [0, 0.047, 0.281], 0.607);
    hardware(pad, geo.cyl(0.109, 0.109, 0.032, 8), brass, [0, 0.225, 0]);
    part(pad, geo.octa(0.089), glow(energy, 1.65), [0, 0.242, 0], undefined, [1, 0.561, 1]);
    const arm = node(body, s === -1 ? 'weapon' : 'counterweight', [s * 0.443, 0.331, 0]);
    block(arm, [0, -0.152, 0], [0.212, 0.282, 0.231], basalt);
    const fore = group(arm, [0, -0.245, 0], [-0.286, 0, 0]);
    block(fore, [0, -0.128, 0], [0.284, 0.278, 0.314], color);
    for (const y of [-0.021, -0.236]) block(fore, [0, y, 0], [0.308, 0.068, 0.348], granite);
    block(fore, [0, -0.126, 0.151], [0.157, 0.148, 0.046], basalt);
    glyph(fore, [0, -0.126, 0.179], 0.489);
    block(fore, [0, -0.359, 0.031], [0.293, 0.232, 0.285], granite);
    for (let i = -1; i <= 1; i++) block(fore, [i * 0.094, -0.399, 0.135], [0.091, 0.176, 0.133], sand);
    block(fore, [-s * 0.134, -0.314, 0.102], [0.113, 0.149, 0.181], color);
    if (s === -1) anchor(fore, ANCHOR_HAND, [0, -0.471, 0.131]);
  });
  anchor(root, ANCHOR_HEAD, [0, 1.302, 0]);
  return { root, height: 1.302, radius: 0.53, bindPose };
}
function bindPose(root: THREE.Group) {
  const find = (n: string) => root.getObjectByName(n)!;
  const body = find('construct'),
    arm = find('weapon'),
    other = find('counterweight'),
    core = find('exposedCore'),
    head = find('monolith');
  const pose = ({ time, cast, strike, step = 0, bloodied }: ModelPose) => {
    const wind = cast * (1 - strike),
      pulse = Math.sin(time * (bloodied ? 5 : 2.6));
    body.rotation.set(0.023 - 0.144 * wind + 0.183 * strike, -0.266 * wind + 0.248 * strike, 0.034 * step * Math.sin(time * 9));
    body.position.y = 0.534 + 0.008 * pulse - 0.032 * strike;
    head.rotation.y = -body.rotation.y + 0.091 * Math.sin(time * 1.22);
    core.rotation.z = time * 0.86 + 0.66 * cast;
    core.scale.setScalar(1 + 0.067 * pulse + 0.134 * cast);
    arm.rotation.set(-0.138 - 2.21 * wind - 1.29 * strike, 0.209 * strike, -0.183 - 0.246 * wind + 0.536 * strike);
    other.rotation.x = -0.196 + 0.053 * pulse - 0.236 * wind + 0.476 * strike;
  };
  pose({ time: 0, dt: 0, cast: 0, strike: 0, windingUp: false, bloodied: false });
  return pose;
}
