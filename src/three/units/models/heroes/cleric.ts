/** Sun priest in pleated vestments with an illuminated book and a rotating aureole. */
import * as THREE from 'three';
import { anchor, ANCHOR_HAND, ANCHOR_HEAD, geo, glow, group, mirrored, node, part, type ModelSpec } from '../kit';
import type { ModelPose } from '../types';
import { cloth, hardware, panel, piping, type Pattern } from './surfaces';

const IVORY = '#fff6dd';
const PEARL = '#c8c6df';
const GOLD = '#ffca63';
const BRONZE = '#a45a29';
const VIOLET = '#7839ad';
const INK = '#302042';
const TAU = 2 * Math.PI;
const HEIGHT = 1.4;

function sun(parent: THREE.Group, size: number) {
  const seal = group(parent);
  seal.scale.setScalar(size);
  for (let i = 0; i < 8; i++) {
    const ray = group(seal, undefined, [0, 0, i * TAU / 8]);
    hardware(ray, geo.octa(.35), GOLD, [0, .52, 0], undefined, [.53, i % 2 ? .84 : 1.55, .38]);
  }
  hardware(seal, geo.torus(.37, .095, TAU, 16), GOLD);
  cloth(seal, geo.octa(.32), VIOLET, [0, 0, .035]);
}

function vestments(root: THREE.Group, body: THREE.Group) {
  const skirt: Pattern = (u, v) => {
    const a = TAU * u;
    const r = .159 + .161 * v ** 1.55 + (.01 + .018 * v) * Math.cos(12 * a);
    return [r * Math.sin(a), .553 - .523 * v + .012 * v * Math.sin(6 * a), r * .89 * Math.cos(a) - .035 * v];
  };
  panel(root, skirt, 96, 16, IVORY, u => .84 + .21 * Math.cos(TAU * 12 * u));
  for (const v of [.91, .97]) piping(root, u => skirt(u, v), GOLD, v > .95 ? .011 : .004, 96);
  cloth(root, geo.cyl(.137, .251, .55, 28), INK, [0, .279, -.025], undefined, [1, 1, .85]);

  const stole: Pattern = (u, v) => [
    (u - .5) * (.156 + .06 * v), .518 - v * (.428 - .13 * Math.abs(u - .5)), .182 + .108 * v ** 1.65 + .011 * Math.sin(u * 9),
  ];
  panel(root, stole, 18, 14, VIOLET, u => .84 + .2 * Math.sin(9 * u));
  for (const edge of [.045, .955]) piping(root, t => stole(edge, t), GOLD, .006);
  piping(root, t => stole(t, 1), GOLD, .008);
  sun(group(root, [0, .239, .265], [.28, 0, 0]), .073);
  cloth(body, geo.lathe([[.16, -.055], [.178, .14], [.222, .253], [.13, .365], [0, .37]], 24), INK, undefined, undefined, [1, 1, .82]);
  cloth(body, geo.cyl(.188, .192, .069, 24), VIOLET, [0, .022, 0], undefined, [1, 1, .9]);
  for (const y of [-.012, .056]) hardware(body, geo.cyl(.194, .194, .012, 24), GOLD, [0, y, 0], undefined, [1, 1, .91]);
  hardware(body, geo.octa(.046), GOLD, [0, .024, .194], undefined, [1, 1.3, .5]);
  const train = node(body, 'chasuble', [0, .32, -.122]);
  mirrored(s => {
    const wing: Pattern = (u, v) => [
      s * ((u - .06) * (.233 + .134 * v) + .034 * v),
      -.73 * v + .15 * v * u * u,
      -.049 - .217 * v + .078 * u ** 2 + .022 * Math.cos(12 * u + v),
    ];
    panel(train, wing, 26, 18, VIOLET, (u, v) => .8 + .26 * Math.cos(12 * u + v));
    piping(train, t => wing(t, 1), GOLD, .009);
    piping(train, t => wing(.97, t), GOLD, .007);
    for (let i = 0; i < 3; i++) {
      piping(train, t => wing(.14 + .66 * t, .79 - i * .064 - .18 * t), i === 1 ? IVORY : GOLD, .005);
    }
    const lapel: Pattern = (u, v) => [
      s * (.095 + .124 * u) * (1 - .74 * v), .348 - v * (.195 + .058 * u), .123 + .096 * Math.sin(v * 1.76) - .034 * u * (1 - v),
    ];
    panel(body, lapel, 9, 12, IVORY, u => .97 - .2 * u);
    piping(body, t => lapel(1, t), GOLD, .009);
    piping(body, t => lapel(0, t), GOLD, .006);
    for (let i = 0; i < 3; i++) {
      const scale = 1 - i * .09;
      const shoulder = group(body, [s * (.213 + .019 * i), .295 - .036 * i, 0], [0, 0, -s * .54]);
      shoulder.scale.setScalar(scale);
      cloth(shoulder, geo.dome(.134, 16, 8), i === 1 ? VIOLET : IVORY, undefined, undefined, [1, .72, 1]);
      hardware(shoulder, geo.torus(.133, .009, TAU, 20), GOLD, undefined, [Math.PI / 2, 0, 0]);
    }
  });
  sun(group(train, [0, -.233, -.152], [.27, Math.PI, 0]), .141);
  cloth(body, geo.torus(.145, .048, TAU, 24), VIOLET, [0, .349, 0], [1.34, 0, 0], [1.2, 1, 1]);
  sun(group(body, [0, .192, .23]), .092);
}

