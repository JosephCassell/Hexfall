/** A wandering astronomer. The hat, cloak and staff share a map of the night sky. */
import * as THREE from 'three';
import { anchor, ANCHOR_HAND, ANCHOR_HEAD, geo, glow, group, idle, mirrored, node, part, type ModelSpec, type Vec3 } from '../kit';
import type { ModelPose } from '../types';
import { cloth, hardware, panel, piping, type Pattern } from './surfaces';

const INK = '#191432';
const NIGHT = '#282051';
const IRIS = '#6330a3';
const PLUM = '#421a68';
const SILK = '#c299ff';
const GOLD = '#ffbf65';
const ICE = '#66e8ff';
const TAU = Math.PI * 2;
const HEIGHT = 1.52;

function star(parent: THREE.Group, pos: Vec3, size: number) {
  hardware(parent, geo.octa(size), GOLD, pos, undefined, [.38, 1, .38]);
  hardware(parent, geo.octa(size), GOLD, pos, undefined, [.82, .32, .32]);
}

/** Sew a constellation onto the same curved surface as the fabric. */
function constellation(parent: THREE.Group, fabric: Pattern, points: [number, number][]) {
  const path = points.map(([u, v]) => fabric(u, v));
  for (let i = 1; i < points.length; i++) {
    const [x, y] = points[i - 1];
    const [u, v] = points[i];
    piping(parent, t => fabric(x + t * (u - x), y + t * (v - y)), GOLD, .0036, 10);
  }
  path.forEach((p, i) => hardware(parent, geo.octa(i % 2 ? .011 : .016), GOLD, p));
}

function hat(head: THREE.Group) {
  const crown = group(head, [0, .057, -.014], [-.14, 0, -.086]);
  const brim: Pattern = (u, v) => {
    const a = TAU * u;
    const r = .132 + v * (.24 + .021 * Math.sin(3 * a));
    return [r * Math.sin(a), v * (.026 * Math.cos(a) + .035 * Math.sin(2 * a - .5) - .022 * Math.cos(3 * a)) + .017 * v ** 4, r * .86 * Math.cos(a)];
  };
  panel(crown, brim, 72, 12, IRIS, (u, v) => .46 + .58 * v + .12 * Math.sin(19 * u));
  piping(crown, u => brim(u, 1), GOLD, .009, 72);
  piping(crown, u => brim(u, .87), SILK, .004, 72);
  for (let i = 0; i < 20; i++) {
    const point = group(crown, brim(i / 20, .73), [Math.PI / 2, 0, -TAU * i / 20]);
    star(point, [0, 0, 0], i % 2 ? .014 : .028);
  }
  // Bend the crown around a curved spine. Its contracting rings turn with the tip.
  const spine = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, -.014, 0), new THREE.Vector3(-.018, .138, -.02),
    new THREE.Vector3(.008, .269, -.055), new THREE.Vector3(.098, .364, -.085),
    new THREE.Vector3(.203, .381, -.079), new THREE.Vector3(.276, .328, -.054),
  ]);
  const cone: Pattern = (u, v) => {
    const a = TAU * u;
    const p = spine.getPoint(v);
    const d = spine.getTangent(v);
    const k = Math.atan2(d.x, d.y) * Math.min(1, v * 2.8);
    const r = .185 * (1 - v) ** 1.32 * (1 + .043 * Math.sin(7 * a + 8 * v) + .035 * Math.cos(v * 39));
    return [p.x + r * Math.sin(a) * Math.cos(k), p.y - r * Math.sin(a) * Math.sin(k), p.z + r * Math.cos(a)];
  };
  panel(crown, cone, 46, 36, NIGHT, (u, v) => 1.12 + .32 * Math.cos(TAU * 7 * u + 8 * v) + v);
  const sash: Pattern = (u, v) => {
    const [x, y, z] = cone(u, .054 + .091 * v + .018 * Math.cos(TAU * u));
    return [x * 1.05, y, z * 1.055];
  };
  panel(crown, sash, 48, 6, IRIS, u => 1.21 + .23 * Math.sin(38 * u));
  for (const v of [0, 1]) piping(crown, u => sash(u, v), GOLD, .006, 48);
  constellation(crown, cone, [[.82, .26], [.925, .34], [1.02, .28], [1.082, .43], [1.22, .49], [1.09, .61]]);
  constellation(crown, cone, [[.29, .28], [.45, .38], [.57, .27], [.68, .39], [.57, .55]]);
  hardware(crown, geo.octa(.049), GOLD, [0, .069, .159], undefined, [1, 1.32, .48]);
  cloth(crown, geo.octa(.034), ICE, [0, .069, .177], undefined, [.9, 1.31, .54]);
  const charm = node(crown, 'charm', [.276, .328, -.054]);
  hardware(charm, geo.cyl(.004, .004, .067, 6), GOLD, [0, -.033, 0]);
  star(charm, [0, -.09, 0], .041);
}

