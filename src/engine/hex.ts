/**
 * Hex grid math — axial coordinates (q, r), pointy-top orientation.
 * Reference: https://www.redblobgames.com/grids/hexagons/
 */

import type { AoEShape } from './types';

export interface Hex {
  q: number;
  r: number;
}

export interface Point {
  x: number;
  y: number;
}

const SQRT3 = Math.sqrt(3);

export const ORIGIN: Hex = { q: 0, r: 0 };

/** Pointy-top axial directions, counter-clockwise starting from east. */
export const HEX_DIRECTIONS: readonly Hex[] = [
  { q: 1, r: 0 },
  { q: 1, r: -1 },
  { q: 0, r: -1 },
  { q: -1, r: 0 },
  { q: -1, r: 1 },
  { q: 0, r: 1 },
];

export function hex(q: number, r: number): Hex {
  // `+ 0` normalises negative zero so keys stay stable.
  return { q: q + 0, r: r + 0 };
}

export function hexKey(h: Hex): string {
  return `${h.q},${h.r}`;
}

export function keyToHex(key: string): Hex {
  const [q, r] = key.split(',').map(Number);
  return hex(q, r);
}

export function hexEquals(a: Hex, b: Hex): boolean {
  return a.q === b.q && a.r === b.r;
}

export function hexAdd(a: Hex, b: Hex): Hex {
  return hex(a.q + b.q, a.r + b.r);
}

export function hexSubtract(a: Hex, b: Hex): Hex {
  return hex(a.q - b.q, a.r - b.r);
}

export function hexScale(a: Hex, k: number): Hex {
  return hex(a.q * k, a.r * k);
}

export function hexNeighbor(h: Hex, direction: number): Hex {
  return hexAdd(h, HEX_DIRECTIONS[((direction % 6) + 6) % 6]);
}

export function hexNeighbors(h: Hex): Hex[] {
  return HEX_DIRECTIONS.map((d) => hexAdd(h, d));
}

export function hexLength(h: Hex): number {
  return (Math.abs(h.q) + Math.abs(h.r) + Math.abs(-h.q - h.r)) / 2;
}

export function hexDistance(a: Hex, b: Hex): number {
  return hexLength(hexSubtract(a, b));
}

/** Round fractional axial coordinates to the nearest hex (via cube rounding). */
export function hexRound(fq: number, fr: number): Hex {
  const fs = -fq - fr;
  let q = Math.round(fq);
  let r = Math.round(fr);
  const s = Math.round(fs);
  const dq = Math.abs(q - fq);
  const dr = Math.abs(r - fr);
  const ds = Math.abs(s - fs);
  if (dq > dr && dq > ds) q = -r - s;
  else if (dr > ds) r = -q - s;
  return hex(q, r);
}

function lineWithNudge(a: Hex, b: Hex, eps: number): Hex[] {
  const n = hexDistance(a, b);
  if (n === 0) return [a];
  const aq = a.q + eps;
  const ar = a.r + eps;
  const bq = b.q + eps;
  const br = b.r + eps;
  const out: Hex[] = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    out.push(hexRound(aq + (bq - aq) * t, ar + (br - ar) * t));
  }
  return out;
}

/** Hexes on the straight line from a to b, inclusive of both ends. */
export function hexLine(a: Hex, b: Hex): Hex[] {
  return lineWithNudge(a, b, 1e-6);
}

/**
 * A ray of `length` hexes starting next to `from`, heading toward `toward`
 * (extrapolated past it if needed). `stop` truncates the ray before a hex.
 */
export function hexRay(from: Hex, toward: Hex, length: number, stop?: (h: Hex) => boolean): Hex[] {
  const n = hexDistance(from, toward);
  if (n === 0 || length <= 0) return [];
  const scale = Math.max(length, n) / n;
  const end = hexRound(from.q + (toward.q - from.q) * scale, from.r + (toward.r - from.r) * scale);
  const out: Hex[] = [];
  for (const h of hexLine(from, end).slice(1)) {
    if (out.length >= length) break;
    if (stop && stop(h)) break;
    out.push(h);
  }
  return out;
}

export function hexesInRange(center: Hex, n: number): Hex[] {
  const out: Hex[] = [];
  for (let q = -n; q <= n; q++) {
    const rMin = Math.max(-n, -q - n);
    const rMax = Math.min(n, -q + n);
    for (let r = rMin; r <= rMax; r++) out.push(hex(center.q + q, center.r + r));
  }
  return out;
}

export function hexRing(center: Hex, radius: number): Hex[] {
  if (radius === 0) return [center];
  const out: Hex[] = [];
  let h = hexAdd(center, hexScale(HEX_DIRECTIONS[4], radius));
  for (let side = 0; side < 6; side++) {
    for (let step = 0; step < radius; step++) {
      out.push(h);
      h = hexNeighbor(h, side);
    }
  }
  return out;
}

