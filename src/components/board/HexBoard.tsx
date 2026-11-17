import { useCallback, useEffect, useMemo, useRef } from 'react';
import { heroMoveOptions, previewAbility } from '../../engine/combat';
import { getHeroClass, isHeroClassId } from '../../engine/data/heroes';
import { getStatus } from '../../engine/data/statuses';
import {
  boardFrameSize,
  boardPixelSize,
  hexEquals,
  hexesInRange,
  hexKey,
  hexLine,
  hexPolygonPoints,
  keyToHex,
  pathFromReach,
  type Hex,
} from '../../engine/hex';
import { activeUnit, deployHexes, getUnit, inBoard, isPillar, unitAt } from '../../engine/state';
import { threatZone } from '../../engine/threat';
import { abilityAt, geometryIssue, targetIssue, validTargets } from '../../engine/targeting';
import type { AbilityDef, CombatState, Outcome } from '../../engine/types';
import { useGame } from '../../store/gameStore';
import { facingAngle, HEX_SIZE, toPixel } from '../../ui/layout';
import { IconGlyph } from '../art/AbilityIcon';
import { FxLayer } from './FxLayer';
import { BoardDefs, TerrainTile } from './TerrainTile';
import { UnitToken } from './UnitToken';

const OVERLAY = hexPolygonPoints(HEX_SIZE - 4);
const OVERLAY_SMALL = hexPolygonPoints(HEX_SIZE - 9);

function isSupportAbility(def: AbilityDef): boolean {
  return !def.effects.some(
    (e) => e.type === 'damage' || e.type === 'push' || (e.type === 'status' && getStatus(e.status).harmful) || e.type === 'trap',
  );
}

function HexOverlay({ hex, fill, stroke, dash, className, small }: { hex: Hex; fill: string; stroke: string; dash?: string; className?: string; small?: boolean }) {
  const p = toPixel(hex);
  return (
    <polygon
      transform={`translate(${p.x} ${p.y})`}
      points={small ? OVERLAY_SMALL : OVERLAY}
      fill={fill}
      stroke={stroke}
      strokeWidth="1.6"
      strokeDasharray={dash}
      className={className}
    />
  );
}

/** Six clickable arrows around a hero for choosing which way they face. */
function FacingPicker({ at, facing, color, onPick }: { at: Hex; facing: number; color: string; onPick: (dir: number) => void }) {
  const p = toPixel(at);
  return (
    <g transform={`translate(${p.x} ${p.y})`}>
      {[0, 1, 2, 3, 4, 5].map((dir) => {
        const current = dir === facing;
        return (
          <g
            key={dir}
            transform={`rotate(${facingAngle(dir)})`}
            className="cursor-pointer"
            onClick={(e) => {
              e.stopPropagation();
              onPick(dir);
            }}
          >
            <title>Face this way</title>
            <circle cx="40" cy="0" r="9" fill="transparent" />
            <path
              d="M 46 0 L 35 -7 L 37 0 L 35 7 Z"
              fill={current ? color : 'rgba(15,17,30,0.85)'}
              stroke={color}
              strokeWidth="1.5"
              strokeLinejoin="round"
              opacity={current ? 1 : 0.85}
              className="transition-opacity hover:opacity-100"
            />
          </g>
        );
      })}
    </g>
  );
}

function PreviewChips({ at, outcome }: { at: Hex; outcome: Outcome }) {
  const p = toPixel(at);
  const chips: { text: string; fill: string; stroke: string }[] = [];
  const total = outcome.damage + outcome.absorbed;
  if (total > 0) chips.push({ text: `-${total}`, fill: '#7f1d1d', stroke: '#f87171' });
  if (outcome.heal > 0) chips.push({ text: `+${outcome.heal}`, fill: '#14532d', stroke: '#4ade80' });
  if (outcome.shield > 0) chips.push({ text: `+${outcome.shield}◈`, fill: '#0c4a6e', stroke: '#7dd3fc' });
  for (const st of outcome.statuses) chips.push({ text: getStatus(st).name, fill: '#1e1b2e', stroke: getStatus(st).color });
  if (outcome.backstab) chips.push({ text: 'Backstab', fill: '#3b0764', stroke: '#e879f9' });
  if (outcome.killed) chips.push({ text: 'KO', fill: '#000', stroke: '#fbbf24' });
  if (chips.length === 0) return null;
  const widths = chips.map((c) => Math.max(20, c.text.length * 6.2 + 8));
  const totalW = widths.reduce((a, b) => a + b + 3, -3);
  let x = -totalW / 2;
  return (
    <g transform={`translate(${p.x} ${p.y - 46})`} pointerEvents="none">
      {chips.map((c, i) => {
        const w = widths[i];
        const cx = x;
        x += w + 3;
        return (
          <g key={i} transform={`translate(${cx} 0)`}>
            <rect width={w} height="15" rx="4" fill={c.fill} stroke={c.stroke} strokeWidth="1.3" />
            <text x={w / 2} y="11" textAnchor="middle" fontSize="10" fontWeight="900" fill="#fff">
              {c.text}
            </text>
          </g>
        );
      })}
    </g>
  );
}

