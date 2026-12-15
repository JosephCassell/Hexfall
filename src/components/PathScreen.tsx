import { useMemo, useState } from 'react';
import { PartyGear } from './PartyGear';
import { actOfRoom, FINAL_ROOM, type ActNumber } from '../engine/data/constants';
import { getEnemy } from '../engine/data/enemies';
import { BOSSES, THEME_INFO } from '../engine/data/rooms';
import { axialToPixel, hexDistance, hexKey, hexPolygonPoints } from '../engine/hex';
import {
  actBossRoom,
  reachableHexKeys,
  SCOUT_GOLD_COST,
  scoutableHexKeys,
  stepsRemainingInAct,
  voidedHexKeys,
} from '../engine/hexMap';
import { enemySummary } from '../engine/run';
import type { Door, HexMapNode, IconId, RoomTheme } from '../engine/types';
import { useGame } from '../store/gameStore';
import { useTips } from '../store/tips';
import { AbilityIcon } from './art/AbilityIcon';
import { HeroSheet } from './HeroSheet';

const THEME_ICON: Record<RoomTheme, IconId> = {
  standard: 'sword',
  horde: 'summon',
  hazard: 'fire',
  elite: 'shield',
  ritual: 'gem',
};

const ACT_TITLES: Record<ActNumber, { numeral: string; title: string }> = {
  1: { numeral: 'I', title: 'Upper Crypt' },
  2: { numeral: 'II', title: 'Drowned Necropolis' },
  3: { numeral: 'III', title: 'The Void Abyss' },
};

const HEX_SIZE = 36;
const HEX_POINTS = hexPolygonPoints(HEX_SIZE - 2);
const INNER_HEX_POINTS = hexPolygonPoints(HEX_SIZE - 6);

/** Tag chip colour: warnings red, rewards gold, everything else neutral. */
function tagTone(tag: string): string {
  if (/resist/i.test(tag)) return 'border-violet-400/50 bg-violet-500/15 text-violet-200';
  if (/treasure|bonus|safe|buy|sell/i.test(tag)) return 'border-amber-300/40 bg-amber-400/10 text-amber-200';
  if (/hazard|pit|volatile|barrel|boss|chasm|edges|totem|ambush/i.test(tag))
    return 'border-rose-400/40 bg-rose-500/10 text-rose-200';
  if (/pylon/i.test(tag)) return 'border-sky-300/40 bg-sky-400/10 text-sky-200';
  if (/objective|collapsing vault|rest|heal/i.test(tag))
    return 'border-emerald-300/40 bg-emerald-400/10 text-emerald-200';
  return 'border-white/10 bg-white/5 text-slate-300';
}

function nodeIcon(
  node: HexMapNode,
  isVoided: boolean,
  revealed: boolean,
  glimpsed: boolean,
  blind: boolean,
): IconId | '?' | 'check' | 'void' {
  if (node.kind === 'start') return 'boot';
  if (node.kind === 'boss') return 'skull';
  if (node.visited) return 'check';
  if (isVoided) return 'void';
  if (blind) return '?';
  if (!revealed && !glimpsed) return '?';
  const door = node.door;
  if (!door) return '?';
  if (door.kind === 'campfire') return 'fire';
  if (door.kind === 'merchant') return 'gem';
  if (door.kind === 'encounter') {
    if (door.scouted && door.ambush) return 'skull';
    if (door.scouted && door.vault) return 'star';
    return '?';
  }
  return glimpsed ? 'sword' : THEME_ICON[door.theme ?? 'standard'];
}

interface HexStyle {
  fill: string;
  stroke: string;
  strokeWidth: number;
  iconColor: string;
  dash?: string;
  opacity?: number;
}