function astronomer(body: THREE.Group) {
  const head = node(body, 'stargazer', [0, .483, .021]);
  cloth(head, geo.sphere(.135, 24, 16), '#140d28', [0, -.008, .008], undefined, [1, 1.07, 1]);
  mirrored(s => {
    part(head, geo.sphere(.021, 12, 8), glow(ICE, 1.75), [s * .052, -.018, .137], [0, s * .36, s * .12], [1.18, .88, .52]);
    star(head, [s * .068, -.053, .12], .012);
    // Taper each lock into a curl above the mantle.
    const curl: Pattern = (u, v) => {
      const a = TAU * u;
      const r = .041 * (1 - v ** 3);
      return [s * (.105 + .024 * Math.sin(v * 5) + .081 * v ** 7) + r * Math.sin(a),
        .065 - .247 * v + .027 * v ** 8, .069 + .054 * v + r * Math.cos(a)];
    };
    panel(head, curl, 16, 18, SILK, (u, v) => .93 + .23 * Math.sin(u * TAU * 5 + v * 7));
    for (let i = 0; i < 3; i++) {
      cloth(head, geo.capsule(.052, .175), i === 1 ? '#9464d1' : SILK,
        [s * (.112 - i * .043), -.049, -.04 - i * .046], [.3, 0, s * .12]);
    }
  });
  hat(head);
}

function robes(root: THREE.Group, body: THREE.Group) {
  mirrored(s => {
    cloth(root, geo.capsule(.064, .188), INK, [s * .107, .17, s * .032]);
    cloth(root, geo.sphere(.07, 12, 8), NIGHT, [s * .107, .053, .048 + s * .032], [0, s * .21, 0], [1, .74, 1.64]);
    hardware(root, geo.octa(.037), GOLD, [s * .107, .088, .116 + s * .032], undefined, [.77, .57, 1.22]);
  });
  const skirt: Pattern = (u, v) => {
    const a = TAU * u;
    const r = .155 + .143 * v ** 1.42 + (.008 + .017 * v) * Math.cos(10 * a + 1.3 * v);
    return [r * Math.sin(a), .551 - v * (.484 - .115 * Math.max(0, Math.cos(a)) ** 6), r * .81 * Math.cos(a) - .057 * v];
  };
  panel(root, skirt, 84, 16, NIGHT, (u, v) => 1 + .32 * Math.cos(10 * TAU * u + v * 1.3));
  piping(root, t => skirt(t, 1), GOLD, .008, 84);
  const train = node(body, 'comet', [0, .295, -.12]);
  mirrored(s => {
    const petal: Pattern = (u, v) => {
      const a = .07 + u * 2.49 + .175 * v;
      const [x, y, z] = skirt(a / TAU, v);
      return [s * x * 1.075, y + v * (.088 + .066 * Math.cos(TAU * u * 2)), (z + .057 * v) * 1.09 - .057 * v];
    };
    panel(root, petal, 36, 16, IRIS, (u, v) => .85 + .27 * Math.cos(24 * u + 2 * v));
    piping(root, t => petal(t, 1), GOLD, .008, 38);
    piping(root, t => petal(0, t), GOLD, .006);
    piping(root, t => petal(t, .927), SILK, .004, 38);
    const badge = group(root, petal(.19, .735), [.23, s * .65, 0]);
    star(badge, [0, 0, .009], .041);
    const tail: Pattern = (u, v) => [
      s * ((u - .027) * (.233 + .21 * v) + .02 * v ** 2),
      -.711 * v + .16 * v * Math.cos(u * Math.PI * 1.43) + .11 * v * u,
      -.041 - .26 * v + .074 * u * u + .024 * Math.cos(13 * u + v * 3),
    ];
    panel(train, tail, 32, 24, PLUM, (u, v) => 1 + .33 * Math.cos(13 * u + v * 3));
    piping(train, t => tail(t, 1), GOLD, .008, 32);
    piping(train, t => tail(.99, t), SILK, .006);
    constellation(train, tail, [[.15, .32], [.56, .42], [.41, .56], [.78, .72], [.48, .83]]);
    star(train, tail(.48, .83), .053);
  });
  cloth(body, geo.lathe([[.16, -.043], [.14, .081], [.176, .24], [.159, .302], [.085, .357], [0, .36]], 24),
    NIGHT, undefined, undefined, [1, 1, .76]);
  cloth(body, geo.cyl(.165, .183, .08, 24), PLUM, [0, .018, 0], undefined, [1, 1, .86]);
  for (const y of [-.017, .061]) {
    hardware(body, geo.cyl(.181 - y * .18, .181 - y * .18, .013, 24), GOLD, [0, y, 0], undefined, [1, 1, .88]);
  }
  hardware(body, geo.torus(.046, .009), GOLD, [0, .018, .166]);
  star(body, [0, .018, .173], .055);
  const tome = group(body, [.183, -.038, .093], [.12, .71, -.22]);
  cloth(tome, geo.box(.107, .137, .039), '#ffe3b3');
  for (const z of [-.025, .025]) cloth(tome, geo.box(.119, .149, .014), '#643353', [0, 0, z]);
  hardware(tome, geo.box(.016, .151, .064), GOLD, [.051, 0, 0]);
  star(tome, [0, 0, .034], .036);
  const collar: Pattern = (u, v) => {
    const a = TAU * u;
    const r = .128 + .178 * v;
    return [r * Math.sin(a), .38 - v * (.145 + .066 * Math.cos(4 * a)), r * .77 * Math.cos(a)];
  };
  panel(body, collar, 64, 14, IRIS, (u, v) => .97 + .24 * Math.sin(28 * u) - .17 * v);
  piping(body, t => collar(t, 1), GOLD, .008, 64);
  piping(body, t => collar(t, .81), SILK, .005, 64);
  cloth(body, geo.torus(.14, .042, TAU, 24), PLUM, [0, .355, 0], [1.3, 0, 0], [1.23, 1, 1]);
  hardware(body, geo.octa(.049), GOLD, [0, .221, .222], undefined, [1, 1.5, .55]);
  cloth(body, geo.octa(.036), ICE, [0, .221, .241], undefined, [.85, 1.42, .56]);
}

