/** The Archer wears a kingfisher plume, a split leaf mantle and a sunstone clasp. */
import * as THREE from 'three';
import { anchor, ANCHOR_HAND, ANCHOR_HEAD, geo, glow, group, mirrored, node, part, type ModelSpec } from '../kit';
import type { ModelPose } from '../types';
import { cloth, hardware, panel, piping, type Pattern } from './surfaces';

const PINE = '#105344';
const JADE = '#169866';
const NIGHT = '#102632';
const HIDE = '#84412a';
const BOOT = '#40262a';
const GOLD = '#ffc66a';
const IVORY = '#fff0bb';
const HEIGHT = 1.26;

function hood(body: THREE.Group, color: string, accent: string) {
  const head = node(body, 'hood', [0, .506, .025]);
  cloth(head, geo.sphere(.133, 24, 16), '#081921', [0, 0, .015], undefined, [1, 1.12, 1]);
  // The arch flares at the cheeks, then tapers into a swept peak at the back.
  const shell: Pattern = (u, v) => {
    const a = 2 * Math.PI * u;
    const c = Math.cos(a);
    const fold = .008 * Math.sin(9 * a + 3 * v);
    const k = Math.sqrt(1 - v ** 2);
    return [
      (.142 - .035 * c + .046 * Math.sin(v * Math.PI) + fold) * Math.sin(a) * k,
      (.135 + fold) * c * k + .114 * Math.sin(v * Math.PI * .83) - .04 * (1 - v),
      .11 + .078 * Math.max(0, c) ** 5 * (1 - v) - .342 * v,
    ];
  };
  panel(head, shell, 52, 22, JADE, (u, v) => .84 + .22 * Math.cos(u * 18 * Math.PI + v * 3));
  piping(head, u => shell(u, 0), GOLD, .008, 48);
  piping(head, u => shell(u, .09), PINE, .006, 48);
  mirrored(s => {
    part(head, geo.sphere(.022, 12, 8), glow(accent, 1.6), [s * .05, .012, .138], [0, s * .34, s * .23], [1.42, .52, .48]);
    const braid = group(head, [s * .098, -.013, .113], [.06, 0, s * .14]);
    for (let i = 0; i < 5; i++) {
      cloth(braid, geo.sphere(.022, 9, 7), i % 2 ? '#be5228' : '#f58d3d', [0, -.032 * i, 0], [0, 0, i % 2 ? .5 : -.5], [1, 1.5, .87]);
    }
    hardware(braid, geo.cyl(.021, .018, .024, 9), GOLD, [0, -.15, 0]);
  });
  cloth(head, geo.sphere(.123, 20, 10), PINE, [0, -.092, .055], undefined, [1, .58, .89]);
  piping(head, t => [.21 * t - .105, -.044 - .02 * Math.abs(t - .5), .15 - .16 * (t - .5) ** 2], JADE, .009);
  hardware(head, geo.octa(.035), GOLD, [0, .094, .186], undefined, [.82, 1.4, .4]);
  const gem = node(head, 'steady', [0, .094, .198]);
  part(gem, geo.octa(.019), glow(color, 2.2), undefined, undefined, [.86, 1.56, .56]);
  const plume = group(head, [-.125, .047, .057], [-.68, .26, .66]);
  for (const s of [-1, 1]) {
    const vane: Pattern = (u, v) => [
      s * .043 * u * Math.sin(Math.PI * v) ** .65 - .055 * v * v,
      .245 * v - .028 * u * Math.sin(Math.PI * v), -.085 * v * v + .012 * u,
    ];
    panel(plume, vane, 5, 32, s > 0 ? IVORY : '#ff932f', (_, v) => .94 + .16 * Math.sin(65 * v));
  }
  piping(plume, v => [-.055 * v * v, .245 * v, -.085 * v * v], GOLD, .004);
  hardware(plume, geo.octa(.032), GOLD);
}

