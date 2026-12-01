/** Void Wisp: a pulsing floating spirit orb with orbiting void fragments and trailing ethereal tendrils. */

import * as THREE from 'three';
import { anchor, ANCHOR_HAND, ANCHOR_HEAD, geo, glow, idle, mat, mirrored, node, part, type ModelSpec } from '../kit';

export function wisp(color: string): ModelSpec {
  const root = new THREE.Group();
  const aura = glow(color, 3.0);
  const outerAura = mat(color, { emissive: color, emissiveIntensity: 0.7, transparent: 0.5, roughness: 0.2 });
  const voidCore = mat('#1e0b33', { roughness: 0.5 });
  const spark = glow('#f5d0fe', 3.5);

  // Lower trailing wisps down toward y = 0.08.
  part(root, geo.tube([[0, 0.5, 0], [0.03, 0.32, -0.04], [-0.02, 0.18, 0.03], [0.01, 0.08, -0.02]], 0.035, 14, 5), outerAura);
  mirrored((s) => {
    part(root, geo.tube([[s * 0.06, 0.48, 0.02], [s * 0.08, 0.3, -0.02], [s * 0.04, 0.12, 0.02]], 0.022, 12, 4), outerAura);
  });
  // Central glowing core.
  const core = idle(node(root, 'core', [0, 0.58, 0]), { bob: 0.03, bobSpeed: 2.2 });
  part(core, geo.sphere(0.18, 16, 12), outerAura);
  part(core, geo.sphere(0.13, 14, 10), aura);
  part(core, geo.sphere(0.065, 10, 8), voidCore);
  part(core, geo.octa(0.04), spark);
  // Upper wisps reaching up to y = 0.92.
  part(root, geo.cone(0.07, 0.28, 7), outerAura, [0, 0.78, -0.02]);
  part(root, geo.cone(0.03, 0.18, 5), aura, [0, 0.84, -0.01]);
  // Orbiting spark motes around the core.
  const ring = idle(node(root, 'sparks', [0, 0.58, 0]), { spin: 2.4 });
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    part(ring, geo.octa(0.025), spark, [Math.cos(a) * 0.25, Math.sin(a * 2) * 0.04, Math.sin(a) * 0.25]);
  }
  // Weapon node for casting projectile / animations.
  const weapon = node(root, 'weapon', [-0.18, 0.58, 0.1]);
  part(weapon, geo.sphere(0.03, 6, 5), spark);
  anchor(weapon, ANCHOR_HAND, [0, 0, 0]);
  anchor(root, ANCHOR_HEAD, [0, 0.95, 0]);
  return { root, height: 0.95, radius: 0.32 };
}
