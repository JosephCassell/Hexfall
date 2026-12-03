import { useEffect, useState } from 'react';
import { ACT_FLOORS, actOfRoom, FINAL_ROOM, SPEED_BONUS_MAX, SPEED_BONUS_STEP, type ActNumber } from '../../engine/data/constants';
import { getEnemy } from '../../engine/data/enemies';
import { BOSSES, isBossRoom } from '../../engine/data/rooms';
import { Portrait } from '../ui/Portrait';
import { combatGoldEarned, speedBonusPct, speedPar } from '../../engine/run';
import { Tooltip } from '../ui/Tooltip';
import { activeUnit, livingUnits } from '../../engine/state';
import { vaultRoundsLeft } from '../../engine/vault';
import { useGame } from '../../store/gameStore';
import { AbilityIcon } from '../art/AbilityIcon';
import { BLESSINGS } from '../../engine/blessings';
import type { RoomRecord } from '../../engine/types';
import { AudioControls } from '../ui/AudioControls';
import { FollowToggle } from '../ui/FollowToggle';
import { SpeedControl } from '../ui/SpeedControl';

const ACT_LABELS: Record<ActNumber, { numeral: string; title: string }> = {
  1: { numeral: 'I', title: 'Upper Crypt' },
  2: { numeral: 'II', title: 'Drowned Necropolis' },
  3: { numeral: 'III', title: 'The Void Abyss' },
};

