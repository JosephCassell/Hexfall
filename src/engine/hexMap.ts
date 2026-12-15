/**
 * Per-Act Hex-Crawl Map: pure, deterministic generation, Fog of War, scouting,
 * Void-collapse frontier, and softlock-proof BFS reachability to the Act Boss.
 */

import { ACT_FLOORS, actOfRoom, MERCHANT_MIN_ROOM, type ActNumber } from './data/constants';
import { BOSSES } from './data/rooms';
import { hex, hexDistance, hexEquals, hexKey, hexNeighbors, type Hex } from './hex';
import { pick, random, shuffle, weightedPick, type RngHolder } from './rng';
import { combatTags, makeDoor } from './run';
import type { Door, HexMapNode, HexMapState, RoomKind, RoomTheme } from './types';

export const SCOUT_GOLD_COST = 20;
export const ACT_FREE_SCOUTS = 1;
export const SCOUT_RANGE = 3;

export function actBossRoom(act: ActNumber): number {
  return act * ACT_FLOORS;
}

/** How many room transitions remain in `act` from `currentRoom` (including the Act Boss). */
export function stepsRemainingInAct(currentRoom: number, act: ActNumber): number {
  return Math.max(0, actBossRoom(act) - currentRoom);
}

function offsetToAxial(col: number, row: number): Hex {
  return hex(col - Math.floor(row / 2), row);
}

/** Unweighted BFS shortest path distance from `bossHex` across all unvisited nodes. */
function distancesToBoss(
  nodes: Record<string, HexMapNode>,
  bossKey: string,
  extraBlocked?: Set<string>,
): Map<string, number> {
  const dist = new Map<string, number>();
  if (!nodes[bossKey]) return dist;
  dist.set(bossKey, 0);
  const queue: string[] = [bossKey];
  let head = 0;
  while (head < queue.length) {
    const curKey = queue[head++];
    const cur = nodes[curKey];
    const d = dist.get(curKey)!;
    for (const nb of hexNeighbors(cur.hex)) {
      const nbKey = hexKey(nb);
      if (dist.has(nbKey) || extraBlocked?.has(nbKey)) continue;
      const nbNode = nodes[nbKey];
      if (!nbNode || nbNode.visited) continue;
      dist.set(nbKey, d + 1);
      queue.push(nbKey);
    }
  }
  return dist;
}

/**
 * Set of unvisited hex keys the party can step onto right now from `currentHex`.
 * Guaranteed never to soft-lock: every allowed non-boss target has an unvisited path to `bossHex`
 * within `stepsLeft - 1`.
 */
export function reachableHexKeys(map: HexMapState, currentRoom: number): Set<string> {
  const stepsLeft = stepsRemainingInAct(currentRoom, map.act);
  const out = new Set<string>();
  if (stepsLeft <= 0) return out;
  const bossKey = hexKey(map.bossHex);
  const dist = distancesToBoss(map.nodes, bossKey);
  for (const nb of hexNeighbors(map.currentHex)) {
    const key = hexKey(nb);
    const node = map.nodes[key];
    if (!node || node.visited) continue;
    if (key === bossKey) {
      out.add(key);
      continue;
    }
    if (stepsLeft <= 1) continue;
    const d = dist.get(key);
    if (d !== undefined && d <= stepsLeft - 1) out.add(key);
  }
  return out;
}

/** Unvisited hexes (other than the Boss) that can no longer reach the Boss in time — swallowed by the Void. */
export function voidedHexKeys(map: HexMapState, currentRoom: number): Set<string> {
  const stepsLeft = stepsRemainingInAct(currentRoom, map.act);
  const bossKey = hexKey(map.bossHex);
  const dist = distancesToBoss(map.nodes, bossKey);
  const out = new Set<string>();
  for (const [key, node] of Object.entries(map.nodes)) {
    if (node.visited || key === bossKey) continue;
    const d = dist.get(key);
    if (d === undefined || d > Math.max(0, stepsLeft - 1)) out.add(key);
  }
  return out;
}

/** Unvisited, non-void, un-scouted hexes within `SCOUT_RANGE` of the party's current position. */
export function scoutableHexKeys(map: HexMapState, currentRoom: number): Set<string> {
  const voided = voidedHexKeys(map, currentRoom);
  const out = new Set<string>();
  for (const [key, node] of Object.entries(map.nodes)) {
    if (node.visited || node.scouted || voided.has(key)) continue;
    if (hexDistance(map.currentHex, node.hex) <= SCOUT_RANGE) out.add(key);
  }
  return out;
}

