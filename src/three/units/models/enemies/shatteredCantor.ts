import * as THREE from 'three';
import { anchor, ANCHOR_HAND, ANCHOR_HEAD, geo, glow, group, mirrored, node, part, type ModelSpec } from '../kit';
import type { ModelPose } from '../types';
import { cloth, hardware, panel, piping, type Pattern } from '../heroes/surfaces';
import { bone, joint } from './colossusBone';
import { TAU } from './relics';
import { staffArm, crook } from './graveVestments';

const porcelain = '#fff2db',
  gilt = '#edb969',
  silk = '#6535a4',
  night = '#231737',
  song = '#d487ff';

function choirMask(body: THREE.Group, color: string) {
  const head = node(body, 'porcelain', [0, 0.456, 0.03]);
  cloth(head, geo.sphere(0.181, 18, 12), night, undefined, undefined, [1, 1.234, 0.78]);
  const halo = group(head, [0, 0.016, -0.121], [0.025, 0, 0]);
  hardware(halo, geo.torus(0.274, 0.015, TAU, 32), gilt);
  for (let i = -5; i <= 5; i++) {
    const pipe = group(halo, undefined, [0, 0, i * 0.277]);
    const h = 0.147 + 0.055 * Math.cos(i * 2.527);
    hardware(pipe, geo.cyl(0.022, 0.031, h, 8), i % 2 ? color : porcelain, [0, 0.265, 0]);
    hardware(pipe, geo.cyl(0.026, 0.026, 0.026, 8), gilt, [0, 0.258 + h * 0.5, 0]);
    part(pipe, geo.octa(0.023), glow(song, 1.72), [0, 0.29 + h * 0.5, 0]);
  }
  // Separate cheeks follow the same broken seam.
  mirrored((s) => {
    const cheek: Pattern = (u, v) => {
      const seam = 0.019 * Math.sin(14 * v) + s * 0.009;
      return [
        seam * (1 - u) + s * u * (0.109 + 0.062 * Math.sin(Math.PI * v) - 0.055 * v * v),
        0.154 - 0.338 * v + 0.059 * u * v,
        0.192 - 0.087 * u * u - 0.058 * (2 * v - 1) ** 2,
      ];
    };
    panel(head, cheek, 16, 22, porcelain, (u, v) => 1.06 - 0.24 * u - 0.19 * v, true);
    piping(head, (t) => cheek(0, t), gilt, 0.006);
    hardware(head, geo.octa(0.053), night, [s * 0.072, 0.027, 0.182], [0, s * 0.48, s * 0.29], [1.13, 0.41, 0.27]);
    part(head, geo.octa(0.033), glow(song, 1.72), [s * 0.072, 0.027, 0.193], [0, s * 0.48, s * 0.29], [1, 0.24, 0.26]);
    hardware(head, geo.octa(0.039), gilt, [s * 0.121, -0.092, 0.108], undefined, [0.53, 2.34, 0.57]);
  });
  hardware(head, geo.octa(0.058), gilt, [0, 0.141, 0.153], undefined, [1, 1.93, 0.49]);
  part(head, geo.octa(0.037), glow(song, 1.72), [0, 0.143, 0.179], undefined, [1, 1.66, 0.44]);
  const voice = node(head, 'voice', [0, -0.084, 0.19]);
  joint(voice, [0, 0, 0], [0.032, 0.036, 0.017], night);
}

function vestments(body: THREE.Group, color: string) {
  cloth(body, geo.cyl(0.2, 0.144, 0.347, 16), night, [0, 0.122, 0]);
  const robe = node(body, 'vestments');
  for (let i = 0; i < 12; i++) {
    const pleat = group(robe, undefined, [0, (i * TAU) / 12, 0]);
    const skirt: Pattern = (u, v) => [
      (u - 0.5) * (0.106 + 0.088 * v),
      0.062 - v * (0.546 + 0.101 * Math.sin(Math.PI * u) - 0.141 * (i % 2)),
      0.151 + 0.126 * v * v + 0.023 * Math.sin(Math.PI * u),
    ];
    panel(pleat, skirt, 10, 12, i % 2 ? night : silk, (u) => 0.74 + 0.32 * Math.sin(Math.PI * u));
    piping(pleat, (t) => skirt(t, 0.94), gilt, 0.007);
    hardware(pleat, geo.octa(0.029), color, skirt(0.5, 0.813), undefined, [0.74, 2.33, 0.63]);
  }
  hardware(body, geo.cyl(0.19, 0.2, 0.081, 14), gilt, [0, 0.031, 0]);
  mirrored((s) => {
    const stole: Pattern = (u, v) => [
      s * (0.201 - 0.149 * Math.sin(v * 2.16) + 0.077 * (u - 0.5)),
      0.313 - 0.681 * v + 0.055 * u,
      0.127 + 0.098 * Math.sin(v * 1.879) + 0.016 * Math.sin(Math.PI * u),
    ];
    panel(body, stole, 8, 17, porcelain, (u) => 0.8 + 0.22 * Math.sin(Math.PI * u));
    for (const u of [0, 1]) piping(body, (t) => stole(u, t), gilt, 0.008);
    hardware(body, geo.dome(0.144, 12, 7), color, [s * 0.191, 0.266, 0], [0, 0, -s * 0.42]);
    hardware(body, geo.torus(0.145, 0.015, TAU, 16), gilt, [s * 0.191, 0.266, 0], [1.57, -s * 0.42, 0]);
  });
  hardware(body, geo.octa(0.081), gilt, [0, 0.215, 0.211], undefined, [1, 1.36, 0.42]);
  part(body, geo.octa(0.056), glow(song, 1.72), [0, 0.215, 0.233], undefined, [0.84, 1.34, 0.41]);
}