function PushArrow({ from, path, bumped }: { from: Hex; path: Hex[]; bumped: boolean }) {
  const pts = [from, ...path].map(toPixel);
  const end = pts[pts.length - 1];
  return (
    <g pointerEvents="none">
      {pts.length > 1 && (
        <>
          <polyline points={pts.map((p) => `${p.x},${p.y}`).join(' ')} fill="none" stroke="#fbbf24" strokeWidth="3" markerEnd="url(#arrowAmber)" />
          <circle cx={end.x} cy={end.y} r="20" fill="none" stroke="#fbbf24" strokeWidth="1.6" strokeDasharray="4 3" />
        </>
      )}
      {bumped && (
        <path
          transform={`translate(${end.x} ${end.y - 2})`}
          d="M0 -10 L2 -3 L9 -5 L4 1 L8 8 L1 4 L-2 10 L-3 3 L-10 4 L-5 -1 L-9 -7 L-2 -4 Z"
          fill="#fde047"
          stroke="#92400e"
        />
      )}
    </g>
  );
}

/** Floating explanation of why the hovered hex can't be targeted. */
function IssueLabel({ at, text }: { at: Hex; text: string }) {
  const p = toPixel(at);
  const w = text.length * 6.1 + 26;
  return (
    <g transform={`translate(${p.x} ${p.y - 44})`} pointerEvents="none">
      <rect x={-w / 2} y="-9" width={w} height="18" rx="5" fill="#1c0a12" stroke="#fb7185" strokeWidth="1.4" />
      <g transform={`translate(${-w / 2 + 10} 0)`}>
        <circle r="5" fill="none" stroke="#fb7185" strokeWidth="1.6" />
        <line x1="-3.4" y1="3.4" x2="3.4" y2="-3.4" stroke="#fb7185" strokeWidth="1.6" />
      </g>
      <text x={8} y="3.6" textAnchor="middle" fontSize="10" fontWeight="800" fill="#fecdd3">
        {text}
      </text>
    </g>
  );
}

/** Dashed sight line from caster to target, crossed out at the pillar that blocks it. */
function BlockedSightLine({ from, to, blocker }: { from: Hex; to: Hex; blocker: Hex | undefined }) {
  const a = toPixel(from);
  const b = toPixel(to);
  const x = blocker ? toPixel(blocker) : null;
  return (
    <g pointerEvents="none">
      <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="#fb7185" strokeWidth="2" strokeDasharray="4 5" opacity="0.75" />
      {x && (
        <g transform={`translate(${x.x} ${x.y})`} stroke="#fb7185" strokeWidth="3.2" strokeLinecap="round">
          <line x1="-9" y1="-9" x2="9" y2="9" />
          <line x1="-9" y1="9" x2="9" y2="-9" />
        </g>
      )}
    </g>
  );
}