/** Refresh a door's tags (and scouted enemies) for `targetRoom` so hints always match what spawns. */
function syncDoorForRoom(door: Door, targetRoom: number, scouted: boolean, bossOverride?: string): Door {
  if (door.kind === 'combat') {
    const theme: RoomTheme = door.theme ?? 'standard';
    const { tags, enemies } = combatTags(targetRoom, door.seed, theme, bossOverride);
    return {
      ...door,
      tags,
      ...(scouted ? { enemies, scouted: true } : {}),
    };
  }
  if (door.kind === 'encounter') {
    if (!scouted) return door;
    if (door.ambush) {
      const { tags, enemies } = combatTags(targetRoom, door.seed, 'standard');
      return {
        ...door,
        tags: ['Scouted: Ambush!', ...tags.filter((t) => t !== 'Skirmish')],
        enemies,
        scouted: true,
      };
    }
    return {
      ...door,
      tags: [door.vault ? 'Scouted: Collapsing Vault' : 'Scouted: safe'],
      scouted: true,
    };
  }
  return door;
}

/**
 * Recompute Fog of War (`revealed`, `glimpsed`) and refresh tags on immediately reachable hexes
 * for `currentRoom + 1` (or `actBossRoom` for the Boss).
 */
export function refreshHexMap(
  map: HexMapState,
  currentRoom: number,
  runBosses?: Record<number, string>,
): HexMapState {
  const nextRoom = currentRoom + 1;
  const bossRoom = actBossRoom(map.act);
  const bossOverride = runBosses?.[bossRoom] ?? BOSSES[bossRoom];
  const reachable = reachableHexKeys(map, currentRoom);
  const visitedNodes = Object.values(map.nodes).filter((n) => n.visited);
  const bossKey = hexKey(map.bossHex);

  const nextNodes: Record<string, HexMapNode> = {};
  for (const [key, node] of Object.entries(map.nodes)) {
    const nearVisited = visitedNodes.some((v) => hexDistance(v.hex, node.hex) <= 1);
    const revealed = node.visited || key === bossKey || node.scouted || nearVisited;
    const glimpsed = !revealed && hexDistance(map.currentHex, node.hex) === 2;
    let door = node.door;
    if (door && (reachable.has(key) || (key === bossKey && node.scouted))) {
      const targetRoom = key === bossKey ? bossRoom : nextRoom;
      door = syncDoorForRoom(door, targetRoom, node.scouted, key === bossKey ? bossOverride : undefined);
    }
    nextNodes[key] = { ...node, revealed, glimpsed, ...(door ? { door } : {}) };
  }
  return { ...map, nodes: nextNodes };
}

/**
 * Generate a fresh hex-crawl map for `act` (`1`, `2`, or `3`).
 * - Act I starts at Room 1 already cleared (9 steps to Boss 10, distance 7 -> 2 detour steps).
 * - Acts II & III start at the Act entryway (10 steps to Boss 20/30, distance 8 -> 2 detour steps).
 */
