/** What an enemy could do on its next turn: where it can walk and which hexes it can hit. */

import { hexesInRange, hexKey, reachableHexes } from './hex';
import { getAbility } from './data/abilities';
import { getStatus } from './data/statuses';
import { canEnterHex, canStopAt, getUnit, inBoard, isPillar, moveCost, statusFlags } from './state';
import { affectedHexes, geometryIssue } from './targeting';
import type { AbilityDef, CombatState } from './types';

export interface ThreatZone {
  /** Hex keys the unit can end a move on (including where it stands). */
  move: Set<string>;
  /** Hex keys its harmful abilities can hit from any of those spots. */
  attack: Set<string>;
}

function isHostile(def: AbilityDef): boolean {
  return def.effects.some(
    (e) => e.type === 'damage' || e.type === 'push' || (e.type === 'status' && getStatus(e.status).harmful),
  );
}

/**
 * Enemies move once (up to their MP, avoiding lava) and then attack, so the threat is every hex a
 * hostile ability could touch from any reachable stopping point. Abilities still on cooldown next
 * turn are left out; rooted units only threaten from where they stand, stunned ones not at all.
 */
export function threatZone(state: CombatState, unitId: string): ThreatZone {
  const zone: ThreatZone = { move: new Set(), attack: new Set() };
  const unit = getUnit(state, unitId);
  if (!unit || !unit.alive) return zone;

  const flags = statusFlags(unit);
  const reach = flags.preventsMove
    ? null
    : reachableHexes(unit.pos, Math.max(0, unit.maxMp + flags.mpBonus - flags.mpPenalty), (h) => canEnterHex(state, h, unit, false), undefined, (h) =>
        moveCost(state, h, unit),
      );
  const spots = reach
    ? [...reach.values()].filter((n) => n.steps === 0 || canStopAt(state, n.hex, unit.id)).map((n) => n.hex)
    : [unit.pos];
  for (const s of spots) zone.move.add(hexKey(s));
  if (flags.preventsAction) return zone;

  const defs = unit.abilities.filter((a) => a.cooldown <= 1).map((a) => getAbility(a.id)).filter(isHostile);
  for (const def of defs) {
    for (const from of spots) {
      const caster = { ...unit, pos: from };
      const targets = def.target === 'self' ? [from] : hexesInRange(from, def.range.max);
      for (const t of targets) {
        if (geometryIssue(state, from, def, t)) continue;
        if (def.target === 'emptyTile') continue;
        for (const h of affectedHexes(state, caster, def, t)) {
          if (inBoard(state, h) && !isPillar(state, h)) zone.attack.add(hexKey(h));
        }
      }
    }
  }
  return zone;
}