export function shatteredCantor(color: string): ModelSpec {
  const root = new THREE.Group(),
    body = node(root, 'choir', [0, 0.816, 0]);
  vestments(body, color);
  choirMask(body, color);
  const grip = staffArm(body, silk, gilt),
    fork = node(grip, 'weapon');
  crook(fork, 0.654, 0.281);
  mirrored((s) => {
    piping(fork, (t) => [s * 0.101 * Math.sin((t * Math.PI) / 2), 0.275 + 0.093 * t * t, 0], gilt, 0.021);
    hardware(fork, geo.octa(0.051), porcelain, [s * 0.101, 0.469, 0], undefined, [0.81, 3.13, 0.8]);
    hardware(fork, geo.cyl(0.039, 0.039, 0.025, 8), gilt, [s * 0.101, 0.433, 0]);
  });
  part(fork, geo.octa(0.056), glow(song, 1.72), [0, 0.479, 0], undefined, [0.87, 1.55, 1]);
  anchor(fork, ANCHOR_HAND, [0, 0.479, 0.045]);
  const chord = node(fork, 'chord', [0, 0.479, 0.069]);
  for (let i = 0; i < 3; i++)
    part(chord, geo.torus(0.113 + 0.039 * i, 0.008, TAU, 28), glow(song, 1.72), [0, 0, 0.095 * i]);
  const hand = node(body, 'conduct', [0.201, 0.246, 0]);
  bone(
    hand,
    [
      [0, 0, 0, 0.093],
      [0.153, -0.171, 0.039, 0.081],
      [0.2, -0.039, 0.203, 0.11],
    ],
    { tint: silk },
  );
  hardware(hand, geo.cyl(0.112, 0.114, 0.041, 12), gilt, [0.196, -0.055, 0.187], [0.884, 0, 0]);
  joint(hand, [0.213, 0.018, 0.248], [0.061, 0.079, 0.046], porcelain);
  for (let i = -1; i <= 1; i++)
    bone(
      hand,
      [
        [0.211 + i * 0.032, 0.037, 0.252, 0.019],
        [0.218 + i * 0.041, 0.104, 0.248, 0.015],
        [0.201 + i * 0.061, 0.153, 0.219, 0.004],
      ],
      { tint: porcelain },
    );
  const blessing = node(hand, 'blessing', [0.21, 0.225, 0.243]);
  part(blessing, geo.torus(0.134, 0.009, TAU, 24), glow(song, 1.72));
  for (let i = 0; i < 2; i++)
    part(blessing, geo.octa(0.037), glow(song, 1.72), undefined, [0, 0, i * 1.57], [0.69, 2.68, 0.62]);
  const shards = node(body, 'shards', [0, -0.141, 0]);
  for (let i = 0; i < 7; i++) {
    const shard = group(shards, undefined, [0, (i * TAU) / 7, 0]);
    hardware(
      shard,
      geo.octa(0.053),
      color,
      [0, 0.084 * Math.sin(i * 3), 0.394],
      [0.23, 0.25, 0.33],
      [0.78, 1.84, 0.57],
    );
  }
  anchor(root, ANCHOR_HEAD, [0, 1.72, 0]);
  return { root, height: 1.72, radius: 0.36, bindPose };
}

function bindPose(root: THREE.Group) {
  const find = (s: string) => root.getObjectByName(s)!;
  const body = find('choir'),
    head = find('porcelain'),
    voice = find('voice'),
    robe = find('vestments'),
    fork = find('weapon'),
    hand = find('conduct'),
    blessing = find('blessing'),
    chord = find('chord'),
    shards = find('shards');
  const pose = ({ time, cast, strike, step = 0, abilityId }: ModelPose) => {
    const sway = Math.sin(time * 2),
      power = Math.max(cast, strike),
      heal = abilityId === 'e_void_benediction' ? power : 0,
      note = abilityId === 'e_cantor_chord' ? power : 0;
    body.rotation.set(0.034 * sway - 0.12 * heal + 0.086 * note, 0.17 * note, 0.033 * sway);
    head.rotation.set(-0.174 - 0.124 * heal, -body.rotation.y, 0.076 * sway);
    voice.scale.y = 0.62 + power;
    robe.rotation.set(0.086 + 0.33 * step, 0.18 * sway, 0);
    shards.rotation.y = time * 0.69 + heal;
    shards.position.y = -0.145 + 0.063 * sway + 0.18 * heal;
    hand.rotation.x = -0.147 - 0.079 * sway - 0.636 * heal;
    fork.rotation.set(0.064 + 0.9 * note, 0, 0.169 + 0.052 * sway);
    blessing.visible = heal > 0;
    blessing.scale.setScalar(heal);
    chord.visible = note > 0;
    chord.scale.setScalar(note);
  };
  pose({ time: 0, dt: 0, cast: 0, strike: 0, windingUp: false, bloodied: false });
  return pose;
}
