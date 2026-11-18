/** All visible units on the 3D board (enemies stay hidden during deployment; dying units play out their death). */

import { hexKey } from '../../engine/hex';
import type { CombatState } from '../../engine/types';
import type { BoardOverlays } from '../../components/board/useBoardOverlays';
import { useGame } from '../../store/gameStore';
import { tileTopY } from '../../ui/layout';
import { Unit3D } from './Unit3D';

export function Units({ combat, o }: { combat: CombatState; o: BoardOverlays }) {
  const view = useGame((s) => s.view);
  const selectedUnitId = useGame((s) => s.selectedUnitId);
  const activeUnitId = useGame((s) => s.activeUnitId);
  const deploying = combat.phase === 'DEPLOY';
  const visible = combat.units.filter((u) => {
    const v = view[u.id];
    // Enemy positions stay hidden until the battle starts.
    return v && (v.alive || v.dying) && !(deploying && u.team === 'enemy');
  });
  return (
    <group>
      {visible.map((u) => {
        const v = view[u.id];
        const tile = combat.tiles[hexKey(v.pos)];
        const k = hexKey(u.pos);
        const targetable = u.id !== selectedUnitId && o.targetKeys.has(k);
        return (
          <Unit3D
            key={u.id}
            unit={u}
            view={v}
            groundY={tile ? tileTopY(tile.terrain, v.pos) : 0}
            selected={u.id === selectedUnitId && v.alive}
            active={u.id === activeUnitId}
            focused={u.id === o.focusEnemyId}
            exhausted={u.id === o.turnUnit?.id && u.team === 'hero' && u.ap === 0 && u.mp === 0}
            targetColor={targetable ? (u.team === 'hero' ? '#86efac' : '#fbbf24') : null}
            targetHovered={targetable && o.hoverKey === k}
          />
        );
      })}
    </group>
  );
}