export function TopHud() {
  const combat = useGame((s) => s.combat);
  const room = useGame((s) => s.room);
  const gold = useGame((s) => s.gold);
  const isAnimating = useGame((s) => s.isAnimating);
  const endTurn = useGame((s) => s.endTurn);
  const restartsLeft = useGame((s) => s.restartsLeft);
  const canRestartRun = useGame((s) => !s.devMode && !!s.roomStart && s.roomStart.room === s.room);
  const restartRoom = useGame((s) => s.restartRoom);
  const roomHistory = useGame((s) => s.roomHistory);
  const runBosses = useGame((s) => s.runBosses);
  const blessing = useGame((s) => s.blessing);
  const tutorial = useGame((s) => !!s.tutorial);
  const [confirmRestart, setConfirmRestart] = useState(false);
  // The "are you sure?" state lapses after a few seconds.
  useEffect(() => {
    if (!confirmRestart) return;
    const t = window.setTimeout(() => setConfirmRestart(false), 4000);
    return () => window.clearTimeout(t);
  }, [confirmRestart]);
  if (!combat) return null;
  const roomGold = combatGoldEarned(combat);

  const deploying = combat.phase === 'DEPLOY';
  const turnUnit = activeUnit(combat);
  const playerTurn = deploying || (combat.phase === 'COMBAT' && turnUnit?.team === 'hero');
  const enemiesLeft = livingUnits(combat, 'enemy').length;
  const spent = !!turnUnit && turnUnit.team === 'hero' && turnUnit.ap === 0;
  const phaseLabel = deploying
    ? 'Deployment'
    : isAnimating
      ? 'Resolving…'
      : turnUnit
        ? `${turnUnit.name}'s turn`
        : combat.phase === 'VICTORY'
          ? 'Victory'
          : 'Defeat';

  const currentAct = actOfRoom(room);
  const actStartRoom = (currentAct - 1) * ACT_FLOORS + 1;

  return (
    <header className="panel mx-3 mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-2">
      <div className="flex items-center gap-3">
        <span className="font-display text-lg tracking-[0.25em] text-violet-200 anim-title-glow">HEXFALL</span>
        <span className="hidden h-6 w-px bg-white/10 sm:block" />
      </div>

      {tutorial ? (
        <span className="rounded-full border border-amber-300/40 bg-amber-400/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-widest text-amber-200">
          Tutorial
        </span>
      ) : (
        <>
          <div className="flex items-center gap-1.5" aria-label="Run progress">
            {([1, 2, 3] as const).map((act) => {
              const start = (act - 1) * ACT_FLOORS + 1;
              const end = act * ACT_FLOORS;
              const bossFloor = end;
              const isPastAct = act < currentAct;
              const isActiveAct = act === currentAct;
              const actRecords = roomHistory.filter((r) => r.room >= start && r.room <= end);
              const actBossId = act <= currentAct ? (runBosses[bossFloor] ?? BOSSES[bossFloor]) : null;
              const actBoss = actBossId ? getEnemy(actBossId) : null;

              const actBadge = (
                <div
                  className={`flex items-center gap-1 rounded border px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider transition-all ${
                    isActiveAct
                      ? 'border-violet-400/60 bg-violet-500/20 text-violet-100'
                      : isPastAct
                        ? 'cursor-help border-emerald-500/40 bg-emerald-500/15 text-emerald-300 hover:brightness-125'
                        : 'cursor-help border-white/10 bg-white/[0.03] text-slate-500'
                  }`}
                >
                  <span>Act {ACT_LABELS[act].numeral}</span>
                  {isPastAct && <span>✓</span>}
                </div>
              );

              if (!isActiveAct) {
                return (
                  <Tooltip
                    key={`act-${act}`}
                    side="bottom"
                    width="w-72"
                    content={
                      isPastAct ? (
                        <ActSummaryCard act={act} start={start} end={end} records={actRecords} bossName={actBoss?.name} />
                      ) : (
                        <div className="space-y-1 text-[11px] text-slate-400">
                          <div className="font-display text-sm text-slate-200">
                            Act {ACT_LABELS[act].numeral} · {ACT_LABELS[act].title}
                          </div>
                          <p>
                            Rooms {start}–{end}. Its Boss remains shrouded in darkness until you breach Room {start}.
                          </p>
                        </div>
                      )
                    }
                  >
                    {actBadge}
                  </Tooltip>
                );
              }

              return (
                <div key={`act-${act}`} className="flex items-center gap-1.5">
                  <Tooltip
                    side="bottom"
                    width="w-64"
                    content={
                      <div className="space-y-1 text-[11px] text-slate-300">
                        <div className="font-display text-sm text-violet-200">
                          Act {ACT_LABELS[act].numeral} · {ACT_LABELS[act].title}
                        </div>
                        <p>
                          Rooms {start}–{end}
                          {actBoss ? ` · Boss: ${actBoss.name}` : ''}.
                        </p>
                      </div>
                    }
                  >
                    {actBadge}
                  </Tooltip>
                  {Array.from({ length: ACT_FLOORS }, (_, i) => {
                    const n = actStartRoom + i;
                    const boss = isBossRoom(n);
                    const done = n < room;
                    const current = n === room;
                    const record = n <= room ? roomHistory.find((r) => r.room === n) : undefined;
                    const futureBossId = boss ? (runBosses[n] ?? BOSSES[n]) : null;
                    const futureBoss = futureBossId ? getEnemy(futureBossId) : null;
                    const pip = (
                      <div
                        className={`flex items-center justify-center rounded-sm border text-[9px] font-bold transition-all ${
                          record || boss ? 'cursor-help hover:brightness-150' : ''
                        } ${boss ? 'h-6 w-6' : 'h-4 w-4'} ${
                          current
                            ? 'border-violet-300 bg-violet-500/40 text-white shadow-[0_0_12px_rgba(139,92,246,0.8)]'
                            : done
                              ? 'border-emerald-500/50 bg-emerald-500/20 text-emerald-300'
                              : boss
                                ? 'border-rose-400/45 bg-rose-500/15 text-rose-200'
                                : 'border-white/10 bg-white/[0.03] text-slate-600'
                        } rotate-45`}
                      >
                        <span className="-rotate-45">{boss ? <AbilityIcon icon="skull" size={12} /> : n}</span>
                      </div>
                    );
                    if (record) {
                      return (
                        <Tooltip key={n} content={<RoomCard record={record} current={current} />} side="bottom" width="w-64">
                          {pip}
                        </Tooltip>
                      );
                    }
                    if (boss && futureBoss) {
                      const bossTier = n === 10 ? 'Act I Boss' : n === 20 ? 'Act II Boss' : 'Final Boss';
                      return (
                        <Tooltip
                          key={n}
                          side="bottom"
                          width="w-72"
                          content={
                            <div className="space-y-1.5 text-[11px] text-slate-300">
                              <div className="flex items-center gap-2.5">
                                <Portrait defId={futureBoss.id} size={34} />
                                <div>
                                  <div className="font-display text-sm text-rose-200">{futureBoss.name}</div>
                                  <div className="text-[10px] uppercase tracking-wider text-amber-300">
                                    Room {n} · {bossTier}
                                  </div>
                                </div>
                              </div>
                              <p className="leading-snug text-slate-300">{futureBoss.description}</p>
                            </div>
                          }
                        >
                          {pip}
                        </Tooltip>
                      );
                    }
                    return (
                      <div key={n} title={`Room ${n}`}>
                        {pip}
                      </div>
                    );
                  })}
                </div>
              );
            })}
          </div>

          <div className="ml-2 flex flex-col leading-tight">
            <span className="panel-title">Room</span>
            <span className="font-display text-base text-slate-100">
              {room} <span className="text-slate-500">/ {FINAL_ROOM}</span>
            </span>
          </div>
        </>
      )}
      <div className="flex flex-col leading-tight">
        <span className="panel-title">Round</span>
        <span className="font-display text-base text-slate-100">{deploying ? '—' : combat.turn}</span>
      </div>
      {combat.vault ? (
        <>
          <div className="flex flex-col leading-tight">
            <span className="panel-title">Collapse</span>
            <span className={`font-display text-base ${vaultRoundsLeft(combat) <= 1 ? 'text-rose-300' : 'text-amber-200'}`}>
              {vaultRoundsLeft(combat)} {vaultRoundsLeft(combat) === 1 ? 'round' : 'rounds'}
            </span>
          </div>
          <div className="flex flex-col leading-tight">
            <span className="panel-title">Escaped</span>
            <span className="font-display text-base text-emerald-300">
              {combat.vault.escapedIds.length}/{combat.vault.entrantIds.length}
            </span>
          </div>
          <div className="flex flex-col leading-tight">
            <span className="panel-title">Loot</span>
            <span className="font-display text-base text-amber-200" title="Chests looted (chests waiting to be picked up)">
              {combat.vault.collected.length}
              {combat.vault.chests.length > 0 && <span className="text-xs text-amber-300/70"> (+{combat.vault.chests.length})</span>}
            </span>
          </div>
        </>
      ) : (
        <>
          <div className="flex flex-col leading-tight">
            <span className="panel-title">Foes</span>
            <span className="font-display text-base text-rose-300">{deploying ? '?' : enemiesLeft}</span>
          </div>
          <SpeedBonus par={speedPar(combat)} pct={speedBonusPct(combat, deploying ? 1 : combat.turn)} round={deploying ? 0 : combat.turn} />
        </>
      )}

      {combat.objective && (
        <Tooltip
          content={
            <p className="text-[11px] text-slate-300">
              The phylactery raises a thrall every other turn until destroyed; its thralls crumble with it. Break it by the end of round{' '}
              {combat.objective.deadline} for bonus treasure.
            </p>
          }
          side="bottom"
          width="w-64"
        >
          <div className="flex flex-col leading-tight">
            <span className="panel-title">Objective</span>
            <span
              className={`text-[12px] font-semibold ${
                combat.objective.status === 'done' ? 'text-emerald-300' : combat.objective.status === 'failed' ? 'text-slate-500 line-through' : 'text-amber-200'
              }`}
            >
              Break the phylactery {combat.objective.status === 'active' ? `(by round ${combat.objective.deadline})` : combat.objective.status === 'done' ? '✓' : ''}
            </span>
          </div>
        </Tooltip>
      )}
      {combat.bonusTreasure && !combat.objective && (
        <div className="flex flex-col leading-tight">
          <span className="panel-title">Reward</span>
          <span className="text-[12px] font-semibold text-amber-200">Bonus treasure</span>
        </div>
      )}

      <div className="flex flex-col leading-tight">
        <span className="panel-title">Gold</span>
        <span className="font-display text-base text-amber-200">
          {gold}g{roomGold > 0 ? <span className="ml-1 text-xs text-emerald-300">+{roomGold}</span> : null}
        </span>
      </div>

      {blessing && <BlessingChip id={blessing.id} summary={blessing.summary} />}

      <div className="ml-auto flex flex-wrap items-center justify-end gap-3">
        {canRestartRun && (
          <Tooltip
            content={
              <p className="text-[11px] text-slate-300">
                Replay this room from the start: same layout, your party exactly as it entered. You get <b>one</b> restart per run
                {restartsLeft > 0 ? '.' : ' — already used.'}
              </p>
            }
            side="bottom"
            width="w-64"
          >
            <button
              type="button"
              disabled={restartsLeft <= 0 || !playerTurn || isAnimating}
              onClick={() => {
                if (!confirmRestart) {
                  setConfirmRestart(true);
                  return;
                }
                setConfirmRestart(false);
                restartRoom();
              }}
              className={`rounded-md border px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wider transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${
                confirmRestart ? 'border-rose-400/70 bg-rose-500/20 text-rose-100' : 'border-amber-300/40 bg-amber-400/10 text-amber-100 hover:bg-amber-400/20'
              }`}
            >
              {confirmRestart ? 'Confirm restart?' : `Restart Level (${restartsLeft})`}
            </button>
          </Tooltip>
        )}
        <FollowToggle />
        <SpeedControl />
        <AudioControls />
        <span
          className={`rounded-full border px-3 py-1 text-[11px] font-semibold uppercase tracking-widest ${
            playerTurn ? 'border-cyan-400/40 bg-cyan-500/10 text-cyan-200' : 'border-rose-400/40 bg-rose-500/10 text-rose-200'
          }`}
        >
          {phaseLabel}
        </span>
        <button
          type="button"
          onClick={endTurn}
          data-tutorial="end-turn"
          disabled={!playerTurn || isAnimating}
          className={`btn-arcane px-5 py-2 text-sm text-white ${(spent || deploying) && !isAnimating ? 'animate-pulse' : ''}`}
          title={deploying ? 'Start battle (Enter)' : 'End turn (Enter)'}
        >
          {deploying ? 'Start Battle' : 'End Turn'}
        </button>
      </div>
    </header>
  );
}

