import { useEffect, useState } from 'react';
import { FINAL_ROOM } from '../../engine/data/constants';
import { isBossRoom } from '../../engine/data/rooms';
import { combatGoldEarned } from '../../engine/run';
import { Tooltip } from '../ui/Tooltip';
import { activeUnit, livingUnits } from '../../engine/state';
import { vaultRoundsLeft } from '../../engine/vault';
import { useGame } from '../../store/gameStore';
import { AbilityIcon } from '../art/AbilityIcon';
import { AudioControls } from '../ui/AudioControls';
import { FollowToggle } from '../ui/FollowToggle';
import { SpeedControl } from '../ui/SpeedControl';

export function TopHud() {
  const combat = useGame((s) => s.combat);
  const room = useGame((s) => s.room);
  const gold = useGame((s) => s.gold);
  const isAnimating = useGame((s) => s.isAnimating);
  const endTurn = useGame((s) => s.endTurn);
  const restartsLeft = useGame((s) => s.restartsLeft);
  const canRestartRun = useGame((s) => !s.devMode && !!s.roomStart && s.roomStart.room === s.room);
  const restartRoom = useGame((s) => s.restartRoom);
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

  return (
    <header className="panel mx-3 mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-2">
      <div className="flex items-center gap-3">
        <span className="font-display text-lg tracking-[0.25em] text-violet-200 anim-title-glow">HEXFALL</span>
        <span className="hidden h-6 w-px bg-white/10 sm:block" />
      </div>

      <div className="flex items-center gap-1.5" title="Run progress">
        {Array.from({ length: FINAL_ROOM }, (_, i) => {
          const n = i + 1;
          const boss = isBossRoom(n);
          const done = n < room;
          const current = n === room;
          return (
            <div
              key={n}
              className={`flex items-center justify-center rounded-sm border text-[9px] font-bold transition-all ${
                boss ? 'h-6 w-6' : 'h-4 w-4'
              } ${
                current
                  ? 'border-violet-300 bg-violet-500/40 text-white shadow-[0_0_12px_rgba(139,92,246,0.8)]'
                  : done
                    ? 'border-emerald-500/50 bg-emerald-500/20 text-emerald-300'
                    : 'border-white/10 bg-white/[0.03] text-slate-600'
              } rotate-45`}
            >
              <span className="-rotate-45">{boss ? <AbilityIcon icon="skull" size={12} /> : n}</span>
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
        <div className="flex flex-col leading-tight">
          <span className="panel-title">Foes</span>
          <span className="font-display text-base text-rose-300">{deploying ? '?' : enemiesLeft}</span>
        </div>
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