function regalia(body: THREE.Group, color: string, accent: string) {
  const cape = node(body, 'leafCape', [0, .37, -.115]);
  mirrored(s => {
    const leaf: Pattern = (u, v) => [
      s * ((u - .1) * (.215 + .16 * v) + .065 * v),
      -v * (.54 + .152 * Math.sin(Math.PI * u)) + .04 * u,
      -.19 * v - .075 * Math.sin(Math.PI * v) + .05 * u + .026 * Math.sin(14 * u + v * 2) + .016 * s,
    ];
    panel(cape, leaf, 32, 18, PINE, (u, v) => 1 + .32 * Math.cos(14 * u + 2 * v));
    piping(cape, u => leaf(u, .985), GOLD, .006);
    piping(cape, v => leaf(.99, v), JADE, .011);
    piping(cape, v => leaf(.5, v), color, .005);
    for (const v of [.52, .68, .84]) {
      piping(cape, t => leaf(.5 + .34 * t, v - .13 * t), JADE, .006);
    }
  });
  cloth(body, geo.sphere(.115, 16, 10), PINE, [0, .414, -.042], undefined, [1.15, 1, 1.18]);
  const quiver = group(body, [-.135, .225, -.251], [.33, 0, .51]);
  cloth(quiver, geo.cyl(.078, .058, .455, 16), HIDE);
  for (const y of [-.212, .135, .216]) {
    hardware(quiver, geo.cyl(.073 + y * .046, .073 + y * .046, .025, 16), GOLD, [0, y, 0]);
  }
  for (let i = -2; i <= 2; i++) {
    const shaft = group(quiver, [i * .023, .2, .022 * (i % 2)], [i % 2 * .13, 0, -i * .108]);
    const h = .21 - .026 * Math.abs(i);
    cloth(shaft, geo.cyl(.007, .007, h, 6), IVORY, [0, h / 2, 0]);
    cloth(shaft, geo.slab([[-.022, 0], [0, -.035], [.022, 0], [.022, .063], [0, .046], [-.022, .063]], .008, .001),
      i % 2 ? accent : '#ff9938', [0, h - .067, 0]);
  }
  cloth(body, geo.lathe([[.207, -.127], [.152, .054], [.187, .25], [.212, .326], [.095, .416], [0, .42]], 24), NIGHT, undefined, undefined, [1, 1, .75]);
  mirrored(s => {
    const flap: Pattern = (u, v) => [
      s * (.023 + u * (.139 + .071 * v)), .052 - v * (.236 - .1 * u), (.131 + .047 * v) * Math.cos(u * 1.38),
    ];
    panel(body, flap, 12, 6, JADE, u => 1 - .4 * u);
    piping(body, u => flap(u, .98), GOLD, .006);
    for (let i = 0; i < 3; i++) {
      const plate = group(body, [s * (.195 + i * .021), .345 - .033 * i, 0], [0, 0, -s * .53]);
      cloth(plate, geo.dome(.121 - .009 * i, 16, 8), i === 0 ? JADE : PINE, undefined, undefined, [1, .7, 1]);
      hardware(plate, geo.torus(.12 - .009 * i, .006, Math.PI * 2, 18), GOLD, undefined, [Math.PI / 2, 0, 0]);
    }
  });
  cloth(body, geo.cyl(.173, .181, .075, 24), BOOT, [0, .035, 0], undefined, [1, 1, .83]);
  hardware(body, geo.box(.063, .063, .026), GOLD, [0, .035, .15], [0, 0, .785]);
  cloth(body, geo.tube([[-.146, .365, .087], [0, .216, .143], [.145, .063, .073]], .027, 22, 9), HIDE);
  for (let i = 0; i < 2; i++) {
    cloth(body, geo.torus(.152 + i * .02, .041, Math.PI * 2, 24), i ? PINE : JADE, [0, .395 - i * .045, 0], [1.29, 0, 0], [1.22, .92, 1]);
  }
  hardware(body, geo.cyl(.055, .055, .022, 8), GOLD, [0, .302, .207], [Math.PI / 2, 0, 0]);
  cloth(body, geo.octa(.037), PINE, [0, .302, .224]);
  const prep = node(body, 'prep', [0, .302, .244]);
  part(prep, geo.octa(.028), glow(accent, 1.7));
}

