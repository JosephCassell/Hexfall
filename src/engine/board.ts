import { axialToPixel, hex, hexDistance, hexesInRange, hexKey, hexNeighbors, ORIGIN, reachableHexes, type Hex } from './hex';
import { pick, random, randInt, shuffle, type RngHolder } from './rng';
import type { RoomSpec } from './data/rooms';
import type { EdgeKind, Tile } from './types';

export interface BoardLayout {
  tiles: Record<string, Tile>;
  /** Hexes just outside the board: wall or chasm. */
  edges: Record<string, EdgeKind>;
  heroSpawns: Hex[];
  enemySpawns: Hex[];
  bossSpawn: Hex;
}

function pickSpread(candidates: Hex[], count: number, minGap: number): Hex[] {
  const sorted = candidates.slice().sort((a, b) => Math.abs(axialToPixel(a, 1).x) - Math.abs(axialToPixel(b, 1).x));
  const chosen: Hex[] = [];
  for (const h of sorted) {
    if (chosen.length >= count) break;
    if (chosen.every((c) => hexDistance(c, h) >= minGap)) {
      chosen.push(h);
    }
  }
  for (const h of sorted) if (chosen.length < count && !chosen.includes(h)) chosen.push(h);
  return chosen;
}

/** Ground anyone can cross on foot (spikes hurt, but they don't wall anything off). */
const WALKABLE = new Set<Tile['terrain']>(['floor', 'rubble', 'spikes', 'ley_conduit']);

function isConnected(tiles: Record<string, Tile>, start: Hex): boolean {
  const open = (h: Hex) => WALKABLE.has(tiles[hexKey(h)]?.terrain);
  const count = Object.values(tiles).filter((t) => WALKABLE.has(t.terrain)).length;
  return reachableHexes(start, 99, open).size === count;
}

/** `count` hexes spread evenly by angle around the centre (so enemies surround it). */
function pickAround(candidates: Hex[], count: number): Hex[] {
  const angle = (h: Hex) => {
    const p = axialToPixel(h, 1);
    return Math.atan2(p.y, p.x);
  };
  const sorted = candidates.slice().sort((a, b) => angle(a) - angle(b));
  if (sorted.length <= count) return sorted;
  const chosen: Hex[] = [];
  for (let i = 0; i < count; i++) chosen.push(sorted[Math.floor((i * sorted.length) / count)]);
  return [...chosen, ...sorted.filter((h) => !chosen.includes(h))];
}

/** Which of the six board sides (0–5, by angle) a hex just outside the board belongs to. */
function sideOf(h: Hex): number {
  const p = axialToPixel(h, 1);
  const a = Math.atan2(p.y, p.x) + Math.PI;
  return Math.min(5, Math.floor(a / (Math.PI / 3)));
}

/** The ring just outside the board, split into six sides: walls, chasm, or a mix (at least one of each). */
function generateEdges(rng: RngHolder, radius: number, style: 'walls' | 'chasm' | 'mixed'): Record<string, EdgeKind> {
  let sides: EdgeKind[] = Array.from({ length: 6 }, () => (style === 'chasm' ? 'chasm' : 'wall'));
  if (style === 'mixed') {
    sides = Array.from({ length: 6 }, () => (random(rng) < 0.5 ? 'chasm' : 'wall'));
    if (!sides.includes('chasm')) sides[randInt(rng, 0, 5)] = 'chasm';
    if (!sides.includes('wall')) sides[randInt(rng, 0, 5)] = 'wall';
  }
  const out: Record<string, EdgeKind> = {};
  for (const h of hexesInRange(ORIGIN, radius + 1)) {
    if (hexDistance(h, ORIGIN) === radius + 1) out[hexKey(h)] = sides[sideOf(h)];
  }
  return out;
}

/**
 * Procedural room layout: obstacles only in the middle band so both spawn zones stay open.
 * Ambush: the party starts in the centre seven hexes, obstacles ring them and enemies surround them.
 */