function hexStyle(
  node: HexMapNode,
  isCurrent: boolean,
  isReachable: boolean,
  isVoided: boolean,
  isScoutTarget: boolean,
  isSelected: boolean,
  blind: boolean,
): HexStyle {
  if (isCurrent) {
    return {
      fill: '#2e1065',
      stroke: '#c4b5fd',
      strokeWidth: 2.8,
      iconColor: '#f5f3ff',
    };
  }
  if (node.visited) {
    return {
      fill: '#0f172a',
      stroke: '#334155',
      strokeWidth: 1.4,
      iconColor: '#64748b',
      opacity: 0.72,
    };
  }
  if (isVoided) {
    return {
      fill: '#090414',
      stroke: '#581c87',
      strokeWidth: 1.2,
      iconColor: '#6b21a8',
      dash: '4 3',
      opacity: 0.35,
    };
  }
  if (isScoutTarget) {
    return {
      fill: '#082f49',
      stroke: '#38bdf8',
      strokeWidth: 2.6,
      iconColor: '#bae6fd',
    };
  }
  if (node.kind === 'boss') {
    return {
      fill: isReachable ? '#4c0519' : '#2a0814',
      stroke: isReachable ? '#fb7185' : isSelected ? '#fda4af' : '#be123c',
      strokeWidth: isReachable ? 2.8 : 2.1,
      iconColor: '#fecdd3',
    };
  }

  const visible = !blind && node.revealed;
  const glimpsed = !blind && !node.revealed && node.glimpsed;
  const door = node.door;

  let accentStroke = '#64748b';
  let accentFill = '#111827';
  let iconColor = '#cbd5e1';

  if (visible && door) {
    if (door.kind === 'campfire') {
      accentStroke = '#fb923c';
      accentFill = '#2a1205';
      iconColor = '#fed7aa';
    } else if (door.kind === 'merchant') {
      accentStroke = '#34d399';
      accentFill = '#052e1f';
      iconColor = '#a7f3d0';
    } else if (door.kind === 'encounter') {
      accentStroke = door.scouted && door.ambush ? '#f43f5e' : '#a78bfa';
      accentFill = door.scouted && door.ambush ? '#310a16' : '#1e1038';
      iconColor = door.scouted && door.ambush ? '#fda4af' : '#ddd6fe';
    } else if (door.theme === 'elite') {
      accentStroke = '#f59e0b';
      accentFill = '#2d1604';
      iconColor = '#fde68a';
    } else {
      accentStroke = '#fbbf24';
      accentFill = '#221807';
      iconColor = '#fef08a';
    }
  } else if (glimpsed && door) {
    accentFill = '#0f172a';
    accentStroke = '#475569';
    iconColor = '#94a3b8';
  } else {
    accentFill = '#090d16';
    accentStroke = '#334155';
    iconColor = '#475569';
  }

  if (isReachable) {
    return {
      fill: accentFill,
      stroke: blind ? '#a78bfa' : accentStroke,
      strokeWidth: isSelected ? 3.0 : 2.3,
      iconColor,
    };
  }

  return {
    fill: accentFill,
    stroke: isSelected ? '#e2e8f0' : accentStroke,
    strokeWidth: isSelected ? 2.2 : 1.3,
    iconColor,
    dash: glimpsed ? '4 2' : !visible ? '2 3' : undefined,
    opacity: visible ? 0.92 : glimpsed ? 0.72 : 0.55,
  };
}

