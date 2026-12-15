/** Procedural geometry for hex tile overlays and picking. Corner math comes from engine/hex. */

import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { hexCorners } from '../../engine/hex';
import { TILE } from '../../ui/layout';
import { shared } from '../resources';

function hexShape(radius: number): THREE.Shape {
  const pts = hexCorners(radius * TILE).map((c) => new THREE.Vector2(c.x, c.y));
  return new THREE.Shape(pts);
}

/** Lay an XY-plane geometry flat on the ground (normal +y). Shape y becomes world -z (symmetric for hexes). */
function layFlat(g: THREE.BufferGeometry): THREE.BufferGeometry {
  g.rotateX(-Math.PI / 2);
  return g;
}

/** Flat filled hex on the ground plane. */
export function hexFillGeometry(radius: number): THREE.BufferGeometry {
  return shared(`geo:fill:${radius}`, () => layFlat(new THREE.ShapeGeometry(hexShape(radius))));
}

/** Flat solid hex outline band. */
export function hexRingGeometry(radius: number, width: number): THREE.BufferGeometry {
  return shared(`geo:ring:${radius}:${width}`, () => {
    const outer = hexShape(radius);
    const inner = hexCorners((radius - width) * TILE).map((c) => new THREE.Vector2(c.x, c.y));
    outer.holes.push(new THREE.Path(inner.reverse()));
    return layFlat(new THREE.ShapeGeometry(outer));
  });
}

/** Flat dashed hex outline: each edge split into dashes with gaps. */
export function hexDashedRingGeometry(radius: number, width: number, dashesPerEdge = 3): THREE.BufferGeometry {
  return shared(`geo:dash:${radius}:${width}:${dashesPerEdge}`, () => {
    const outer = hexCorners(radius * TILE);
    const inner = hexCorners((radius - width) * TILE);
    const parts: THREE.BufferGeometry[] = [];
    const segs = dashesPerEdge * 2 - 1;
    for (let i = 0; i < 6; i++) {
      const j = (i + 1) % 6;
      for (let s = 0; s < segs; s += 2) {
        const t0 = s / segs;
        const t1 = (s + 1) / segs;
        const lerp = (a: { x: number; y: number }, b: { x: number; y: number }, t: number) =>
          new THREE.Vector2(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t);
        const quad = new THREE.Shape([lerp(outer[i], outer[j], t0), lerp(outer[i], outer[j], t1), lerp(inner[i], inner[j], t1), lerp(inner[i], inner[j], t0)]);
        parts.push(new THREE.ShapeGeometry(quad));
      }
    }
    const merged = mergeGeometries(parts) ?? new THREE.BufferGeometry();
    parts.forEach((p) => p.dispose());
    return layFlat(merged);
  });
}
