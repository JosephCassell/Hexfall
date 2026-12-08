/**
 * Everything the board highlights for the player, derived from combat + UI state.
 * Pure derivation from the stores (no rendering), consumed by the 3D scene and its DOM label layer.
 */

import { useMemo } from 'react';
import { consumableAbilityFor, heroMoveOptions, previewAbility, previewConsumable, type AbilityPreview, type MoveOptions } from '../../engine/combat';
import { getStatus } from '../../engine/data/statuses';
import { hexEquals, hexesInRange, hexKey, hexLine, pathFromReach, type Hex } from '../../engine/hex';
import { activeFeatureAt, activeUnit, deployHexes, getUnit, inBoard, isBoardEdge, isPillar, unitAt } from '../../engine/state';
import { threatZone, type ThreatZone } from '../../engine/threat';
import { abilityAt, canAimAtEdge, effectiveRange, geometryIssue, targetIssue, validTargets } from '../../engine/targeting';
import type { AbilityDef, AbilityInstance, CombatState, Unit } from '../../engine/types';
import { useGame } from '../../store/gameStore';
import { tutorialCastOnly } from '../../tutorial/script';

export function isSupportAbility(def: AbilityDef): boolean {
  return !def.effects.some(
    (e) => e.type === 'damage' || e.type === 'push' || (e.type === 'status' && getStatus(e.status).harmful) || e.type === 'trap',
  );
}

export interface HoverIssue {
  text: string;
  /** The hex that blocks the sight line / path, if any. */
  blocker: Hex | undefined;
  /** Draw a crossed-out sight line from caster to hover hex. */
  sight: boolean;
}

export interface BoardOverlays {
  deploying: boolean;
  turnUnit: Unit | undefined;
  /** It's the selected hero's turn and nothing is animating. */
  canInteract: boolean;
  selected: Unit | undefined;
  entry: { inst: AbilityInstance; def: AbilityDef } | null;
  hoverKey: string | null;
  moveOpts: MoveOptions | null;
  movePath: Hex[] | null;
  targetKeys: Set<string>;
  blockedKeys: string[];
  preview: AbilityPreview | null;
  hoverIssue: HoverIssue | null;
  focusEnemyId: string | null;
  threat: ThreatZone | null;
  deployZone: Hex[];
  exitZone: Hex[];
  collapseZone: Hex[];
  /** The selected ability only helps (heal/shield/buff): previews are green instead of red. */
  support: boolean;
}