export function generateHexMap(
  act: ActNumber,
  rng: RngHolder,
  runBosses?: Record<number, string>,
  currentRoom?: number,
): HexMapState {
  const maxCol = act === 1 ? 7 : 8;
  const actStartFloor = (act - 1) * ACT_FLOORS + 1;
  const bossFloor = actBossRoom(act);
  const effectiveCurrentRoom = currentRoom ?? (act === 1 ? 1 : actStartFloor - 1);
  const bossOverride = runBosses?.[bossFloor] ?? BOSSES[bossFloor];

  const startHex = offsetToAxial(0, 0);
  const bossHex = offsetToAxial(maxCol, 0);
  const startKey = hexKey(startHex);
  const bossKey = hexKey(bossHex);

  // Build symmetric horizontal hex island.
  const coords: { col: number; row: number; hex: Hex }[] = [];
  coords.push({ col: 0, row: 0, hex: startHex });
  coords.push({ col: maxCol, row: 0, hex: bossHex });
  for (let col = 1; col <= maxCol - 1; col++) {
    coords.push({ col, row: 0, hex: offsetToAxial(col, 0) });
  }
  for (const row of [-1, 1] as const) {
    for (let col = 0; col <= maxCol - 1; col++) {
      coords.push({ col, row, hex: offsetToAxial(col, row) });
    }
  }
  for (const row of [-2, 2] as const) {
    for (let col = 1; col <= maxCol - 1; col++) {
      coords.push({ col, row, hex: offsetToAxial(col, row) });
    }
  }

  const rawNodes: Record<string, HexMapNode> = {};
  for (const c of coords) {
    const key = hexKey(c.hex);
    const isStart = key === startKey;
    const isBoss = key === bossKey;
    rawNodes[key] = {
      hex: c.hex,
      col: c.col,
      row: c.row,
      kind: isStart ? 'start' : isBoss ? 'boss' : 'combat',
      visited: isStart,
      scouted: false,
      revealed: isStart || isBoss,
      glimpsed: false,
    };
  }

  // Carve 2–3 interior chasm gaps while preserving distance and full reachability.
  const gapCandidates = shuffle(
    rng,
    coords.filter((c) => {
      const k = hexKey(c.hex);
      return (
        k !== startKey &&
        k !== bossKey &&
        hexDistance(c.hex, startHex) > 1 &&
        hexDistance(c.hex, bossHex) > 1 &&
        c.col >= 2 &&
        c.col <= maxCol - 2
      );
    }),
  );

  const stepsAtStart = stepsRemainingInAct(effectiveCurrentRoom, act);
  const targetGaps = act === 1 ? 3 : 4;
  let carved = 0;
  for (const cand of gapCandidates) {
    if (carved >= targetGaps) break;
    const candKey = hexKey(cand.hex);
    const saved = rawNodes[candKey];
    delete rawNodes[candKey];
    const dist = distancesToBoss(rawNodes, bossKey);
    // Verify startHex can still reach bossHex in exactly `maxCol` steps, and no orphaned pockets remain.
    const startNeighborMin = Math.min(
      ...hexNeighbors(startHex).map((nb) => dist.get(hexKey(nb)) ?? Infinity),
    );
    const allReachable = Object.entries(rawNodes).every(
      ([k, n]) => n.visited || k === bossKey || (dist.get(k) ?? Infinity) <= stepsAtStart - 1,
    );
    if (startNeighborMin + 1 === maxCol && allReachable) {
      carved++;
    } else {
      rawNodes[candKey] = saved;
    }
  }

  // Assign room kinds & doors.
  const startRingKeys = hexNeighbors(startHex)
    .map(hexKey)
    .filter((k) => Boolean(rawNodes[k]));
  const bossRingKeys = hexNeighbors(bossHex)
    .map(hexKey)
    .filter((k) => Boolean(rawNodes[k]));

  const assignedKind = new Map<string, RoomKind>();
  const forcedTheme = new Map<string, RoomTheme>();

  // Guarantee Campfire, Merchant, and Combat right before the Boss.
  const preBossKinds = shuffle(rng, ['campfire', 'merchant', 'combat'] as RoomKind[]);
  bossRingKeys.forEach((k, i) => {
    assignedKind.set(k, preBossKinds[i % preBossKinds.length]);
  });

  // Opening fork: at least 1 combat and 1 encounter.
  const openKinds = shuffle(rng, ['combat', 'encounter', random(rng) < 0.5 ? 'combat' : 'encounter'] as RoomKind[]);
  startRingKeys.forEach((k, i) => {
    if (!assignedKind.has(k)) assignedKind.set(k, openKinds[i % openKinds.length]);
  });

  // Interior hexes: place guaranteed mid-Act Campfire, Merchant, and 2 Elites, then fill with Combat/Encounter.
  const interiorKeys = shuffle(
    rng,
    Object.keys(rawNodes).filter((k) => k !== startKey && k !== bossKey && !assignedKind.has(k)),
  );

  const midCamp = interiorKeys.find((k) => rawNodes[k].col >= 3 && rawNodes[k].col <= maxCol - 2);
  if (midCamp) assignedKind.set(midCamp, 'campfire');

  const midMerch = interiorKeys.find(
    (k) => !assignedKind.has(k) && rawNodes[k].col >= 3 && rawNodes[k].col <= maxCol - 2,
  );
  if (midMerch) assignedKind.set(midMerch, 'merchant');

  let elitesPlaced = 0;
  for (const k of interiorKeys) {
    if (elitesPlaced >= 2) break;
    if (assignedKind.has(k) || rawNodes[k].col < 2) continue;
    assignedKind.set(k, 'combat');
    forcedTheme.set(k, 'elite');
    elitesPlaced++;
  }

  // Extra campfire on larger Acts (sometimes).
  if (act >= 2 && random(rng) < 0.65) {
    const extraCamp = interiorKeys.find(
      (k) =>
        !assignedKind.has(k) &&
        rawNodes[k].col >= 2 &&
        rawNodes[k].col <= maxCol - 2 &&
        hexNeighbors(rawNodes[k].hex).every((nb) => assignedKind.get(hexKey(nb)) !== 'campfire'),
    );
    if (extraCamp) assignedKind.set(extraCamp, 'campfire');
  }

  const fillerPool: { item: RoomKind; weight: number }[] = [
    { item: 'combat', weight: 3.1 },
    { item: 'encounter', weight: 2.2 },
    { item: 'campfire', weight: 0.3 },
    { item: 'merchant', weight: 0.25 },
  ];

  for (const k of interiorKeys) {
    if (assignedKind.has(k)) continue;
    const node = rawNodes[k];
    const estRoom = Math.min(bossFloor - 1, effectiveCurrentRoom + Math.max(1, node.col));
    const hasAdjacentService = hexNeighbors(node.hex).some((nb) => {
      const nbKind = assignedKind.get(hexKey(nb));
      return nbKind === 'campfire' || nbKind === 'merchant';
    });
    const pool = fillerPool.filter((entry) => {
      if (entry.item === 'merchant' && estRoom < MERCHANT_MIN_ROOM) return false;
      if ((entry.item === 'campfire' || entry.item === 'merchant') && hasAdjacentService) return false;
      return true;
    });
    assignedKind.set(k, weightedPick(rng, pool));
  }

  // Build doors for every node.
  for (const [k, node] of Object.entries(rawNodes)) {
    if (k === startKey) continue;
    if (k === bossKey) {
      node.kind = 'boss';
      node.door = makeDoor('combat', bossFloor, rng, false, true, bossOverride);
      continue;
    }
    const kind = assignedKind.get(k) ?? 'combat';
    node.kind = kind;
    const estRoom = Math.min(bossFloor - 1, Math.max(actStartFloor, effectiveCurrentRoom + Math.max(1, node.col)));
    node.door = makeDoor(kind, estRoom, rng, false, false, undefined, forcedTheme.get(k));
  }

  const initial: HexMapState = {
    act,
    startHex,
    bossHex,
    currentHex: startHex,
    trail: [startKey],
    nodes: rawNodes,
    freeScouts: ACT_FREE_SCOUTS,
  };

  return refreshHexMap(initial, effectiveCurrentRoom, runBosses);
}

