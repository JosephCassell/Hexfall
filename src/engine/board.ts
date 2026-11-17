import { axialToPixel, hex, hexDistance, hexesInRange, hexKey, hexNeighbors, ORIGIN, reachableHexes, type Hex } from './hex';
import { pick, randInt, shuffle, type RngHolder } from './rng';
import type { RoomSpec } from './data/rooms';
import type { Tile } from './types';

export interface BoardLayout {
  tiles: Record<string, Tile>;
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

function isConnected(tiles: Record<string, Tile>, start: Hex): boolean {
  const open = (h: Hex) => tiles[hexKey(h)]?.terrain === 'floor';
  const floorCount = Object.values(tiles).filter((t) => t.terrain === 'floor').length;
  return reachableHexes(start, 99, open).size === floorCount;
}

/** Procedural room layout: obstacles only in the middle band so both spawn zones stay open. */
export function generateBoard(rng: RngHolder, spec: RoomSpec, radius: number, heroCount: number): BoardLayout {
  const all = hexesInRange(ORIGIN, radius);
  const heroSpawns = pickSpread(
    all.filter((h) => h.r >= radius - 1),
    heroCount,
    2,
  );
  const bossSpawn = hex(Math.floor(radius / 2), -radius);
  const middle = all.filter((h) => Math.abs(h.r) <= radius - 2);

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
        return t && t.terrain === 'floor' && Math.abs(n.r) <= radius - 2;
      });
      for (const n of around.slice(0, extra)) tiles[hexKey(n)].terrain = 'lava';
    }
    for (let p = 0; p < spec.pits; p++) {
      const free = middle.filter((h) => tiles[hexKey(h)].terrain === 'floor');
      if (free.length === 0) break;
      tiles[hexKey(pick(rng, free))].terrain = 'pit';
    }
    if (isConnected(tiles, heroSpawns[0])) break;
    if (attempt === 79) {
      tiles = Object.fromEntries(all.map((h) => [hexKey(h), { hex: h, terrain: 'floor' as const }]));
    }
  }

  const enemyZone = all.filter(
    (h) => h.r <= -(radius - 2) && tiles[hexKey(h)].terrain === 'floor' && hexKey(h) !== hexKey(bossSpawn),
  );
  return { tiles, heroSpawns, enemySpawns: shuffle(rng, enemyZone), bossSpawn };
}