export function useBoardOverlays(combat: CombatState): BoardOverlays {
  const selectedUnitId = useGame((s) => s.selectedUnitId);
  const selectedAbility = useGame((s) => s.selectedAbility);
  const selectedConsumable = useGame((s) => s.selectedConsumable);
  const selectedZeal = useGame((s) => s.selectedZeal);
  const selectedStance = useGame((s) => s.selectedStance);
  const hoverHex = useGame((s) => s.hoverHex);
  const hoverPath = useGame((s) => s.hoverPath);
  const isAnimating = useGame((s) => s.isAnimating);
  const inspectUnitId = useGame((s) => s.inspectUnitId);
  const tutorial = useGame((s) => s.tutorial);

  const deploying = combat.phase === 'DEPLOY';
  const turnUnit = activeUnit(combat);
  const canInteract = !isAnimating && combat.phase === 'COMBAT' && !!turnUnit && turnUnit.team === 'hero' && turnUnit.id === selectedUnitId;
  const selected = selectedUnitId ? getUnit(combat, selectedUnitId) : undefined;
  const entry = useMemo(() => {
    if (!selected || !selected.alive) return null;
    if (selectedAbility !== null) return abilityAt(selected, selectedAbility);
    if (selectedConsumable !== null) {
      const item = (selected.consumables ?? []).find((c) => c.uid === selectedConsumable);
      const def = item ? consumableAbilityFor(selected, item.defId) : null;
      return def ? { inst: { id: def.id, level: 1, cooldown: 0 }, def } : null;
    }
    return null;
  }, [selected, selectedAbility, selectedConsumable]);
  const zealBoost = entry?.def.variableZeal
    ? Math.max(0, Math.min(Math.max(0, (selected?.zeal ?? 0) - (entry.def.zealCost ?? 0)), selectedZeal))
    : 0;
  const stanceChoice = entry?.def.variableStance && selectedStance && selectedStance !== (selected?.stance ?? 'sentinel') ? selectedStance : undefined;
  const hoverKey = hoverHex ? hexKey(hoverHex) : null;

  const moveOpts = useMemo(
    () => (canInteract && selected && selected.alive && !entry ? heroMoveOptions(combat, selected.id) : null),
    [canInteract, combat, selected, entry],
  );
  const targetKeys = useMemo(() => {
    if (!canInteract || !selected || !entry) return new Set<string>();
    // Tutorial: while the Mage's spells are locked to the barrel, only the barrel shows as a target.
    const only = selectedAbility !== null ? tutorialCastOnly(tutorial, combat, selected) : null;
    return new Set(validTargets(combat, selected, entry.def).filter((h) => !only || hexEquals(h, only)).map(hexKey));
  }, [canInteract, combat, selected, entry, selectedAbility, tutorial]);
  const preview = useMemo(() => {
    if (!canInteract || !selected || !hoverHex || !hoverKey || !targetKeys.has(hoverKey)) return null;
    if (selectedAbility !== null) return previewAbility(combat, selected.id, selectedAbility, hoverHex, zealBoost, stanceChoice);
    if (selectedConsumable !== null) return previewConsumable(combat, selected.id, selectedConsumable, hoverHex);
    return null;
  }, [canInteract, combat, selected, selectedAbility, selectedConsumable, zealBoost, stanceChoice, hoverHex, hoverKey, targetKeys]);
  /** In-range hexes the ability can't reach because of terrain (line of sight / blocked path). */
  const blockedKeys = useMemo(() => {
    if (!canInteract || !selected || !entry || entry.def.target === 'self') return [] as string[];
    const edgeOk = canAimAtEdge(entry.def, selected);
    return hexesInRange(selected.pos, effectiveRange(entry.def, selected).max)
      .filter((hx) => (inBoard(combat, hx) || (edgeOk && isBoardEdge(combat, hx))) && !isPillar(combat, hx) && !targetKeys.has(hexKey(hx)))
      .filter((hx) => {
        const why = geometryIssue(combat, selected.pos, entry.def, hx, selected);
        return why === 'No line of sight' || why === 'Path is blocked';
      })
      .map(hexKey);
  }, [canInteract, combat, selected, entry, targetKeys]);
  const hoverIssue = useMemo((): HoverIssue | null => {
    if (!canInteract || !selected || !entry || !hoverHex || !hoverKey || targetKeys.has(hoverKey)) return null;
    const onKnownHex = !!combat.tiles[hoverKey] || (canAimAtEdge(entry.def, selected) && isBoardEdge(combat, hoverHex));
    if (!onKnownHex || hexEquals(hoverHex, selected.pos)) return null;
    const why = targetIssue(combat, selected, entry.def, hoverHex);
    // Far-away empty hexes are obviously out of range; only explain it when pointing at a unit or vault feature.
    if (!why || (why === 'Out of range' && !unitAt(combat, hoverHex) && !activeFeatureAt(combat, hoverHex))) return null;
    const sight = why === 'No line of sight' || why === 'Path is blocked';
    const blocker = sight
      ? hexLine(selected.pos, hoverHex)
          .slice(1, -1)
          .find((hx) => isPillar(combat, hx) || (why === 'Path is blocked' && !!unitAt(combat, hx)))
      : undefined;
    return { text: why, blocker, sight };
  }, [canInteract, combat, selected, entry, hoverHex, hoverKey, targetKeys]);
  const movePath =
    moveOpts && hoverHex && hoverKey && moveOpts.destinations.has(hoverKey)
      ? hoverPath.length > 0 && hexEquals(hoverPath[hoverPath.length - 1], hoverHex)
        ? hoverPath
        : pathFromReach(moveOpts.reach, hoverKey)
      : null;

  const hoveredUnit = hoverHex ? unitAt(combat, hoverHex) : undefined;
  const focusEnemyId = deploying ? null : hoveredUnit?.team === 'enemy' ? hoveredUnit.id : inspectUnitId;
  const threat = useMemo(() => {
    if (entry || isAnimating || combat.phase !== 'COMBAT' || !focusEnemyId) return null;
    const u = getUnit(combat, focusEnemyId);
    return u && u.alive && u.team === 'enemy' ? threatZone(combat, u.id) : null;
  }, [entry, isAnimating, combat, focusEnemyId]);
  const deployZone = useMemo(() => (deploying ? deployHexes(combat) : []), [deploying, combat]);
  const exitZone = useMemo(() => combat.vault?.exitHexes ?? [], [combat.vault]);
  const collapseZone = useMemo(() => combat.vault?.collapseNext ?? [], [combat.vault]);

  return {
    deploying,
    turnUnit,
    canInteract,
    selected,
    entry,
    hoverKey,
    moveOpts,
    movePath,
    targetKeys,
    blockedKeys,
    preview,
    hoverIssue,
    focusEnemyId,
    threat,
    deployZone,
    exitZone,
    collapseZone,
    support: entry ? isSupportAbility(entry.def) : false,
  };
}
