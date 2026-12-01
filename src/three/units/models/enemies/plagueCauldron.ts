/** Plague Cauldron: a living iron siege shrine bubbling with toxic alchemy. */

import * as THREE from 'three';
import { anchor, ANCHOR_HAND, ANCHOR_HEAD, geo, glow, idle, metal, mirrored, node, part, type ModelSpec } from '../kit';

export function plagueCauldron(color: string): ModelSpec {
  const root = new THREE.Group();
  const iron = metal('#1f2937');
  const brass = metal('#78350f');
  const brew = glow(color, 2.8);

  // Heavy tripod legs.
  for (let i = 0; i < 3; i++) {
    const a = (i * Math.PI * 2) / 3 + Math.PI / 6;
    const lx = Math.sin(a) * 0.24;
    const lz = Math.cos(a) * 0.24;
    part(root, geo.cyl(0.05, 0.07, 0.34, 6), iron, [lx, 0.16, lz], [Math.cos(a) * 0.2, 0, -Math.sin(a) * 0.2]);
  }
  // Pot-bellied iron cauldron body.
  part(root, geo.lathe([[0.12, 0.22], [0.34, 0.42], [0.36, 0.66], [0.28, 0.86], [0.33, 0.92]], 12), iron);
  part(root, geo.torus(0.31, 0.03, 6, 12), brass, [0, 0.9, 0], [Math.PI / 2, 0, 0]);
  // Glowing green brew surface + floating bubble.
  part(root, geo.cyl(0.28, 0.28, 0.04, 12), brew, [0, 0.88, 0]);
  const orb = node(root, 'bubble', [0, 1.0, 0]);
  part(orb, geo.octa(0.08), brew);
  // Side handles / chains.
  mirrored((s) => part(root, geo.torus(0.07, 0.018, 6, 10), brass, [s * 0.36, 0.68, 0], [0, Math.PI / 2, 0]));
  // Ladle / censer arm for attacks.
  const arm = node(root, 'weapon', [-0.34, 0.72, 0], [-0.4, 0, -0.2]);
  part(arm, geo.cyl(0.022, 0.022, 0.45, 6), brass, [0, -0.18, 0]);
  part(arm, geo.sphere(0.06, 8, 6), brew, [0, -0.42, 0]);
  anchor(arm, ANCHOR_HAND, [0, -0.42, 0]);
  anchor(root, ANCHOR_HEAD, [0, 1.12, 0]);
  idle(orb, { spin: 1.4, bob: 0.05, bobSpeed: 3 });
  return { root, height: 1.12, radius: 0.42 };
}