function diadem(body: THREE.Group, color: string, accent: string) {
  const head = node(body, 'diadem', [0, .477, .031]);
  cloth(head, geo.sphere(.144, 24, 16), INK, [0, 0, .008], undefined, [.94, 1.07, 1]);
  // A pearl veil sweeps from the temples around the nape.
  const veil: Pattern = (u, v) => {
    const a = (u - .5) * 4.46;
    const r = .154 + .053 * v + .007 * Math.cos(10 * a);
    return [r * Math.sin(a), .074 - (.255 + .027 * Math.cos(a * 4)) * v, -r * Math.cos(a) - .04 * v];
  };
  panel(head, veil, 64, 14, PEARL, u => .93 + .2 * Math.cos((u - .5) * 44.6));
  for (const u of [0, 1]) piping(head, t => veil(u, t), GOLD, .007);
  cloth(head, geo.dome(.165, 28, 12), IVORY, [0, .035, 0], undefined, [1, .94, 1]);
  mirrored(s => {
    part(head, geo.sphere(.023, 12, 8), glow(accent, 1.75), [s * .052, -.009, .14], [0, s * .34, 0], [1.12, .74, .52]);
    hardware(head, geo.octa(.012), GOLD, [s * .051, -.046, .136], undefined, [.66, 1.33, .6]);
    for (let i = 0; i < 3; i++) {
      const feather = group(head, [s * .113, .025 - .029 * i, .103], [-.43, 0, -s * (.52 + i * .29)]);
      const h = .151 - .023 * i;
      hardware(feather, geo.octa(.036), GOLD, [0, h / 2, 0], undefined, [1, h / .072, .5]);
      cloth(feather, geo.octa(.027), IVORY, [0, h / 2, .009], undefined, [1, h / .064, .51]);
    }
    hardware(head, geo.octa(.036), GOLD, [s * .135, -.048, .12], undefined, [.78, 1.74, .6]);
    cloth(head, geo.octa(.024), VIOLET, [s * .135, -.048, .135], undefined, [.71, 1.62, .53]);
  });
  const band: Pattern = (u, v) => {
    const a = (u - .5) * TAU;
    return [.17 * Math.sin(a), .071 - .046 * v + .034 * Math.abs(Math.sin(a)), .17 * Math.cos(a)];
  };
  panel(head, band, 40, 4, VIOLET, () => 1);
  for (const v of [0, 1]) piping(head, t => band(t, v), GOLD, .008, 40);
  hardware(head, geo.octa(.051), GOLD, [0, .076, .169], undefined, [1, 1.62, .45]);
  cloth(head, geo.octa(.032), VIOLET, [0, .076, .186], undefined, [1, 1.6, .43]);

  const halo = node(body, 'halo', [0, .53, -.216]);
  hardware(halo, geo.torus(.257, .013, TAU, 56), GOLD);
  hardware(halo, geo.torus(.222, .006, TAU, 48), BRONZE);
  for (let i = 0; i < 16; i++) {
    const spoke = group(halo, undefined, [0, 0, i * TAU / 16]);
    hardware(spoke, geo.octa(.028), GOLD, [0, .273, 0], undefined, [.66, i % 2 ? 1.29 : 2.52, .46]);
    cloth(spoke, geo.octa(.017), VIOLET, [0, .256, .01]);
  }
  const radiance = node(halo, 'radiance');
  part(radiance, geo.torus(.249, .008, TAU, 56), glow(color, 2.1));
  for (let i = 0; i < 8; i++) {
    const ray = group(radiance, undefined, [0, 0, i * TAU / 8]);
    part(ray, geo.octa(.024), glow(accent, 1.9), [0, .303, .016], undefined, [.52, 2.18, .47]);
  }
}