export function generateBoard(rng: RngHolder, spec: RoomSpec, radius: number, heroCount: number, ambush = false): BoardLayout {
  const all = hexesInRange(ORIGIN, radius);
  const heroSpawns = ambush
    ? shuffle(rng, hexesInRange(ORIGIN, 1)).slice(0, heroCount)
    : pickSpread(
        all.filter((h) => h.r >= radius - 1),
        heroCount,
        2,
      );
  const bossSpawn = hex(Math.floor(radius / 2), -radius);
  const inMiddle = (h: Hex) => (ambush ? hexDistance(h, ORIGIN) === 2 : Math.abs(h.r) <= radius - 2);
  const middle = all.filter(inMiddle);

  let tiles: Record<string, Tile> = {};
  for (let attempt = 0; attempt < 80; attempt++) {
    tiles = Object.fromEntries(all.map((h) => [hexKey(h), { hex: h, terrain: 'floor' as const }]));
    for (const h of shuffle(rng, middle).slice(0, spec.pillars)) tiles[hexKey(h)].terrain = 'pillar';
    for (let c = 0; c < spec.lavaClusters; c++) {
      const free = middle.filter((h) => tiles[hexKey(h)].terrain === 'floor');
      if (free.length === 0) break;
      const seed = pick(rng, free);
      tiles[hexKey(seed)].terrain = 'lava';
      const extra = randInt(rng, 0, 2);
      const around = shuffle(rng, hexNeighbors(seed)).filter((n) => {
        const t = tiles[hexKey(n)];
        return t && t.terrain === 'floor' && inMiddle(n);
      });
      for (const n of around.slice(0, extra)) tiles[hexKey(n)].terrain = 'lava';
    }
    for (let p = 0; p < spec.pits; p++) {
      const free = middle.filter((h) => tiles[hexKey(h)].terrain === 'floor');
      if (free.length === 0) break;
      tiles[hexKey(pick(rng, free))].terrain = 'pit';
    }
    // Rubble comes in small patches; spikes and barrels stand alone.
    for (let c = 0; c < (spec.rubble ?? 0); c++) {
      const free = middle.filter((h) => tiles[hexKey(h)].terrain === 'floor');
      if (free.length === 0) break;
      const seed = pick(rng, free);
      tiles[hexKey(seed)].terrain = 'rubble';
      const around = shuffle(rng, hexNeighbors(seed)).filter((n) => {
        const t = tiles[hexKey(n)];
        return t && t.terrain === 'floor' && inMiddle(n);
      });
      for (const n of around.slice(0, randInt(rng, 1, 2))) tiles[hexKey(n)].terrain = 'rubble';
    }
    for (const [kind, n] of [
      ['spikes', spec.spikes ?? 0],
      ['barrel', spec.barrels ?? 0],
      ['ley_conduit', spec.leyConduits ?? 0],
      ['storm_pylon', spec.stormPylons ?? 0],
      ['brazier', spec.braziers ?? 0],
    ] as const) {
      for (let i = 0; i < n; i++) {
        const free = middle.filter((h) => tiles[hexKey(h)].terrain === 'floor');
        if (free.length === 0) break;
        tiles[hexKey(pick(rng, free))].terrain = kind;
      }
    }
    if (isConnected(tiles, heroSpawns[0])) break;
    if (attempt === 79) {
      tiles = Object.fromEntries(all.map((h) => [hexKey(h), { hex: h, terrain: 'floor' as const }]));
    }
  }

  const edges = generateEdges(rng, radius, spec.edges ?? 'walls');
  if (ambush) {
    const ring = (d: number) => all.filter((h) => hexDistance(h, ORIGIN) === d && tiles[hexKey(h)].terrain === 'floor');
    const around = pickAround(ring(3), spec.enemies.length);
    const outer = all.filter((h) => hexDistance(h, ORIGIN) >= 4 && tiles[hexKey(h)].terrain === 'floor');
    return { tiles, edges, heroSpawns, enemySpawns: [...around, ...shuffle(rng, outer)], bossSpawn };
  }
  const enemyZone = all.filter(
    (h) => h.r <= -(radius - 2) && tiles[hexKey(h)].terrain === 'floor' && hexKey(h) !== hexKey(bossSpawn),
  );
  return { tiles, edges, heroSpawns, enemySpawns: shuffle(rng, enemyZone), bossSpawn };
}
