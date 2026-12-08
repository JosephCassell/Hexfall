import { useMemo } from 'react';
import { hexKey, keyToHex, type Hex } from '../engine/hex';
import type { CombatState } from '../engine/types';
import { edgeTopY, tileTopY } from '../ui/layout';

/** World height of each tile's or edge hex's top surface (memoised per room layout). */
export function useHeightOf(combat: CombatState): (h: Hex) => number {
  return useMemo(() => {
    const heights = new Map<string, number>();
    for (const t of Object.values(combat.tiles)) heights.set(hexKey(t.hex), tileTopY(t.terrain, t.hex));
    for (const [k, kind] of Object.entries(combat.edges ?? {})) heights.set(k, edgeTopY(kind, keyToHex(k)));
    return (h: Hex) => heights.get(hexKey(h)) ?? 0;
  }, [combat.tiles, combat.edges]);
}