function arm(body: THREE.Group, s: number) {
  const shoulder = node(body, s > 0 ? 'reader' : 'striker', [s * .229, .256, 0]);
  cloth(shoulder, geo.cyl(.078, .091, .23, 14), PEARL, [s * .033, -.104, 0], [0, 0, s * .29]);
  const elbow = group(shoulder, [s * .064, -.202, 0], [1.24, 0, 0]);
  cloth(elbow, geo.sphere(.086, 12, 9), PEARL);
  cloth(elbow, geo.cyl(.101, .076, .196, 14), IVORY, [0, .098, 0]);
  cloth(elbow, geo.cyl(.103, .098, .052, 14), VIOLET, [0, .161, 0]);
  for (const y of [.136, .192]) hardware(elbow, geo.cyl(.105, .105, .011, 14), GOLD, [0, y, 0]);
  const fist = group(elbow, [0, .239, 0], [-1.24, 0, 0]);
  cloth(fist, geo.sphere(.06, 12, 8), INK);
  for (let i = -1; i <= 1; i++) {
    cloth(fist, geo.capsule(.015, .047), VIOLET, [0, i * .027, .055], [0, 0, 1.57]);
  }
  return fist;
}

function missal(body: THREE.Group) {
  const book = node(arm(body, 1), 'missal', [0, .065, .046]);
  mirrored(s => {
    const cover = group(book, undefined, [0, 0, s * .29]);
    cloth(cover, geo.box(.161, .023, .205), '#842945', [s * .08, 0, 0]);
    cloth(cover, geo.box(.144, .034, .187), IVORY, [s * .075, .027, 0]);
    for (const z of [-.104, .104]) hardware(cover, geo.box(.165, .031, .013), GOLD, [s * .08, 0, z]);
    for (let i = 0; i < 6; i++) {
      cloth(cover, geo.box(i % 3 ? .099 : .064, .003, .006), i === 0 ? VIOLET : BRONZE, [s * .076, .045, i * .025 - .062]);
    }
    sun(group(cover, [s * .08, -.014, 0], [Math.PI / 2, 0, 0]), .055);
  });
  cloth(book, geo.box(.021, .006, .27), '#ba2848', [.008, .048, -.02]);
  const prayer = node(book, 'prayer', [0, .172, 0]);
  part(prayer, geo.octa(.05), glow('#dcb5ff', 2), undefined, undefined, [.56, 1.4, .56]);
  part(prayer, geo.torus(.058, .005, TAU, 24), glow('#ffdc80', 1.8), undefined, [1.25, 0, 0]);
}