function describeDoor(
  door: Door | undefined,
  boss: boolean,
  bossId: string | undefined,
): { title: string; text: string } {
  if (boss) {
    const bossDef = bossId ? getEnemy(bossId) : null;
    return {
      title: bossDef ? `Boss: ${bossDef.name}` : 'Boss Chamber',
      text: bossDef
        ? bossDef.description
        : 'Something enormous stirs beyond this seal. Step in when your company is ready.',
    };
  }
  if (!door) return { title: 'Entrance', text: 'Your company’s foothold in this Act.' };
  if (door.kind === 'combat') {
    const theme = THEME_INFO[door.theme ?? 'standard'];
    return { title: theme.title, text: theme.text };
  }
  if (door.kind === 'campfire') {
    return {
      title: 'Campfire',
      text: 'Rest to heal and revive fallen heroes, sharpen weapons for +2 damage, or upgrade an ability.',
    };
  }
  if (door.kind === 'merchant') {
    return {
      title: 'Wandering Merchant',
      text: 'Buy regular, rare, legendary, or consumable gear, sell spare loot for 50% gold, reroll stock, or heal.',
    };
  }
  if (door.scouted && door.ambush) {
    return {
      title: 'Scouted: Ambush!',
      text: 'Your scouts spotted foes lying in wait. Entering deploys your party in the centre, surrounded.',
    };
  }
  if (door.scouted && door.vault) {
    return {
      title: 'Collapsing Vault',
      text: 'Your scouts spotted a collapsing vault: race past its guards to the exit in 3–5 rounds and unlock treasure chests.',
    };
  }
  if (door.scouted) {
    return {
      title: 'Encounter (Safe)',
      text: 'Your scouts confirmed no ambush: a spring, a rare cache, a shrine, an altar, a blood shrine, or training.',
    };
  }
  return {
    title: 'Unknown Encounter',
    text: 'A rare cache, shrine, altar, blood shrine, training ground, collapsing vault — or a rare ambush.',
  };
}

function categoryHint(door: Door | undefined): string {
  if (!door) return 'Chamber';
  if (door.kind === 'combat') return 'Combat Chamber';
  if (door.kind === 'campfire') return 'Campfire';
  if (door.kind === 'merchant') return 'Merchant';
  return 'Unknown Encounter';
}