/** Move the party onto `targetKey` if reachable, returning updated map + destination node + target room number. */
export function moveHexMap(
  map: HexMapState,
  targetKey: string,
  currentRoom: number,
  runBosses?: Record<number, string>,
): { map: HexMapState; node: HexMapNode; targetRoom: number } | null {
  const reachable = reachableHexKeys(map, currentRoom);
  if (!reachable.has(targetKey)) return null;
  const node = map.nodes[targetKey];
  if (!node) return null;

  const targetRoom = targetKey === hexKey(map.bossHex) ? actBossRoom(map.act) : currentRoom + 1;
  const updatedNode: HexMapNode = { ...node, visited: true, revealed: true, glimpsed: false };
  const nextMap: HexMapState = {
    ...map,
    currentHex: node.hex,
    trail: [...map.trail, targetKey],
    nodes: { ...map.nodes, [targetKey]: updatedNode },
  };
  return {
    map: refreshHexMap(nextMap, targetRoom, runBosses),
    node: updatedNode,
    targetRoom,
  };
}

/** Scout an unvisited hex within `SCOUT_RANGE`, spending 1 free Scout Flare or `SCOUT_GOLD_COST` gold. */
export function scoutHexOnMap(
  map: HexMapState,
  targetKey: string,
  currentRoom: number,
  gold: number,
  runBosses?: Record<number, string>,
): { map: HexMapState; goldCost: number } | null {
  const scoutable = scoutableHexKeys(map, currentRoom);
  if (!scoutable.has(targetKey)) return null;
  const useFree = map.freeScouts > 0;
  const goldCost = useFree ? 0 : SCOUT_GOLD_COST;
  if (gold < goldCost) return null;

  const node = map.nodes[targetKey];
  if (!node || !node.door) return null;
  const bossRoom = actBossRoom(map.act);
  const bossOverride = runBosses?.[bossRoom] ?? BOSSES[bossRoom];
  const isBoss = targetKey === hexKey(map.bossHex);
  const dist = hexDistance(map.currentHex, node.hex);
  const estRoom = isBoss
    ? bossRoom
    : Math.min(bossRoom - 1, currentRoom + Math.max(1, dist));
  const syncedDoor = syncDoorForRoom(node.door, estRoom, true, isBoss ? bossOverride : undefined);

  const nextMap: HexMapState = {
    ...map,
    freeScouts: useFree ? map.freeScouts - 1 : map.freeScouts,
    nodes: {
      ...map.nodes,
      [targetKey]: {
        ...node,
        scouted: true,
        revealed: true,
        glimpsed: false,
        door: syncedDoor,
      },
    },
  };
  return {
    map: refreshHexMap(nextMap, currentRoom, runBosses),
    goldCost,
  };
}

/** Helper to check if a hex map belongs to the Act of `nextRoom`. */
export function isHexMapForRoom(map: HexMapState | null | undefined, nextRoom: number): map is HexMapState {
  return Boolean(map && map.act === actOfRoom(nextRoom));
}

/** Convenience: pick a random reachable hex (useful for tests/bots). */
export function pickReachableHex(map: HexMapState, currentRoom: number, rng: RngHolder): string | null {
  const keys = [...reachableHexKeys(map, currentRoom)];
  return keys.length > 0 ? pick(rng, keys) : null;
}

export { hexEquals };
