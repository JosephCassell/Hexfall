/** Loot Carrier: a hunched hooded crypt-pilferer lugging an overflowing sack of gold and glowing relics. */

import * as THREE from 'three';
import { anchor, ANCHOR_HAND, ANCHOR_HEAD, geo, glow, group, idle, mat, metal, mirrored, node, PAL, part, type ModelSpec } from '../kit';
import { eyes } from './common';

export function lootCarrier(color: string): ModelSpec {
  const root = new THREE.Group();
  const cloak = mat('#3b2f26', { roughness: 0.85, flat: true });
  const sack = mat('#854d0e', { roughness: 0.8, flat: true });
  const leather = mat(PAL.darkLeather, { roughness: 0.75 });
  const bone = mat(PAL.oldBone, { roughness: 0.65, flat: true });
  const gold = metal(PAL.gold);
  const gem = glow(color, 3.0);

  // Skittering boots and crouched legs.
  mirrored((s) => {
    part(root, geo.box(0.11, 0.07, 0.19), leather, [s * 0.13, 0.035, 0.04]);
    part(root, geo.cyl(0.055, 0.045, 0.28, 6), cloak, [s * 0.13, 0.2, -0.02], [0.2, 0, 0]);
  });

  // Hunched torso & tattered hood leaning forward (+z).
  part(root, geo.lathe([[0.18, 0.3], [0.22, 0.48], [0.17, 0.72], [0.11, 0.84]], 10), cloak, [0, 0, 0.03], [0.22, 0, 0]);
  part(root, geo.cape(0.36, 0.46, 0.14, 1.35, 0.04), cloak, [0, 0.74, -0.06]);

  // Hooded skull peeking out with greedy golden eyes.
  const head = group(root, [0, 0.84, 0.14], [0.15, 0, 0]);
  part(head, geo.dome(0.15, 10, 7), cloak, [0, 0.02, -0.01], [-0.25, 0, 0]);
  part(head, geo.sphere(0.105, 10, 8), bone, [0, -0.01, 0.02]);
  eyes(head, [0, 0.0, 0.11], color, 0.04, 0.022);
  part(head, geo.cone(0.05, 0.12, 5), cloak, [0, 0.13, -0.08], [-0.8, 0, 0]);

  // Giant bulging treasure sack slung across the back (-z), spilling gold & a bobbing relic gem.
  const pack = group(root, [0.02, 0.68, -0.22], [-0.28, 0, 0.06]);
  part(pack, geo.sphere(0.27, 12, 10), sack, [0, 0, 0], [0, 0, 0], [1.05, 1.18, 0.98]);
  part(pack, geo.torus(0.11, 0.022, Math.PI * 2, 12), leather, [0, 0.28, 0], [Math.PI / 2, 0, 0]);
  part(pack, geo.cone(0.12, 0.14, 7), sack, [0, 0.35, 0], [0, 0, 0.1]);
  // Spilling coins and goblets.
  part(pack, geo.cyl(0.045, 0.03, 0.11, 8), gold, [-0.1, 0.34, 0.05], [0.3, 0, -0.4]);
  part(pack, geo.sphere(0.05, 8, 6), gold, [0.08, 0.31, 0.06]);
  part(pack, geo.torus(0.07, 0.016, Math.PI * 2, 12), gold, [0.16, 0.12, 0.18], [0.4, 0.6, 0]);

  const glint = idle(node(root, 'glint', [0.02, 1.08, -0.14]), { spin: 1.8, bob: 0.025, bobSpeed: 2.6 });
  part(glint, geo.octa(0.065), gem);

  // Left arm clutching the sack strap; right arm ('weapon') holding a stolen golden lantern.
  const left = group(root, [0.2, 0.72, 0.04], [-0.7, 0, 0.3]);
  part(left, geo.cyl(0.04, 0.035, 0.26, 6), bone, [0, -0.13, 0]);

  const weapon = node(root, 'weapon', [-0.2, 0.7, 0.06], [-0.55, 0, -0.2]);
  part(weapon, geo.cyl(0.04, 0.035, 0.26, 6), bone, [0, -0.13, 0]);
  part(weapon, geo.cyl(0.05, 0.06, 0.14, 6), gold, [0, -0.32, 0.04]);
  part(weapon, geo.octa(0.04), gem, [0, -0.32, 0.04]);

  anchor(weapon, ANCHOR_HAND, [0, -0.3, 0.04]);
  anchor(root, ANCHOR_HEAD, [0, 1.15, 0]);
  return { root, height: 1.15, radius: 0.36 };
}