function sleeve(body: THREE.Group, s: number) {
  const arm = node(body, s < 0 ? 'staffArm' : 'castArm', [s * .207, .269, 0]);
  cloth(arm, geo.cyl(.065, .076, .216, 14), PLUM, [s * .035, -.098, 0], [0, 0, s * .34]);
  const elbow = group(arm, [s * .071, -.196, 0], [1.41, 0, 0]);
  cloth(elbow, geo.sphere(.078, 12, 8), NIGHT);
  cloth(elbow, geo.cyl(.107, .068, .185, 16), NIGHT, [0, .092, 0]);
  cloth(elbow, geo.cyl(.11, .094, .057, 16), IRIS, [0, .149, 0]);
  for (const y of [.122, .18]) hardware(elbow, geo.torus(.064 + y * .244, .008, TAU, 16), GOLD, [0, y, 0], [Math.PI / 2, 0, 0]);
  cloth(elbow, geo.cyl(.09, .091, .009, 16), INK, [0, .188, 0]);
  const hand = group(elbow, [0, .236, 0], [-1.41, 0, 0]);
  cloth(hand, geo.sphere(.056, 12, 8), INK, [0, 0, -.017], undefined, [1, s < 0 ? 1 : .58, 1.23]);
  if (s < 0) {
    for (let i = -1; i <= 1; i++) cloth(hand, geo.capsule(.014, .047), IRIS, [0, .026 * i, .032], [0, 0, 1.57]);
  } else {
    for (let i = -1.5; i <= 1.5; i++) cloth(hand, geo.capsule(.011, .06), IRIS, [i * .024, .007, .047], [1.18, i * .16, 0]);
    cloth(hand, geo.capsule(.014, .041), IRIS, [-.049, .011, .008], [.91, -.54, 0]);
  }
  return hand;
}