function BoardInner({ combat }: { combat: CombatState }) {
  const view = useGame((s) => s.view);
  const selectedUnitId = useGame((s) => s.selectedUnitId);
  const selectedAbility = useGame((s) => s.selectedAbility);
  const hoverHex = useGame((s) => s.hoverHex);
  const isAnimating = useGame((s) => s.isAnimating);
  const activeUnitId = useGame((s) => s.activeUnitId);
  const inspectUnitId = useGame((s) => s.inspectUnitId);
  const shakeTick = useGame((s) => s.shakeTick);
  const clickHex = useGame((s) => s.clickHex);
  const setHover = useGame((s) => s.setHover);
  const selectAbility = useGame((s) => s.selectAbility);
  const faceDirection = useGame((s) => s.faceDirection);
  const shakeRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (shakeTick === 0 || !shakeRef.current) return;
    shakeRef.current.classList.remove('anim-board-shake');
    void shakeRef.current.offsetWidth;
    shakeRef.current.classList.add('anim-board-shake');
  }, [shakeTick]);

  const deploying = combat.phase === 'DEPLOY';
  const turnUnit = activeUnit(combat);
  const canInteract = !isAnimating && combat.phase === 'COMBAT' && !!turnUnit && turnUnit.team === 'hero' && turnUnit.id === selectedUnitId;
  const selected = selectedUnitId ? getUnit(combat, selectedUnitId) : undefined;
  const entry = selected && selected.alive && selectedAbility !== null ? abilityAt(selected, selectedAbility) : null;
  const hoverKey = hoverHex ? hexKey(hoverHex) : null;

  const moveOpts = useMemo(
    () => (canInteract && selected && selected.alive && !entry ? heroMoveOptions(combat, selected.id) : null),
    [canInteract, combat, selected, entry],
  );
  const targetKeys = useMemo(
    () => (canInteract && selected && entry ? new Set(validTargets(combat, selected, entry.def).map(hexKey)) : new Set<string>()),
    [canInteract, combat, selected, entry],
  );
  const preview = useMemo(() => {
    if (!canInteract || !selected || selectedAbility === null || !hoverHex || !hoverKey || !targetKeys.has(hoverKey)) return null;
    return previewAbility(combat, selected.id, selectedAbility, hoverHex);
  }, [canInteract, combat, selected, selectedAbility, hoverHex, hoverKey, targetKeys]);
  /** In-range hexes the ability can't reach because of terrain (line of sight / blocked path). */
  const blockedKeys = useMemo(() => {
    if (!canInteract || !selected || !entry || entry.def.target === 'self') return [] as string[];
    return hexesInRange(selected.pos, entry.def.range.max)
      .filter((hx) => inBoard(combat, hx) && !isPillar(combat, hx) && !targetKeys.has(hexKey(hx)))
      .filter((hx) => {
        const why = geometryIssue(combat, selected.pos, entry.def, hx);
        return why === 'No line of sight' || why === 'Path is blocked';
      })
      .map(hexKey);
  }, [canInteract, combat, selected, entry, targetKeys]);
  const hoverIssue = useMemo(() => {
    if (!canInteract || !selected || !entry || !hoverHex || !hoverKey || !combat.tiles[hoverKey] || targetKeys.has(hoverKey)) return null;
    if (hexEquals(hoverHex, selected.pos)) return null;
    const why = targetIssue(combat, selected, entry.def, hoverHex);
    // Far-away empty hexes are obviously out of range; only explain it when pointing at a unit.
    if (!why || (why === 'Out of range' && !unitAt(combat, hoverHex))) return null;
    const blocker =
      why === 'No line of sight' || why === 'Path is blocked'
        ? hexLine(selected.pos, hoverHex)
            .slice(1, -1)
            .find((hx) => isPillar(combat, hx) || (why === 'Path is blocked' && !!unitAt(combat, hx)))
        : undefined;
    return { text: why, blocker, sight: why === 'No line of sight' || why === 'Path is blocked' };
  }, [canInteract, combat, selected, entry, hoverHex, hoverKey, targetKeys]);
  const movePath = moveOpts && hoverKey && moveOpts.destinations.has(hoverKey) ? pathFromReach(moveOpts.reach, hoverKey) : null;

  const hoveredUnit = hoverHex ? unitAt(combat, hoverHex) : undefined;
  const focusEnemyId = deploying ? null : hoveredUnit?.team === 'enemy' ? hoveredUnit.id : inspectUnitId;
  const threat = useMemo(() => {
    if (entry || isAnimating || combat.phase !== 'COMBAT' || !focusEnemyId) return null;
    const u = getUnit(combat, focusEnemyId);
    return u && u.alive && u.team === 'enemy' ? threatZone(combat, u.id) : null;
  }, [entry, isAnimating, combat, focusEnemyId]);
  const deployZone = useMemo(() => (deploying ? deployHexes(combat) : []), [deploying, combat]);

  const support = entry ? isSupportAbility(entry.def) : false;
  const tiles = useMemo(() => Object.values(combat.tiles), [combat.tiles]);
  const units = combat.units
    .filter((u) => {
      const v = view[u.id];
      // Enemy positions stay hidden until the battle starts.
      return v && (v.alive || v.dying) && !(deploying && u.team === 'enemy');
    })
    .sort((a, b) => toPixel(view[a.id].pos).y - toPixel(view[b.id].pos).y);

  const onEnter = useCallback((h: Hex) => setHover(h), [setHover]);
  const onClick = useCallback((h: Hex) => clickHex(h), [clickHex]);

  const { width: w, height: h } = boardPixelSize(combat.radius, HEX_SIZE);
  const padX = 24;
  const padTop = 120;
  const padBottom = 24;
  const viewBox = `${-w / 2 - padX} ${-h / 2 - padTop} ${w + padX * 2} ${h + padTop + padBottom}`;
  const casterClassColor = selected && isHeroClassId(selected.defId) ? getHeroClass(selected.defId).color : '#a78bfa';

  return (
    <div ref={shakeRef} className="h-full w-full">
      <svg
        viewBox={viewBox}
        className="h-full w-full"
        preserveAspectRatio="xMidYMid meet"
        onMouseLeave={() => setHover(null)}
        onContextMenu={(e) => {
          e.preventDefault();
          selectAbility(null);
        }}
      >
        <BoardDefs />
        <ellipse cx="0" cy="0" rx={w * 0.56} ry={h * 0.56} fill="#8b5cf6" opacity="0.05" />
        <polygon
          points={hexPolygonPoints(boardFrameSize(combat.radius, HEX_SIZE, 10), true)}
          fill="#06070d"
          stroke="#2b2f4a"
          strokeWidth="2"
        />

        <g>
          {tiles.map((t) => (
            <TerrainTile key={hexKey(t.hex)} hex={t.hex} terrain={t.terrain} onEnter={onEnter} onClick={onClick} />
          ))}
        </g>

        {threat && (
          <g pointerEvents="none">
            {[...threat.attack].map((k) => (
              <HexOverlay
                key={`ta${k}`}
                hex={keyToHex(k)}
                fill={threat.move.has(k) ? 'rgba(244,63,94,0.16)' : 'rgba(244,63,94,0.09)'}
                stroke="rgba(251,113,133,0.75)"
                dash={threat.move.has(k) ? undefined : '4 3'}
              />
            ))}
            {[...threat.move]
              .filter((k) => !threat.attack.has(k))
              .map((k) => (
                <HexOverlay key={`tm${k}`} hex={keyToHex(k)} fill="rgba(244,63,94,0.13)" stroke="rgba(251,113,133,0.35)" />
              ))}
          </g>
        )}

        <g pointerEvents="none">
          {deployZone.map((hx) => (
            <HexOverlay key={`z${hexKey(hx)}`} hex={hx} fill="rgba(139,92,246,0.14)" stroke="rgba(196,181,253,0.65)" dash="6 4" small />
          ))}
          {moveOpts &&
            [...moveOpts.destinations].map((k) => {
              const node = moveOpts.reach.get(k);
              return node ? <HexOverlay key={`m${k}`} hex={node.hex} fill="rgba(34,211,238,0.13)" stroke="rgba(103,232,249,0.6)" small /> : null;
            })}
          {[...targetKeys].map((k) => (
            <HexOverlay key={`t${k}`} hex={keyToHex(k)} fill="rgba(251,191,36,0.09)" stroke="rgba(251,191,36,0.7)" dash="5 4" small />
          ))}
          {blockedKeys.map((k) => (
            <HexOverlay key={`b${k}`} hex={keyToHex(k)} fill="rgba(15,23,42,0.45)" stroke="rgba(148,163,184,0.35)" dash="2 4" small />
          ))}
          {preview?.affected.map((hx) => (
            <HexOverlay
              key={`a${hexKey(hx)}`}
              hex={hx}
              fill={support ? 'rgba(74,222,128,0.28)' : 'rgba(244,63,94,0.32)'}
              stroke={support ? '#86efac' : '#fb7185'}
            />
          ))}
          {hoverHex && combat.tiles[hexKey(hoverHex)] && <HexOverlay hex={hoverHex} fill="rgba(255,255,255,0.05)" stroke="rgba(255,255,255,0.55)" />}
          {movePath && selected && (
            <g>
              <polyline
                points={[selected.pos, ...movePath].map((hx) => `${toPixel(hx).x},${toPixel(hx).y}`).join(' ')}
                fill="none"
                stroke="#67e8f9"
                strokeWidth="3"
                strokeDasharray="2 7"
                strokeLinecap="round"
              />
              {(() => {
                const end = toPixel(movePath[movePath.length - 1]);
                return (
                  <g transform={`translate(${end.x} ${end.y})`}>
                    <circle r="11" fill="#083344" stroke="#22d3ee" strokeWidth="1.5" />
                    <text y="4" textAnchor="middle" fontSize="10" fontWeight="900" fill="#cffafe">
                      {movePath.length}
                    </text>
                  </g>
                );
              })()}
            </g>
          )}
        </g>

        <g pointerEvents="none">
          {combat.traps.map((t) => {
            const p = toPixel(t.pos);
            return (
              <g key={t.id} transform={`translate(${p.x} ${p.y})`} opacity="0.9">
                <circle r="13" fill="#1a2e05" stroke="#a3e635" strokeWidth="1.4" strokeDasharray="3 2" />
                <IconGlyph icon="trap" size={16} color="#bef264" />
              </g>
            );
          })}
        </g>

        <g>
          {units.map((u, i) => {
            const v = view[u.id];
            const outcome = preview?.outcomes[u.id];
            return (
              <UnitToken
                key={u.id}
                unit={u}
                view={v}
                index={i}
                selected={u.id === selectedUnitId && v.alive}
                active={u.id === activeUnitId}
                focused={u.id === focusEnemyId}
                exhausted={u.id === turnUnit?.id && u.team === 'hero' && u.ap === 0 && u.mp === 0}
                previewDamage={outcome ? outcome.damage : 0}
              />
            );
          })}
        </g>

        {selected && selected.team === 'hero' && !entry && view[selected.id]?.alive && !isAnimating && (deploying || (canInteract && selected.canTurn)) && (
          <FacingPicker at={view[selected.id].pos} facing={selected.facing} color={casterClassColor} onPick={faceDirection} />
        )}

        <g pointerEvents="none">
          {[...targetKeys].map((k) => {
            const occupant = unitAt(combat, keyToHex(k));
            if (!occupant || occupant.id === selectedUnitId) return null;
            const p = toPixel(occupant.pos);
            const color = occupant.team === 'hero' ? '#86efac' : '#fbbf24';
            return (
              <g key={`r${k}`} transform={`translate(${p.x} ${p.y})`}>
                <g className="anim-target" opacity={hoverKey === k ? 1 : 0.75}>
                  {[0, 90, 180, 270].map((rot) => (
                    <path
                      key={rot}
                      d="M -25 -13 L -25 -25 L -13 -25"
                      transform={`rotate(${rot})`}
                      fill="none"
                      stroke={color}
                      strokeWidth="2.5"
                      strokeLinecap="round"
                    />
                  ))}
                </g>
              </g>
            );
          })}
        </g>

        {preview && selected && (
          <g pointerEvents="none">
            {Object.entries(preview.outcomes).map(([id, o]) => {
              const u = getUnit(combat, id);
              if (!u || o.pushPath.length === 0) return null;
              return <PushArrow key={`p${id}`} from={u.pos} path={o.pushPath} bumped={o.bumped} />;
            })}
            {preview.casterTo && (
              <g transform={`translate(${toPixel(preview.casterTo).x} ${toPixel(preview.casterTo).y})`}>
                <circle r="24" fill={casterClassColor} opacity="0.15" />
                <circle r="24" fill="none" stroke={casterClassColor} strokeWidth="2" strokeDasharray="5 4" />
              </g>
            )}
            {preview.trapAt && (
              <g transform={`translate(${toPixel(preview.trapAt).x} ${toPixel(preview.trapAt).y})`} opacity="0.7">
                <IconGlyph icon="trap" size={20} color="#bef264" />
              </g>
            )}
            {Object.entries(preview.outcomes).map(([id, o]) => {
              const u = getUnit(combat, id);
              if (!u) return null;
              return <PreviewChips key={`c${id}`} at={o.pushedTo ?? u.pos} outcome={o} />;
            })}
          </g>
        )}

        {hoverIssue && hoverHex && selected && (
          <>
            {hoverIssue.sight && <BlockedSightLine from={selected.pos} to={hoverHex} blocker={hoverIssue.blocker} />}
            <IssueLabel at={hoverHex} text={hoverIssue.text} />
          </>
        )}

        <FxLayer />
      </svg>
    </div>
  );
}

export function HexBoard() {
  const combat = useGame((s) => s.combat);
  if (!combat) return null;
  return <BoardInner combat={combat} />;
}
