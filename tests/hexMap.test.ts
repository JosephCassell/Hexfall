import { describe, expect, it } from 'vitest';
import { hexDistance, hexKey, hexNeighbors } from '../src/engine/hex';
import {
  ACT_FREE_SCOUTS,
  actBossRoom,
  generateHexMap,
  moveHexMap,
  pickReachableHex,
  reachableHexKeys,
  SCOUT_GOLD_COST,
  SCOUT_RANGE,
  scoutableHexKeys,
  scoutHexOnMap,
  voidedHexKeys,
} from '../src/engine/hexMap';
import { rollRunBosses } from '../src/engine/data/rooms';

describe('hexMap', () => {
  it('generates deterministic per-act maps with pre-boss campfire and merchant', () => {
    for (const act of [1, 2, 3] as const) {
      const a = generateHexMap(act, { rng: 100 + act });
      const b = generateHexMap(act, { rng: 100 + act });
      expect(a).toEqual(b);
      expect(a.act).toBe(act);
      expect(a.freeScouts).toBe(ACT_FREE_SCOUTS);
      expect(a.nodes[hexKey(a.startHex)].visited).toBe(true);
      expect(a.nodes[hexKey(a.bossHex)].kind).toBe('boss');

      const bossNeighbors = hexNeighbors(a.bossHex)
        .map((nb) => a.nodes[hexKey(nb)])
        .filter(Boolean);
      const kinds = bossNeighbors.map((n) => n.kind);
      expect(kinds).toContain('campfire');
      expect(kinds).toContain('merchant');
      expect(kinds).toContain('combat');
    }
  });

  it('never soft-locks across random walks in all three acts', () => {
    for (let seed = 1; seed <= 30; seed++) {
      const rng = { rng: seed * 17 };
      const runBosses = rollRunBosses(rng);
      for (const act of [1, 2, 3] as const) {
        let room = act === 1 ? 1 : (act - 1) * 10;
        let map = generateHexMap(act, rng, runBosses, room);
        const bossKey = hexKey(map.bossHex);

        while (hexKey(map.currentHex) !== bossKey) {
          const nextKey = pickReachableHex(map, room, rng);
          expect(nextKey).not.toBeNull();
          const moved = moveHexMap(map, nextKey!, room, runBosses);
          expect(moved).not.toBeNull();
          map = moved!.map;
          room = moved!.targetRoom;
          expect(room).toBeLessThanOrEqual(actBossRoom(act));
        }

        expect(room).toBe(actBossRoom(act));
        expect(reachableHexKeys(map, room).size).toBe(0);
      }
    }
  });

  it('swallows unreachable hexes into the Void as detour slack runs out', () => {
    const map = generateHexMap(1, { rng: 7 });
    const startVoided = voidedHexKeys(map, 1);
    expect(startVoided.size).toBe(0);

    // Move onto a side neighbor first (spends 1 detour step) and then another room at room=8 (1 step before boss).
    const first = [...reachableHexKeys(map, 1)].find((k) => hexDistance(map.nodes[k].hex, map.bossHex) === 7);
    expect(first).toBeDefined();
    const afterStep = moveHexMap(map, first!, 1)!;
    // At room 9 (stepsLeft = 1), every non-boss unvisited hex is Void-swallowed.
    const lateVoided = voidedHexKeys(afterStep.map, 9);
    for (const [k, n] of Object.entries(afterStep.map.nodes)) {
      if (!n.visited && k !== hexKey(afterStep.map.bossHex)) {
        expect(lateVoided.has(k)).toBe(true);
      }
    }
  });

  it('scouts within range using free charges first and then gold, revealing enemies', () => {
    let map = generateHexMap(1, { rng: 12 });
    const targets = [...scoutableHexKeys(map, 1)];
    expect(targets.length).toBeGreaterThan(0);

    // Pick a distant combat hex (distance 2 or 3) to test Fog-of-War reveal + enemy roster.
    const combatTarget =
      targets.find((k) => {
        const n = map.nodes[k];
        return n.kind === 'combat' && hexDistance(map.currentHex, n.hex) >= 2;
      }) ?? targets[0];

    const freeRes = scoutHexOnMap(map, combatTarget, 1, 0);
    expect(freeRes).not.toBeNull();
    expect(freeRes!.goldCost).toBe(0);
    expect(freeRes!.map.freeScouts).toBe(0);
    expect(freeRes!.map.nodes[combatTarget].scouted).toBe(true);
    expect(freeRes!.map.nodes[combatTarget].revealed).toBe(true);
    if (freeRes!.map.nodes[combatTarget].kind === 'combat') {
      expect(freeRes!.map.nodes[combatTarget].door?.enemies?.length).toBeGreaterThan(0);
    }

    map = freeRes!.map;
    const nextTarget = [...scoutableHexKeys(map, 1)][0];
    expect(nextTarget).toBeDefined();
    // Without enough gold, scouting fails.
    expect(scoutHexOnMap(map, nextTarget, 1, SCOUT_GOLD_COST - 1)).toBeNull();
    // With gold, scouting succeeds.
    const paidRes = scoutHexOnMap(map, nextTarget, 1, SCOUT_GOLD_COST);
    expect(paidRes).not.toBeNull();
    expect(paidRes!.goldCost).toBe(SCOUT_GOLD_COST);

    // Beyond SCOUT_RANGE is never scoutable.
    const far = Object.entries(map.nodes).find(([, n]) => hexDistance(map.currentHex, n.hex) > SCOUT_RANGE);
    if (far) {
      expect(scoutHexOnMap(map, far[0], 1, 999)).toBeNull();
    }
  });
});
