/** Mirror Sentinel (Act III): geometric crystalline prism-construct with spinning cyan shards and central laser lens. */

import * as THREE from 'three';
import { anchor, ANCHOR_HAND, ANCHOR_HEAD, geo, glow, idle, mat, metal, node, part, type ModelSpec } from '../kit';

export function mirrorSentinel(color: string): ModelSpec {
  const root = new THREE.Group();
  const obsidian = mat('#083344', { roughness: 0.35, metalness: 0.45, flat: true });
  const silver = metal('#cbd5e1');
  const crystal = mat('#22d3ee', { roughness: 0.18, metalness: 0.2, flat: true });
  const beam = glow(color, 3.2);

  // Grounded hexagonal pedestal base so min.y sits cleanly at 0.
  part(root, geo.cyl(0.22, 0.28, 0.12, 6), obsidian, [0, 0.06, 0]);
  part(root, geo.torus(0.24, 0.018, Math.PI * 2, 6), silver, [0, 0.12, 0], [Math.PI / 2, 0, 0]);

  // Levitating diamond prism core.
  const core = idle(node(root, 'prismCore', [0, 0.86, 0]), { bob: 0.04, bobSpeed: 2.3 });
  part(core, geo.octa(0.32), crystal, [0, 0, 0], [0, 0, 0], [0.82, 1.55, 0.82]);
  part(core, geo.torus(0.28, 0.02, Math.PI * 2, 6), silver, [0, 0, 0], [Math.PI / 2, 0, 0]);

  // Orbiting mirror facets.
  const ring = idle(node(core, 'facets', [0, 0, 0]), { spin: 1.8 });
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2;
    part(ring, geo.octa(0.085), i % 2 === 0 ? beam : obsidian, [Math.cos(a) * 0.4, 0, Math.sin(a) * 0.4], [0, a, 0], [0.5, 1.4, 0.9]);
  }

  // Forward-facing focusing lens ('weapon' node for cast recoil/flash).
  const weapon = node(core, 'weapon', [0, 0.04, 0.24]);
  part(weapon, geo.cyl(0.08, 0.05, 0.08, 6), silver, [0, 0, 0], [Math.PI / 2, 0, 0]);
  part(weapon, geo.sphere(0.06, 10, 8), beam, [0, 0, 0.04]);

  anchor(weapon, ANCHOR_HAND, [0, 0, 0.08]);
  anchor(root, ANCHOR_HEAD, [0, 1.48, 0]);
  return { root, height: 1.48, radius: 0.42 };
}