function astrolabe(body: THREE.Group, color: string, accent: string) {
  const staff = node(sleeve(body, -1), 'weapon');
  cloth(staff, geo.cyl(.021, .015, 1.04, 10), '#4e2c4c', [0, .004, 0]);
  for (const y of [-.49, -.086, .086, .45, .524]) {
    hardware(staff, geo.cyl(.029, .028, .026, 10), GOLD, [0, y, 0]);
  }
  hardware(staff, geo.octa(.035), GOLD, [0, -.53, 0], undefined, [.86, 1.9, .86]);
  const orb = group(staff, [0, .64, 0]);
  const crescent: Pattern = (u, v) => {
    const a = .52 + (TAU - 1.04) * v;
    const r = .116 + (.009 + .017 * Math.sin(Math.PI * v)) * Math.cos(u * TAU);
    return [r * Math.sin(a), r * Math.cos(a), .023 * Math.sin(TAU * u) * Math.sin(Math.PI * v)];
  };
  panel(orb, crescent, 12, 42, GOLD, (_, v) => .93 + .27 * Math.cos(18 * v), true);
  const jewel = idle(node(orb, 'crystal'), { spin: 1.68 });
  part(jewel, geo.octa(.071), glow(color, 1.8), undefined, undefined, [.76, 1.39, .76]);
  hardware(jewel, geo.torus(.092, .005), GOLD, undefined, [1.26, 0, 0]);
  anchor(orb, ANCHOR_HAND, [0, 0, .08]);
  const spell = node(sleeve(body, 1), 'wisp');
  part(spell, geo.octa(.061), glow(ICE, 1.61), undefined, undefined, [.92, 1.33, .92]);
  const orbit = node(spell, 'orbit');
  part(orbit, geo.torus(.104, .004, TAU, 32), glow(accent, 1.45), undefined, [Math.PI / 2, 0, 0]);
  mirrored(s => {
    part(orbit, geo.octa(.018), glow(accent, 1.45), [s * .104, 0, 0]);
    part(orbit, geo.octa(.014), glow(accent, 1.45), [0, s * .056, s * .095]);
  });
}

function bindPose(root: THREE.Group) {
  root.traverse(o => { if (o instanceof THREE.Mesh) o.receiveShadow = true; });
  const joint = (name: string) => root.getObjectByName(name)!;
  const body = joint('robes'), head = joint('stargazer'), charm = joint('charm');
  const cape = joint('comet'), right = joint('staffArm'), left = joint('castArm');
  const staff = joint('weapon'), jewel = joint('crystal'), spell = joint('wisp'), orbit = joint('orbit');
  let charge = 0;
  const pose = ({ time, cast, strike, step = 0, blink = 0, mana }: ModelPose) => {
    if (mana !== undefined) charge = THREE.MathUtils.clamp(mana, 0, 1);
    const breath = Math.sin(time * 2.24);
    const wind = Math.sin(time * 2.82);
    const power = Math.max(charge, cast, blink);
    body.rotation.x = .018 * breath + .077 * step + .07 * cast;
    body.rotation.y = .063 - .21 * cast;
    head.rotation.x = -.12 - body.rotation.x - .078 * cast;
    head.rotation.y = .12 * Math.sin(time * .94) - body.rotation.y;
    charm.rotation.z = .13 * wind - .19 * step - .39 * blink;
    cape.rotation.x = .054 + .038 * wind + .23 * step + .45 * blink + .138 * cast;
    cape.rotation.y = .065 * breath - .23 * cast;
    right.rotation.set(-.121 - .34 * cast - .67 * strike, 0, -.23);
    staff.rotation.set(.04 - right.rotation.x + .55 * cast + 1.23 * strike, 0, .34 + .03 * wind);
    jewel.scale.setScalar(.56 + .44 * power + .038 * breath);
    left.rotation.set(-.36 - .76 * cast + .035 * wind, .16, .27);
    spell.position.set(.025, .156 + .018 * breath, .041 + .136 * cast);
    spell.rotation.y = time * 1.84;
    spell.scale.setScalar(.46 + .52 * power + .34 * cast + .21 * blink);
    orbit.visible = power > 0;
    orbit.rotation.set(.44 + .21 * wind, time * .92, .41 + .47 * cast);
  };
  pose({ time: 0, cast: 0, strike: 0, dt: 0, bloodied: false, windingUp: false });
  return pose;
}

export function mage(color: string, accent: string): ModelSpec {
  const root = new THREE.Group();
  const body = node(root, 'robes', [0, .518, 0]);
  robes(root, body);
  astronomer(body);
  astrolabe(body, color, accent);
  anchor(root, ANCHOR_HEAD, [0, HEIGHT, 0]);
  return { root, height: HEIGHT, radius: .38, bindPose };
}