function limbs(root: THREE.Group, body: THREE.Group, s: number) {
  const leg = group(root, [s * .108, 0, s * .067], [0, s * .3, s * .055]);
  cloth(leg, geo.capsule(.072, .214), NIGHT, [0, .372, -.029], [-.29 - s * .2, 0, 0]);
  cloth(leg, geo.cyl(.067, .046, .235, 12), BOOT, [0, .16, .008], [.105, 0, 0]);
  cloth(leg, geo.sphere(.071, 14, 8), BOOT, [0, .048, .036], undefined, [.91, .69, 1.7]);
  for (const y of [.106, .202, .242]) {
    cloth(leg, geo.cyl(.057 + .06 * y, .056 + .06 * y, .027, 12), HIDE, [0, y, .01], [.105, 0, 0]);
  }
  hardware(leg, geo.octa(.061), GOLD, [0, .258, .097], undefined, [.82, 1.24, .41]);
  cloth(leg, geo.octa(.048), PINE, [0, .258, .112], undefined, [.82, 1.24, .41]);

  // Unit-length segments, placed between the shoulder, elbow and grip in bindPose.
  const upper = node(body, 'sleeve' + s);
  cloth(upper, geo.cyl(.048, .068, 1, 12), PINE, [0, .5, 0]);
  const fore = node(body, 'bracer' + s);
  cloth(fore, geo.sphere(.054, 10, 8), BOOT, undefined, undefined, [1, 3.6, 1]);
  cloth(fore, geo.cyl(.036, .055, 1, 12), HIDE, [0, .5, 0]);
  for (const y of [.15, .24, .83]) {
    hardware(fore, geo.cyl(.058 - y * .018, .059 - y * .018, .065, 12), GOLD, [0, y, 0]);
  }
}

const HALF = .49;
const TIP = -.095;
function longbow(body: THREE.Group, accent: string) {
  const bow = node(body, 'weapon');
  cloth(bow, geo.cyl(.021, .021, .2, 10), BOOT);
  mirrored(s => {
    const curve = new THREE.CatmullRomCurve3([
      [0, .078, 0], [0, .19, .047], [0, .30, .033], [0, .434, -.088], [0, HALF, TIP], [0, .548, -.06],
    ].map(([x, y, z]) => new THREE.Vector3(x, s * y, z)));
    const limb: Pattern = (u, v) => {
      const p = curve.getPoint(v);
      const r = (.027 - .019 * v) * (1 + .5 * Math.sin(v * 10));
      return [r * Math.cos(u * 2 * Math.PI), p.y, p.z + .72 * r * Math.sin(u * 2 * Math.PI)];
    };
    panel(bow, limb, 12, 36, HIDE, () => 1);
    piping(bow, t => limb(.25, t), GOLD, .007, 32);
    for (const u of [0, .5]) piping(bow, t => limb(u, t), accent, .004, 28);
    hardware(bow, geo.octa(.03), GOLD, [0, s * .131, .026], [s * .45, 0, 0], [1.28, 2.2, 1.15]);
    hardware(bow, geo.octa(.018), GOLD, [0, s * .532, -.074], [s * .54, 0, 0], [1, 2, 1]);
    const string = node(bow, 'string' + s);
    cloth(string, geo.cyl(.003, .003, 1, 5), IVORY, [0, .5, 0]);
  });
  anchor(bow, ANCHOR_HAND, [0, .063, .221]);
  const draw = node(bow, 'draw');
  const arrow = node(draw, 'shaft');
  cloth(arrow, geo.cyl(.008, .008, .61, 8), IVORY, [0, 0, .305], [Math.PI / 2, 0, 0]);
  hardware(arrow, geo.octa(.029), GOLD, [0, 0, .612], undefined, [1, .52, 2.17]);
  cloth(arrow, geo.slab([[0, 0], [.026, .012], [.026, .08], [0, .11], [-.026, .08], [-.026, .012]], .006, .001),
    accent, [0, 0, .042], [Math.PI / 2, 0, 0]);
  for (const grip of [bow, draw]) {
    cloth(grip, geo.sphere(.049, 12, 8), BOOT, [0, 0, -.012], undefined, [1, 1.13, 1]);
    for (let i = -1; i <= 1; i++) {
      cloth(grip, geo.capsule(.013, .044), HIDE, [0, i * .025, .026], [0, 0, 1.57]);
    }
    hardware(grip, geo.box(.065, .014, .014), GOLD, [0, 0, .036]);
  }
}