/** A 3-hex cleave: the (adjacent) target plus the two hexes adjacent to both caster and target. */
export function hexArc(caster: Hex, target: Hex): Hex[] {
  const flanks = hexNeighbors(caster).filter((n) => hexDistance(n, target) === 1);
  return [target, ...flanks];
}

/** Pointy-top axial -> pixel (hex center). */
export function axialToPixel(h: Hex, size: number): Point {
  return {
    x: size * (SQRT3 * h.q + (SQRT3 / 2) * h.r),
    y: size * (1.5 * h.r),
  };
}

/** Pointy-top pixel -> axial (rounded). */
export function pixelToAxial(p: Point, size: number): Hex {
  const q = ((SQRT3 / 3) * p.x - (1 / 3) * p.y) / size;
  const r = ((2 / 3) * p.y) / size;
  return hexRound(q, r);
}

/** Corner offsets of a pointy-top hex relative to its center (`flat` rotates by 30° for frames). */
export function hexCorners(size: number, flat = false): Point[] {
  const out: Point[] = [];
  for (let i = 0; i < 6; i++) {
    const angle = (Math.PI / 180) * (60 * i - (flat ? 0 : 30));
    out.push({ x: size * Math.cos(angle), y: size * Math.sin(angle) });
  }
  return out;
}

export function hexPolygonPoints(size: number, flat = false): string {
  return hexCorners(size, flat)
    .map((c) => `${c.x.toFixed(2)},${c.y.toFixed(2)}`)
    .join(' ');
}

/** Pixel width/height of a full pointy-top board of `radius`. */
export function boardPixelSize(radius: number, cellSize: number): { width: number; height: number } {
  return { width: SQRT3 * cellSize * (2 * radius + 1), height: cellSize * (3 * radius + 2) };
}

/** Circumradius of the flat-topped hexagon that encloses a pointy-top board of `radius`. */
export function boardFrameSize(radius: number, cellSize: number, padding: number): number {
  return (((1.5 * radius + 1) * cellSize + padding) * 2) / SQRT3;
}

/** Index of the hex direction that best matches the vector from `from` to `to` (-1 if equal). */
export function directionBetween(from: Hex, to: Hex): number {
  if (hexEquals(from, to)) return -1;
  const a = axialToPixel(from, 1);
  const b = axialToPixel(to, 1);
  const vx = b.x - a.x;
  const vy = b.y - a.y;
  let best = 0;
  let bestDot = -Infinity;
  HEX_DIRECTIONS.forEach((d, i) => {
    const p = axialToPixel(d, 1);
    const dot = p.x * vx + p.y * vy;
    if (dot > bestDot + 1e-9) {
      bestDot = dot;
      best = i;
    }
  });
  return best;
}

/**
 * Line of sight from `from` to `to`; only hexes strictly between the endpoints
 * can block. Lines grazing a hex edge are tested both ways and pass if either is clear.
 */
export function hasLineOfSight(from: Hex, to: Hex, blocks: (h: Hex) => boolean): boolean {
  if (hexDistance(from, to) <= 1) return true;
  const clear = (line: Hex[]) => line.slice(1, -1).every((h) => !blocks(h));
  return clear(lineWithNudge(from, to, 1e-6)) || clear(lineWithNudge(from, to, -1e-6));
}

export interface ReachNode {
  hex: Hex;
  steps: number;
  prev: string | null;
  weight: number;
}

/**
 * Dijkstra flood fill limited to `maxSteps` MP. Every step costs 1 MP unless `stepCost` says otherwise
 * (`steps` is the MP spent); hazardous hexes add a tiny tie-break weight so equal-cost safe routes are preferred.
 */
export function reachableHexes(
  start: Hex,
  maxSteps: number,
  canEnter: (h: Hex) => boolean,
  isHazard?: (h: Hex) => boolean,
  stepCost?: (h: Hex) => number,
): Map<string, ReachNode> {
  const startKey = hexKey(start);
  const nodes = new Map<string, ReachNode>([[startKey, { hex: start, steps: 0, prev: null, weight: 0 }]]);
  const open: string[] = [startKey];
  const done = new Set<string>();
  while (open.length > 0) {
    let bi = 0;
    for (let i = 1; i < open.length; i++) {
      const ni = nodes.get(open[i]);
      const nb = nodes.get(open[bi]);
      if (ni && nb && ni.weight < nb.weight) bi = i;
    }
    const key = open.splice(bi, 1)[0];
    if (done.has(key)) continue;
    done.add(key);
    const cur = nodes.get(key);
    if (!cur || cur.steps >= maxSteps) continue;
    for (const n of hexNeighbors(cur.hex)) {
      const nk = hexKey(n);
      if (done.has(nk) || !canEnter(n)) continue;
      const cost = stepCost ? stepCost(n) : 1;
      if (cur.steps + cost > maxSteps) continue;
      const weight = cur.weight + cost + (isHazard && isHazard(n) ? 0.01 : 0);
      const existing = nodes.get(nk);
      if (!existing || weight < existing.weight) {
        nodes.set(nk, { hex: n, steps: cur.steps + cost, prev: key, weight });
        open.push(nk);
      }
    }
  }
  return nodes;
}