const ROOM_KIND_STYLE: Record<RoomRecord['kind'], { label: string; color: string }> = {
  combat: { label: 'Battle', color: '#94a3b8' },
  elite: { label: 'Elite', color: '#f59e0b' },
  boss: { label: 'Boss', color: '#f43f5e' },
  ambush: { label: 'Ambush', color: '#fb7185' },
  vault: { label: 'Vault', color: '#34d399' },
  campfire: { label: 'Campfire', color: '#fb923c' },
  merchant: { label: 'Merchant', color: '#fcd34d' },
  encounter: { label: 'Encounter', color: '#a78bfa' },
};

function ActSummaryCard({
  act,
  start,
  end,
  records,
  bossName,
}: {
  act: ActNumber;
  start: number;
  end: number;
  records: RoomRecord[];
  bossName?: string;
}) {
  return (
    <div className="space-y-1.5 text-[11px] text-slate-300">
      <div className="flex items-baseline justify-between gap-2">
        <span className="font-display text-sm text-emerald-300">
          Act {ACT_LABELS[act].numeral} Cleared · {ACT_LABELS[act].title}
        </span>
        <span className="text-[10px] uppercase tracking-wider text-slate-400">
          Rooms {start}–{end}
        </span>
      </div>
      {bossName && <p className="text-rose-200">Boss felled: {bossName}</p>}
      {records.length > 0 && (
        <ul className="max-h-48 space-y-0.5 overflow-y-auto">
          {records.map((r) => (
            <li key={r.room} className="flex justify-between gap-2 text-[10px]">
              <span className="truncate text-slate-200">
                {r.room}. {r.title}
              </span>
              <span className="shrink-0 uppercase" style={{ color: ROOM_KIND_STYLE[r.kind].color }}>
                {ROOM_KIND_STYLE[r.kind].label}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** What a past (or the current) room held and how it went. */
function RoomCard({ record, current }: { record: RoomRecord; current: boolean }) {
  const style = ROOM_KIND_STYLE[record.kind];
  return (
    <div className="space-y-1.5 text-[11px] text-slate-300">
      <div className="flex items-baseline justify-between gap-2">
        <span className="font-display text-sm text-slate-100">{record.title}</span>
        <span className="text-[10px] uppercase tracking-wider" style={{ color: style.color }}>
          Room {record.room} · {style.label}
        </span>
      </div>
      {record.lines.length > 0 ? (
        <ul className="space-y-0.5">
          {record.lines.map((l, i) => (
            <li key={i} className="flex gap-1.5 leading-snug">
              <span className="text-violet-400">›</span>
              <span>{l}</span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-slate-500">{current ? 'In progress…' : 'Nothing taken.'}</p>
      )}
      {current && record.lines.length > 0 && <p className="text-[10px] text-slate-500">You are here.</p>}
    </div>
  );
}

/** The run's starting Blessing, with its full text on hover. */
function BlessingChip({ id, summary }: { id: keyof typeof BLESSINGS; summary: string | null }) {
  const def = BLESSINGS[id];
  if (!def) return null;
  const pact = !!def.cost;
  return (
    <Tooltip
      side="bottom"
      width="w-72"
      content={
        <div className="space-y-1.5 text-[11px] text-slate-300">
          <div className="flex items-baseline justify-between gap-2">
            <span className="font-display text-sm text-amber-100">{def.name}</span>
            <span className={`text-[10px] uppercase tracking-wider ${pact ? 'text-rose-300' : 'text-emerald-300'}`}>{pact ? 'Blessing · Pact' : 'Blessing'}</span>
          </div>
          <p className="text-emerald-200">{def.gain}</p>
          {def.cost && <p className="text-rose-300">Cost: {def.cost}</p>}
          {summary && <p className="border-t border-white/5 pt-1.5 text-slate-400">{summary}</p>}
        </div>
      }
    >
      <div className="flex cursor-help flex-col leading-tight">
        <span className="panel-title">Blessing</span>
        <span className={`flex items-center gap-1 text-[12px] font-semibold ${pact ? 'text-rose-200' : 'text-amber-200'}`}>
          <AbilityIcon icon={def.icon} size={13} />
          <span className="max-w-[160px] truncate">{def.name}</span>
        </span>
      </div>
    </Tooltip>
  );
}

/** Gold bonus for winning fast: shrinks each round until par, then it's gone. */
function SpeedBonus({ par, pct, round }: { par: number; pct: number; round: number }) {
  return (
    <Tooltip
      side="bottom"
      width="w-64"
      content={
        <div className="space-y-1 text-[11px] text-slate-300">
          <div className="font-display text-sm text-amber-100">Speed Bonus</div>
          <p>
            Clear the room fast for extra gold from every kill. Par for this room is <b>{par} rounds</b>: winning in round {par} adds +{Math.round(SPEED_BONUS_STEP * 100)}%, and
            each round sooner adds another +{Math.round(SPEED_BONUS_STEP * 100)}% (up to +{Math.round(SPEED_BONUS_MAX * 100)}%).
          </p>
          <p className={pct > 0 ? 'text-emerald-300' : 'text-slate-500'}>
            {pct > 0
              ? `Win ${round > 0 ? 'this round' : 'in round 1'} for +${Math.round(pct * 100)}% gold.`
              : `Past par (round ${par}) — no speed bonus this time.`}
          </p>
        </div>
      }
    >
      <div className="flex cursor-help flex-col leading-tight">
        <span className="panel-title">Speed</span>
        <span className={`font-display text-base ${pct > 0 ? 'text-emerald-300' : 'text-slate-500'}`}>
          {pct > 0 ? `+${Math.round(pct * 100)}%` : '—'}
          <span className="ml-1 text-[10px] text-slate-500">par {par}</span>
        </span>
      </div>
    </Tooltip>
  );
}