const Y = new THREE.Vector3(0, 1, 0);
function bindPose(root: THREE.Group) {
  root.traverse(o => { if (o instanceof THREE.Mesh) o.receiveShadow = true; });
  const joint = (name: string) => root.getObjectByName(name)!;
  const body = joint('jerkin'), head = joint('hood'), cape = joint('leafCape');
  const bow = joint('weapon'), draw = joint('draw'), arrow = joint('shaft');
  const prep = joint('prep'), steady = joint('steady');
  const delta = new THREE.Vector3();
  function span(mesh: THREE.Object3D, start: THREE.Vector3, end: THREE.Vector3) {
    mesh.position.copy(start);
    delta.subVectors(end, start);
    mesh.scale.y = delta.length();
    mesh.quaternion.setFromUnitVectors(Y, delta.normalize());
  }
  const arms = [-1, 1].map(s => ({
    s, shoulder: new THREE.Vector3(s * .208, .31, 0), elbow: new THREE.Vector3(),
    upper: joint('sleeve' + s), fore: joint('bracer' + s),
    string: joint('string' + s), tip: new THREE.Vector3(0, s * HALF, TIP),
  }));
  const hand = new THREE.Vector3();
  const pose = ({ time, cast, strike, step = 0, blink = 0, archer, shotProgress }: ModelPose) => {
    if (archer) {
      prep.visible = archer.prepared;
      steady.visible = archer.steady;
    }
    const breath = Math.sin(time * 2.3);
    const wind = Math.sin(time * 3.2);
    // Projectile playback begins 120 ms into the 340 ms cast. Keep the arm
    // extended through release and return to the ready pose during recovery.
    const phase = shotProgress ?? 0;
    const release = THREE.MathUtils.smoothstep(phase, .35, .43) * (1 - THREE.MathUtils.smoothstep(phase, .61, .9));
    const aim = shotProgress === undefined ? Math.max(cast, strike)
      : THREE.MathUtils.smoothstep(phase, 0, .35) * (1 - THREE.MathUtils.smoothstep(phase, .53, 1));
    body.rotation.x = .065 + .014 * breath + .11 * step - .045 * aim;
    body.rotation.y = -.09 - .12 * aim;
    head.rotation.y = -body.rotation.y + .105 * Math.sin(time) * (1 - aim);
    head.rotation.x = -.11 - body.rotation.x + .085 * aim;
    cape.rotation.x = .055 + .046 * wind + .34 * step + .24 * blink;
    cape.rotation.y = .08 * breath - .12 * aim;
    bow.position.set(.218 - .097 * aim, .159 + .211 * aim + .012 * breath, .458 + .152 * aim);
    bow.rotation.set(0, 1.09 - .88 * aim, -.45 + .34 * aim + .032 * wind, 'YXZ');
    draw.position.set(0, .063, -.266 - .068 * aim + .202 * release);
    arrow.visible = phase < .35 || phase > .88;
    hand.copy(draw.position).applyQuaternion(bow.quaternion).add(bow.position);
    for (const {s, shoulder, elbow, upper, fore, string, tip} of arms) {
      const target = s > 0 ? bow.position : hand;
      elbow.lerpVectors(shoulder, target, .5);
      elbow.x += s * (.124 - .085 * aim * s);
      elbow.y -= .124 - .084 * aim;
      elbow.z -= s < 0 ? .093 : .022;
      span(upper, shoulder, elbow);
      span(fore, elbow, target);
      span(string, draw.position, tip);
    }
  };
  pose({ time: 0, cast: 0, strike: 0, dt: 0, bloodied: false, windingUp: false });
  return pose;
}

export function archer(color: string, accent: string): ModelSpec {
  const root = new THREE.Group();
  const body = node(root, 'jerkin', [0, .512, -.022]);
  mirrored(s => limbs(root, body, s));
  regalia(body, color, accent);
  hood(body, color, accent);
  longbow(body, accent);
  anchor(root, ANCHOR_HEAD, [0, HEIGHT, 0]);
  return { root, height: HEIGHT, radius: .37, bindPose };
}