/** Path from the flood-fill origin to `targetKey`, excluding the origin. */
export function pathFromReach(nodes: Map<string, ReachNode>, targetKey: string): Hex[] {
  const out: Hex[] = [];
  let cur = nodes.get(targetKey);
  while (cur && cur.prev !== null) {
    out.push(cur.hex);
    cur = nodes.get(cur.prev);
  }
  return out.reverse();
}

export interface AStarOptions {
  /** Succeed once adjacent to the goal instead of on it (goal may be occupied). */
  stopAdjacent?: boolean;
  stepCost?: (h: Hex) => number;
  maxIterations?: number;
}

/** A* pathfinding. Returns the path excluding `start`, or null if unreachable. */
export function aStar(
  start: Hex,
  goal: Hex,
  canEnter: (h: Hex) => boolean,
  options: AStarOptions = {},
): Hex[] | null {
  const stepCost = options.stepCost ?? (() => 1);
  const maxIterations = options.maxIterations ?? 5000;
  const isGoal = (h: Hex) => (options.stopAdjacent ? hexDistance(h, goal) <= 1 : hexEquals(h, goal));
  const heuristic = (h: Hex) => Math.max(0, hexDistance(h, goal) - (options.stopAdjacent ? 1 : 0));

  const startKey = hexKey(start);
  if (isGoal(start)) return [];
  const g = new Map<string, number>([[startKey, 0]]);
  const cameFrom = new Map<string, string>();
  const hexes = new Map<string, Hex>([[startKey, start]]);
  const closed = new Set<string>();
  const open: Array<{ key: string; f: number }> = [{ key: startKey, f: heuristic(start) }];

  let iterations = 0;
  while (open.length > 0 && iterations++ < maxIterations) {
    let bi = 0;
    for (let i = 1; i < open.length; i++) if (open[i].f < open[bi].f) bi = i;
    const { key } = open.splice(bi, 1)[0];
    if (closed.has(key)) continue;
    closed.add(key);
    const cur = hexes.get(key);
    if (!cur) continue;
    if (isGoal(cur)) {
      const path: Hex[] = [];
      let k: string | undefined = key;
      while (k !== undefined && k !== startKey) {
        const h = hexes.get(k);
        if (h) path.push(h);
        k = cameFrom.get(k);
      }
      return path.reverse();
    }
    const baseG = g.get(key) ?? 0;
    for (const n of hexNeighbors(cur)) {
      const nk = hexKey(n);
      if (closed.has(nk) || !canEnter(n)) continue;
      const ng = baseG + stepCost(n);
      if (ng < (g.get(nk) ?? Infinity)) {
        g.set(nk, ng);
        cameFrom.set(nk, key);
        hexes.set(nk, n);
        open.push({ key: nk, f: ng + heuristic(n) });
      }
    }
  }
  return null;
}

export interface PushResult {
  /** Hexes the unit moves into, in order. */
  path: Hex[];
  /** The hex that stopped the push early, if any. */
  blockedBy: Hex | null;
}

/** Knockback trajectory: up to `distance` steps in `direction`, stopping before blocked hexes. */
export function pushPath(start: Hex, direction: number, distance: number, isBlocked: (h: Hex) => boolean): PushResult {
  const path: Hex[] = [];
  let cur = start;
  for (let i = 0; i < distance; i++) {
    const next = hexNeighbor(cur, direction);
    if (isBlocked(next)) return { path, blockedBy: next };
    path.push(next);
    cur = next;
  }
  return { path, blockedBy: null };
}

export interface ShapeContext {
  inBounds: (h: Hex) => boolean;
  /** Hexes that stop line-shaped effects (e.g. pillars). */
  blocksLine: (h: Hex) => boolean;
}

/** Geometric AoE footprint for non-unit-dependent shapes (chain is resolved by the combat engine). */
export function shapeHexes(shape: AoEShape, caster: Hex, target: Hex, ctx: ShapeContext): Hex[] {
  switch (shape.kind) {
    case 'single':
    case 'chain':
      return [target];
    case 'radius':
      return hexesInRange(target, shape.radius).filter(
        (h) => ctx.inBounds(h) && !ctx.blocksLine(h) && !(shape.excludeCenter && hexEquals(h, target)),
      );
    case 'line':
      return hexRay(caster, target, shape.length, (h) => !ctx.inBounds(h) || ctx.blocksLine(h));
    case 'arc':
      return hexArc(caster, target).filter((h) => ctx.inBounds(h) && !ctx.blocksLine(h));
  }
}
