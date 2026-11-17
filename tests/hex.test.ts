import { describe, expect, it } from 'vitest';
import {
  aStar,
  directionBetween,
  hasLineOfSight,
  hex,
  hexDistance,
  hexEquals,
  hexesInRange,
  hexKey,
  hexLine,
  hexNeighbors,
  hexRay,
  hexRing,
  keyToHex,
  ORIGIN,
  pathFromReach,
  pushPath,
  reachableHexes,
  shapeHexes,
} from '../src/engine/hex';

describe('hex math', () => {
  it('measures distance in hex steps', () => {
    expect(hexDistance(ORIGIN, ORIGIN)).toBe(0);
    expect(hexDistance(ORIGIN, hex(1, 0))).toBe(1);
    expect(hexDistance(ORIGIN, hex(3, -1))).toBe(3);
    expect(hexDistance(hex(-2, 2), hex(2, -2))).toBe(4);
  });

  it('round-trips keys', () => {
    const h = hex(-3, 2);
    expect(hexEquals(keyToHex(hexKey(h)), h)).toBe(true);
  });

  it('counts hexes in range and on rings', () => {
    expect(hexesInRange(ORIGIN, 1)).toHaveLength(7);
    expect(hexesInRange(ORIGIN, 4)).toHaveLength(61);
    expect(hexRing(ORIGIN, 0)).toHaveLength(1);
    expect(hexRing(ORIGIN, 2)).toHaveLength(12);
    expect(hexRing(ORIGIN, 3).every((h) => hexDistance(h, ORIGIN) === 3)).toBe(true);
    expect(hexNeighbors(ORIGIN).every((h) => hexDistance(h, ORIGIN) === 1)).toBe(true);
  });

  it('draws inclusive straight lines', () => {
    const line = hexLine(ORIGIN, hex(3, 0));
    expect(line.map(hexKey)).toEqual(['0,0', '1,0', '2,0', '3,0'].map((k) => hexKey(keyToHex(k))));
    expect(hexLine(hex(1, 1), hex(1, 1))).toHaveLength(1);
  });

  it('extends rays past the aim point and stops at blockers', () => {
    expect(hexRay(ORIGIN, hex(1, 0), 3).map(hexKey)).toEqual([hex(1, 0), hex(2, 0), hex(3, 0)].map(hexKey));
    expect(hexRay(ORIGIN, hex(1, 0), 3, (h) => h.q === 2)).toHaveLength(1);
  });

  it('finds the facing direction between hexes', () => {
    expect(directionBetween(ORIGIN, hex(1, 0))).toBe(0);
    expect(directionBetween(ORIGIN, hex(0, -1))).toBe(2);
    expect(directionBetween(ORIGIN, hex(-1, 0))).toBe(3);
    expect(directionBetween(ORIGIN, hex(0, 1))).toBe(5);
    expect(directionBetween(ORIGIN, ORIGIN)).toBe(-1);
  });
});

describe('line of sight', () => {
  const pillarAt = (p: { q: number; r: number }) => (h: { q: number; r: number }) => hexEquals(h, p);

  it('is blocked by a hex strictly between the endpoints', () => {
    expect(hasLineOfSight(ORIGIN, hex(3, 0), pillarAt(hex(1, 0)))).toBe(false);
    expect(hasLineOfSight(ORIGIN, hex(3, 0), () => false)).toBe(true);
  });

  it('ignores blockers on the endpoints and always sees adjacent hexes', () => {
    expect(hasLineOfSight(ORIGIN, hex(3, 0), pillarAt(hex(3, 0)))).toBe(true);
    expect(hasLineOfSight(ORIGIN, hex(1, 0), () => true)).toBe(true);
  });

  it('passes a line grazing an edge when either side is clear', () => {
    // (0,0) -> (2,-1) runs exactly between (1,0) and (1,-1).
    expect(hasLineOfSight(ORIGIN, hex(2, -1), pillarAt(hex(1, 0)))).toBe(true);
    expect(hasLineOfSight(ORIGIN, hex(2, -1), pillarAt(hex(1, -1)))).toBe(true);
    expect(hasLineOfSight(ORIGIN, hex(2, -1), (h) => hexEquals(h, hex(1, 0)) || hexEquals(h, hex(1, -1)))).toBe(false);
  });
});

describe('pathing', () => {
  it('flood fills up to the step limit', () => {
    const reach = reachableHexes(ORIGIN, 1, () => true);
    expect(reach.size).toBe(7);
    const two = reachableHexes(ORIGIN, 2, () => true);
    expect(two.size).toBe(19);
  });

  it('routes around walls and rebuilds the path', () => {
    const wall = (h: { q: number; r: number }) => h.q === 1 && h.r >= -1 && h.r <= 0;
    const reach = reachableHexes(ORIGIN, 4, (h) => !wall(h) && hexDistance(h, ORIGIN) <= 4);
    const target = hex(2, 0);
    const path = pathFromReach(reach, hexKey(target));
    expect(path.length).toBeGreaterThan(2);
    expect(hexEquals(path[path.length - 1], target)).toBe(true);
    expect(path.some(wall)).toBe(false);
  });

  it('prefers safe routes over hazards of equal length', () => {
    const hazard = (h: { q: number; r: number }) => hexEquals(h, hex(1, 0));
    const reach = reachableHexes(ORIGIN, 3, () => true, hazard);
    // (1,0) is on one of the two shortest routes to (2,-1); the other goes through (1,-1).
    const path = pathFromReach(reach, hexKey(hex(2, -1)));
    expect(path).toHaveLength(2);
    expect(path.some(hazard)).toBe(false);
  });

  it('A* finds a path and can stop adjacent to an occupied goal', () => {
    const goal = hex(3, 0);
    const path = aStar(ORIGIN, goal, (h) => hexDistance(h, ORIGIN) <= 4);
    expect(path && hexEquals(path[path.length - 1], goal)).toBe(true);
    const adj = aStar(ORIGIN, goal, (h) => !hexEquals(h, goal) && hexDistance(h, ORIGIN) <= 4, { stopAdjacent: true });
    expect(adj && hexDistance(adj[adj.length - 1], goal)).toBe(1);
    expect(aStar(ORIGIN, goal, (h) => hexEquals(h, ORIGIN))).toBeNull();
  });
});

describe('push paths and shapes', () => {
  it('stops before the first blocked hex', () => {
    expect(pushPath(ORIGIN, 0, 3, () => false)).toEqual({ path: [hex(1, 0), hex(2, 0), hex(3, 0)], blockedBy: null });
    expect(pushPath(ORIGIN, 0, 3, (h) => h.q === 2)).toEqual({ path: [hex(1, 0)], blockedBy: hex(2, 0) });
  });

  it('builds radius, line and arc footprints', () => {
    const ctx = { inBounds: () => true, blocksLine: () => false };
    expect(shapeHexes({ kind: 'radius', radius: 1 }, ORIGIN, ORIGIN, ctx)).toHaveLength(7);
    expect(shapeHexes({ kind: 'radius', radius: 1, excludeCenter: true }, ORIGIN, ORIGIN, ctx)).toHaveLength(6);
    expect(shapeHexes({ kind: 'line', length: 4 }, ORIGIN, hex(1, 0), ctx)).toHaveLength(4);
    expect(shapeHexes({ kind: 'arc' }, ORIGIN, hex(1, 0), ctx)).toHaveLength(3);
    const blocked = { inBounds: () => true, blocksLine: (h: { q: number; r: number }) => h.q === 2 };
    expect(shapeHexes({ kind: 'line', length: 4 }, ORIGIN, hex(1, 0), blocked)).toHaveLength(1);
  });
});