function sceptre(body: THREE.Group, accent: string) {
  const mace = node(arm(body, -1), 'weapon');
  cloth(mace, geo.cyl(.024, .02, .524, 10), INK, [0, .086, 0]);
  for (const y of [-.156, -.076, .076, .26, .3]) {
    hardware(mace, geo.cyl(.032, .034, .023, 10), GOLD, [0, y, 0]);
  }
  hardware(mace, geo.octa(.047), GOLD, [0, -.184, 0], undefined, [.86, 1.4, .86]);
  const orb = group(mace, [0, .396, 0]);
  hardware(orb, geo.torus(.098, .016, TAU, 24), GOLD);
  hardware(orb, geo.torus(.098, .012, TAU, 24), GOLD, undefined, [0, Math.PI / 2, 0]);
  for (let i = 0; i < 8; i++) {
    const point = group(orb, undefined, [0, 0, TAU * i / 8]);
    hardware(point, geo.octa(.032), GOLD, [0, .112, 0], undefined, [.93, i % 2 ? 1 : 1.77, .71]);
  }
  const spark = node(orb, 'sunstone');
  part(spark, geo.octa(.072), glow(accent, 1.65), undefined, undefined, [.83, 1.16, .83]);
  anchor(orb, ANCHOR_HAND, [0, 0, .07]);
}

function bindPose(root: THREE.Group) {
  root.traverse(o => { if (o instanceof THREE.Mesh) o.receiveShadow = true; });
  const joint = (name: string) => root.getObjectByName(name)!;
  const body = joint('alb'), train = joint('chasuble'), head = joint('diadem');
  const halo = joint('halo'), rays = joint('radiance'), spark = joint('sunstone');
  const left = joint('reader'), book = joint('missal'), prayer = joint('prayer');
  const right = joint('striker'), mace = joint('weapon');
  let charge = 0;
  const pose = ({ time, cast, strike, step = 0, blink = 0, zeal }: ModelPose) => {
    if (zeal !== undefined) charge = THREE.MathUtils.clamp(zeal, 0, 1);
    const breath = Math.sin(time * 2);
    const light = Math.max(charge, cast, strike);
    body.rotation.x = .025 + .018 * breath + .09 * step + .12 * strike;
    body.rotation.y = -.08 + .36 * strike;
    head.rotation.x = -.129 - body.rotation.x - .1 * cast;
    head.rotation.y = .107 * Math.sin(time * .8) - body.rotation.y;
    train.rotation.x = .05 + .04 * Math.sin(time * 2.8) + .24 * step + .31 * blink;
    halo.rotation.set(-.18, 0, time * .17);
    halo.position.y = .51 + .013 * breath + .035 * cast;
    rays.visible = light > 0;
    rays.scale.setScalar(.93 + .142 * light + .012 * breath);
    spark.scale.setScalar(.62 + .41 * light + .05 * breath);
    spark.rotation.y = time * 1.31;
    left.rotation.x = -.18 - .43 * cast + .12 * strike;
    book.rotation.set(-.18 - left.rotation.x, -.31, -.09);
    prayer.visible = cast > .02;
    prayer.scale.setScalar(cast);
    prayer.rotation.y = 4 * cast;
    right.rotation.x = -.19 - .58 * cast - .8 * strike;
    mace.rotation.x = .11 - right.rotation.x + 1.59 * strike - .23 * cast;
    mace.rotation.z = .167 + .035 * breath - .24 * strike;
  };
  pose({ time: 0, dt: 0, cast: 0, strike: 0, windingUp: false, bloodied: false });
  return pose;
}

export function cleric(color: string, accent: string): ModelSpec {
  const root = new THREE.Group();
  const body = node(root, 'alb', [0, .528, 0]);
  vestments(root, body);
  diadem(body, color, accent);
  missal(body);
  sceptre(body, accent);
  anchor(root, ANCHOR_HEAD, [0, HEIGHT, 0]);
  return { root, height: HEIGHT, radius: .37, bindPose };
}