export function PathScreen() {
  useTips(['path']);
  const party = useGame((s) => s.party);
  const room = useGame((s) => s.room);
  const gold = useGame((s) => s.gold);
  const hexMap = useGame((s) => s.hexMap);
  const runBosses = useGame((s) => s.runBosses);
  const chooseHex = useGame((s) => s.chooseHex);
  const scoutHex = useGame((s) => s.scoutHex);
  const blindDoors = useGame((s) => !!s.runModifiers.blindDoors);

  const [gear, setGear] = useState(false);
  const [scouting, setScouting] = useState(false);
  const [hoveredKey, setHoveredKey] = useState<string | null>(null);
  const [selectedKey, setSelectedKey] = useState<string | null>(null);

  const next = room + 1;
  const act = hexMap?.act ?? actOfRoom(next);
  const actInfo = ACT_TITLES[act];
  const bossRoom = actBossRoom(act);
  const nextBossId = runBosses[bossRoom] ?? BOSSES[bossRoom];

  const reachable = useMemo(
    () => (hexMap ? reachableHexKeys(hexMap, room) : new Set<string>()),
    [hexMap, room],
  );
  const voided = useMemo(
    () => (hexMap ? voidedHexKeys(hexMap, room) : new Set<string>()),
    [hexMap, room],
  );
  const scoutable = useMemo(
    () => (hexMap && !blindDoors ? scoutableHexKeys(hexMap, room) : new Set<string>()),
    [hexMap, room, blindDoors],
  );

  const stepsLeft = stepsRemainingInAct(room, act);
  const distToBoss = hexMap ? hexDistance(hexMap.currentHex, hexMap.bossHex) : 0;
  const detoursLeft = Math.max(0, stepsLeft - distToBoss);

  const canAffordScout = !!hexMap && (hexMap.freeScouts > 0 || gold >= SCOUT_GOLD_COST);
  const canScoutNow = !blindDoors && scoutable.size > 0 && canAffordScout;

  const { nodesList, viewBox, positions } = useMemo(() => {
    if (!hexMap) return { nodesList: [], viewBox: '0 0 600 300', positions: new Map<string, { x: number; y: number }>() };
    const posMap = new Map<string, { x: number; y: number }>();
    const list = Object.values(hexMap.nodes);
    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;
    for (const n of list) {
      const p = axialToPixel(n.hex, HEX_SIZE);
      posMap.set(hexKey(n.hex), p);
      if (p.x < minX) minX = p.x;
      if (p.x > maxX) maxX = p.x;
      if (p.y < minY) minY = p.y;
      if (p.y > maxY) maxY = p.y;
    }
    const padX = HEX_SIZE * 1.35;
    const padY = HEX_SIZE * 1.45;
    const vb = `${(minX - padX).toFixed(1)} ${(minY - padY).toFixed(1)} ${(maxX - minX + padX * 2).toFixed(1)} ${(maxY - minY + padY * 2).toFixed(1)}`;
    return { nodesList: list, viewBox: vb, positions: posMap };
  }, [hexMap]);

  if (!hexMap) return null;

  const currentKey = hexKey(hexMap.currentHex);
  const bossKey = hexKey(hexMap.bossHex);
  const fallbackKey = [...reachable][0] ?? bossKey;
  const inspectKey = hoveredKey && hexMap.nodes[hoveredKey] ? hoveredKey : selectedKey && hexMap.nodes[selectedKey] ? selectedKey : fallbackKey;
  const inspected = hexMap.nodes[inspectKey];

  const handleHexClick = (key: string) => {
    if (scouting) {
      if (scoutable.has(key)) {
        scoutHex(key);
        setSelectedKey(key);
        setScouting(false);
      }
      return;
    }
    if (reachable.has(key)) {
      chooseHex(key);
      return;
    }
    setSelectedKey(key);
  };

  const inspectIsCurrent = inspectKey === currentKey;
  const inspectIsReachable = reachable.has(inspectKey);
  const inspectIsVoided = voided.has(inspectKey);
  const inspectIsBoss = inspected?.kind === 'boss';
  const inspectVisible = Boolean(
    inspected &&
      (inspected.visited ||
        inspectIsBoss ||
        (!blindDoors && inspected.revealed)),
  );
  const inspectGlimpsed = Boolean(inspected && !inspectVisible && !blindDoors && inspected.glimpsed);
  const inspectDist = inspected ? hexDistance(hexMap.currentHex, inspected.hex) : 0;
  const inspectInfo = inspected
    ? inspectIsVoided
      ? {
          title: 'Void-Swallowed',
          text: 'The collapsing Void has sealed this route off. You must press closer toward the Boss Sanctum.',
        }
      : inspected.kind === 'start'
        ? { title: 'Entrance', text: 'Your company entered this Act here.' }
        : inspectVisible
          ? describeDoor(inspected.door, inspectIsBoss, nextBossId)
          : inspectGlimpsed
            ? {
                title: `Distant ${categoryHint(inspected.door)}`,
                text: `${inspectDist} hexes away. Step closer or fire a Scout Flare to reveal its tactical tags and hazards.`,
              }
            : {
                title: blindDoors ? 'Shrouded Chamber' : 'Unexplored Fog',
                text: blindDoors
                  ? 'Blind Descent: room type, tags, and warnings remain hidden until you step inside.'
                  : `${inspectDist} hexes away. Move closer or fire a Scout Flare (within 3 hexes) to reveal what waits inside.`,
              }
    : null;

  return (
    <div className="scroll-thin flex h-full flex-col items-center overflow-y-auto overflow-x-hidden px-5 py-5">
      <div className="flex w-full max-w-6xl flex-wrap items-end justify-between gap-4">
        <div>
          <div className="text-[11px] uppercase tracking-[0.38em] text-amber-300/80">
            Act {actInfo.numeral} · {actInfo.title} · Room {next} / {FINAL_ROOM}
          </div>
          <h2 className="mt-0.5 font-display text-3xl tracking-[0.2em] text-amber-100 [text-shadow:0_0_24px_rgba(251,191,36,0.45)]">
            Chart Your Descent
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="rounded border border-violet-400/35 bg-violet-500/10 px-3 py-1.5 text-xs text-violet-100">
            <span className="font-semibold text-violet-200">{stepsLeft}</span> room{stepsLeft === 1 ? '' : 's'} to Boss ·{' '}
            <span className="font-semibold text-amber-200">{detoursLeft}</span> detour{detoursLeft === 1 ? '' : 's'} left
          </div>

          <button
            type="button"
            disabled={!canScoutNow && !scouting}
            onClick={() => setScouting((v) => !v)}
            className={`flex items-center gap-1.5 rounded border px-3 py-1.5 text-xs font-semibold transition-all ${
              scouting
                ? 'border-sky-300 bg-sky-500/25 text-sky-100 shadow-[0_0_16px_-4px_rgba(56,189,248,0.8)]'
                : canScoutNow
                  ? 'border-sky-400/40 bg-sky-500/10 text-sky-200 hover:border-sky-300 hover:bg-sky-500/20'
                  : 'cursor-not-allowed border-white/10 bg-white/5 text-slate-500'
            }`}
            title={
              blindDoors
                ? 'Disabled by Blind Descent'
                : 'Reveal any chamber within 3 hexes, including enemy rosters and hidden ambushes'
            }
          >
            <AbilityIcon icon="eye" size={14} />
            {scouting
              ? 'Cancel Scout (pick hex)'
              : hexMap.freeScouts > 0
                ? `Scout Flare (${hexMap.freeScouts} free)`
                : `Scout Flare (${SCOUT_GOLD_COST}g)`}
          </button>
        </div>
      </div>

      <div className="mt-4 grid w-full max-w-6xl grid-cols-1 gap-4 lg:grid-cols-[1fr_320px]">
        {/* Interactive Hex-Crawl Map */}
        <div className="panel relative flex flex-col justify-between p-4">
          <div className="flex items-center justify-between text-[11px] text-slate-400">
            <span>
              {scouting
                ? 'Click a glowing blue hex within 3 steps to scout its enemies and secrets.'
                : 'Click any bright adjacent hex to advance. The Void consumes paths left behind.'}
            </span>
            <span className="hidden text-slate-500 sm:inline">Boss at East Sanctum →</span>
          </div>

          <div className="my-2 w-full">
            <svg viewBox={viewBox} className="h-auto max-h-[360px] w-full select-none overflow-visible">
              <defs>
                <radialGradient id="voidBg" cx="50%" cy="50%" r="60%">
                  <stop offset="0%" stopColor="#1e1b4b" stopOpacity="0.25" />
                  <stop offset="100%" stopColor="#020617" stopOpacity="0" />
                </radialGradient>
              </defs>
              <rect x="-1000" y="-1000" width="3000" height="3000" fill="url(#voidBg)" />

              {/* Traversed path trail */}
              {hexMap.trail.length > 1 && (
                <polyline
                  fill="none"
                  stroke="#a78bfa"
                  strokeWidth={2.5}
                  strokeOpacity={0.45}
                  strokeDasharray="5 4"
                  points={hexMap.trail
                    .map((k) => {
                      const p = positions.get(k);
                      return p ? `${p.x.toFixed(1)},${p.y.toFixed(1)}` : '';
                    })
                    .filter(Boolean)
                    .join(' ')}
                />
              )}

              {nodesList.map((node) => {
                const key = hexKey(node.hex);
                const pos = positions.get(key);
                if (!pos) return null;
                const isCurrent = key === currentKey;
                const isReachable = reachable.has(key);
                const isVoided = voided.has(key);
                const isScoutTarget = scouting && scoutable.has(key);
                const isSelected = key === inspectKey;
                const style = hexStyle(node, isCurrent, isReachable, isVoided, isScoutTarget, isSelected, blindDoors);
                const glyph = nodeIcon(node, isVoided, node.revealed, node.glimpsed, blindDoors);

                return (
                  <g
                    key={key}
                    transform={`translate(${pos.x.toFixed(2)}, ${pos.y.toFixed(2)})`}
                    onClick={() => handleHexClick(key)}
                    onMouseEnter={() => setHoveredKey(key)}
                    onMouseLeave={() => setHoveredKey((cur) => (cur === key ? null : cur))}
                    className="cursor-pointer"
                    opacity={style.opacity ?? 1}
                  >
                    <polygon
                      points={HEX_POINTS}
                      fill={style.fill}
                      stroke={style.stroke}
                      strokeWidth={style.strokeWidth}
                      strokeDasharray={style.dash}
                      className="transition-all duration-150"
                    />
                    {(isCurrent || isReachable || isScoutTarget || node.kind === 'boss') && (
                      <polygon
                        points={INNER_HEX_POINTS}
                        fill="none"
                        stroke={style.stroke}
                        strokeOpacity={isCurrent || isScoutTarget ? 0.65 : 0.3}
                        strokeWidth={1}
                      />
                    )}

                    {/* Center icon */}
                    {glyph === '?' ? (
                      <text
                        x={0}
                        y={6}
                        textAnchor="middle"
                        fill={style.iconColor}
                        className="font-display text-lg font-bold"
                      >
                        ?
                      </text>
                    ) : glyph === 'check' ? (
                      <text
                        x={0}
                        y={5}
                        textAnchor="middle"
                        fill={style.iconColor}
                        className="text-sm font-bold"
                      >
                        ✓
                      </text>
                    ) : glyph === 'void' ? (
                      <text
                        x={0}
                        y={5}
                        textAnchor="middle"
                        fill={style.iconColor}
                        className="text-xs font-bold"
                      >
                        ×
                      </text>
                    ) : (
                      <g transform="translate(-11, -11)" style={{ color: style.iconColor }}>
                        <AbilityIcon icon={glyph} size={22} />
                      </g>
                    )}

                    {/* Current party badge */}
                    {isCurrent && (
                      <text
                        x={0}
                        y={HEX_SIZE - 9}
                        textAnchor="middle"
                        fill="#e9d5ff"
                        className="text-[7px] font-bold uppercase tracking-widest"
                      >
                        PARTY
                      </text>
                    )}

                    {/* Scouted corner pip */}
                    {node.scouted && !node.visited && !blindDoors && (
                      <circle cx={0} cy={-HEX_SIZE + 10} r={3} fill="#38bdf8" />
                    )}

                    {/* Boss label */}
                    {node.kind === 'boss' && (
                      <text
                        x={0}
                        y={HEX_SIZE + 11}
                        textAnchor="middle"
                        fill="#fda4af"
                        className="text-[8px] font-bold uppercase tracking-wider"
                      >
                        Boss
                      </text>
                    )}
                  </g>
                );
              })}
            </svg>
          </div>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-white/10 pt-2 text-[11px] text-slate-400">
            <span className="flex items-center gap-1.5">
              <span className="inline-block h-2.5 w-2.5 rounded-sm border border-violet-300 bg-violet-950" /> Current
            </span>
            <span className="flex items-center gap-1.5">
              <span className="inline-block h-2.5 w-2.5 rounded-sm border border-amber-400 bg-amber-950" /> Combat / Elite
            </span>
            <span className="flex items-center gap-1.5">
              <span className="inline-block h-2.5 w-2.5 rounded-sm border border-violet-400 bg-violet-950" /> Encounter
            </span>
            <span className="flex items-center gap-1.5">
              <span className="inline-block h-2.5 w-2.5 rounded-sm border border-orange-400 bg-orange-950" /> Campfire
            </span>
            <span className="flex items-center gap-1.5">
              <span className="inline-block h-2.5 w-2.5 rounded-sm border border-emerald-400 bg-emerald-950" /> Merchant
            </span>
            <span className="flex items-center gap-1.5">
              <span className="inline-block h-2.5 w-2.5 rounded-sm border border-dashed border-purple-700 bg-black/60" /> Void
            </span>
          </div>
        </div>

        {/* Hex Inspector Panel */}
        <div className="panel flex flex-col justify-between p-4">
          {inspected && inspectInfo ? (
            <div>
              <div className="flex items-center justify-between gap-2">
                <span
                  className={`rounded border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                    inspectIsCurrent
                      ? 'border-violet-300/50 bg-violet-500/20 text-violet-200'
                      : inspectIsReachable
                        ? 'border-amber-300/50 bg-amber-500/15 text-amber-200'
                        : inspectIsVoided
                          ? 'border-purple-500/40 bg-purple-950/60 text-purple-300'
                          : inspected.visited
                            ? 'border-slate-500/40 bg-slate-800/60 text-slate-300'
                            : 'border-white/15 bg-white/5 text-slate-300'
                  }`}
                >
                  {inspectIsCurrent
                    ? 'Current Position'
                    : inspectIsReachable
                      ? 'Reachable Now'
                      : inspectIsVoided
                        ? 'Void-Swallowed'
                        : inspected.visited
                          ? 'Cleared'
                          : `${inspectDist} hex${inspectDist === 1 ? '' : 'es'} away`}
                </span>
                {inspected.scouted && !blindDoors && (
                  <span className="rounded border border-sky-400/40 bg-sky-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-sky-200">
                    Scouted
                  </span>
                )}
              </div>

              <h3 className="mt-3 font-display text-xl tracking-wider text-slate-100">{inspectInfo.title}</h3>

              {inspectVisible && inspected.door && inspected.door.tags.length > 0 && (
                <div className="mt-2.5 flex flex-wrap gap-1">
                  {inspected.door.tags.map((t) => (
                    <span key={t} className={`rounded border px-1.5 py-0.5 text-[10px] font-semibold ${tagTone(t)}`}>
                      {t}
                    </span>
                  ))}
                </div>
              )}

              <p className="mt-2.5 text-xs leading-relaxed text-slate-300">{inspectInfo.text}</p>

              {inspectVisible && inspected.door?.enemies && inspected.door.enemies.length > 0 && (
                <div className="mt-3 rounded border border-sky-400/25 bg-sky-500/10 px-2.5 py-2 text-[11px] leading-snug text-sky-100">
                  <span className="font-semibold text-sky-200">Scouted foes:</span>{' '}
                  {enemySummary(inspected.door.enemies)}
                </div>
              )}
            </div>
          ) : null}

          <div className="mt-4 flex flex-col gap-2 border-t border-white/10 pt-3">
            {scouting && scoutable.has(inspectKey) ? (
              <button
                type="button"
                onClick={() => {
                  scoutHex(inspectKey);
                  setScouting(false);
                }}
                className="w-full rounded border border-sky-300/60 bg-sky-500/20 px-3 py-2 text-xs font-bold uppercase tracking-wider text-sky-100 hover:bg-sky-500/30"
              >
                Scout This Hex {hexMap.freeScouts > 0 ? '(Free)' : `(${SCOUT_GOLD_COST}g)`}
              </button>
            ) : inspectIsReachable ? (
              <button
                type="button"
                onClick={() => chooseHex(inspectKey)}
                className={`w-full rounded border px-3 py-2 text-xs font-bold uppercase tracking-wider transition-all ${
                  inspectIsBoss
                    ? 'border-rose-400/70 bg-rose-500/25 text-rose-100 hover:bg-rose-500/35'
                    : 'border-amber-300/60 bg-amber-500/20 text-amber-100 hover:bg-amber-500/30'
                }`}
              >
                {inspectIsBoss ? 'Enter Boss Sanctum →' : 'Enter Chamber →'}
              </button>
            ) : (
              <div className="text-center text-[11px] text-slate-500">
                {inspectIsVoided
                  ? 'Unreachable — cut off by the Void'
                  : 'Select an adjacent highlighted hex to advance'}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Party Strip & Gear Management */}
      <div className="mt-6 flex items-center gap-3">
        <span className="panel-title">Your party</span>
        <span className="rounded border border-amber-400/30 bg-amber-500/10 px-2 py-0.5 text-[11px] font-semibold text-amber-200">
          {gold}g
        </span>
        <button
          type="button"
          onClick={() => setGear(!gear)}
          className="rounded border border-amber-400/40 px-2 py-0.5 text-[11px] font-semibold text-amber-200 hover:bg-amber-500/15"
        >
          {gear ? 'Done' : 'Manage gear'}
        </button>
      </div>
      {gear ? (
        <div className="mt-2 w-full">
          <PartyGear />
        </div>
      ) : (
        <div className="mt-2 flex flex-wrap justify-center gap-3">
          {party.map((h) => (
            <HeroSheet key={h.id} hero={h} />
          ))}
        </div>
      )}
    </div>
  );
}
