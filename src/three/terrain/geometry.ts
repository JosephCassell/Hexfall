/** Procedural geometry for hex tiles, overlays, pillars and pits. Corner math comes from engine/hex. */

import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { hexCorners } from '../../engine/hex';
import { TILE } from '../../ui/layout';
import { shared } from '../resources';

/** Floor slab thickness below its top face. */
export const TILE_DEPTH = 0.5;
const BEVEL = 0.06;

function hexShape(radius: number): THREE.Shape {
  const pts = hexCorners(radius * TILE).map((c) => new THREE.Vector2(c.x, c.y));
  return new THREE.Shape(pts);
}

/** Lay an XY-plane geometry flat on the ground (normal +y). Shape y becomes world -z (symmetric for hexes). */
function layFlat(g: THREE.BufferGeometry): THREE.BufferGeometry {
  g.rotateX(-Math.PI / 2);
  return g;
}

/** Beveled hex prism whose top face sits at y = 0. */
export function tileGeometry(): THREE.BufferGeometry {
  return shared('geo:tile', () => {
    const g = new THREE.ExtrudeGeometry(hexShape(0.95 - BEVEL), {
      depth: TILE_DEPTH,
      bevelEnabled: true,
      bevelThickness: BEVEL,
      bevelSize: BEVEL,
      bevelSegments: 2,
      curveSegments: 1,
    });
    layFlat(g);
    g.translate(0, -(TILE_DEPTH + BEVEL), 0);
    g.computeVertexNormals();
    return g;
  });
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

/**
 * A six-sided stone column whose plinth corners sit on the corners of its hex tile.
 * Lathe segments start at +z, which is a pointy-top corner direction, so 6 segments line up with the tile.
 * Base at y = 0; radii are corner (circum) radii.
 */
export function pillarGeometry(): THREE.BufferGeometry {
  return shared('geo:pillar', () => {
    const profile: [number, number][] = [
      [0, 0],
      [0.95, 0],
      [0.95, 0.16],
      [0.9, 0.22],
      [0.86, 0.3],
      [0.84, 0.36],
      [0.82, 1.3],
      [0.8, 1.6],
      [0.86, 1.7],
      [0.9, 1.78],
      [0.92, 1.94],
      [0, 1.94],
    ];
    const g = new THREE.LatheGeometry(
      profile.map(([r, y]) => new THREE.Vector2(r * TILE, y * TILE)),
      6,
    );
    g.computeVertexNormals();
    return g;
  });
}

/** Open six-sided shaft for a pit, rim at y = 0, aligned with the pointy-top hex. */
export function pitWellGeometry(depth: number): THREE.BufferGeometry {
  return shared(`geo:pit:${depth}`, () => {
    // CylinderGeometry's first vertex points at +z, which is a pointy-top corner direction here.
    const g = new THREE.CylinderGeometry(0.95 * TILE, 0.8 * TILE, depth, 6, 1, true);
    g.translate(0, -depth / 2, 0);
    return g;
  });
}

/** The dark stone plinth the whole board sits on (flat-top hexagon around a pointy-top board). */
export function boardBaseGeometry(circumradius: number, height: number): THREE.BufferGeometry {
  return shared(`geo:base:${circumradius}:${height}`, () => {
    const g = new THREE.CylinderGeometry(circumradius, circumradius * 1.04, height, 6);
    g.rotateY(Math.PI / 6);
    g.translate(0, -height / 2, 0);
    return g;
  });
}
