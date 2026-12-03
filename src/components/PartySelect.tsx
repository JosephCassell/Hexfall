import { useState } from 'react';
import { getAbility } from '../engine/data/abilities';
import { HERO_CLASS_IDS, HERO_CLASSES } from '../engine/data/heroes';
import type { HeroClassId } from '../engine/types';
import { useGame } from '../store/gameStore';
import { AbilityIcon } from './art/AbilityIcon';
import { HeroArt } from './art/HeroArt';
import { AbilityTooltipContent } from './ui/AbilityTooltip';
import { Portrait } from './ui/Portrait';
import { ItemDefChip } from './ui/ItemChip';
import { STARTING_ITEMS } from '../engine/data/items';
import { Tooltip } from './ui/Tooltip';
import { FINAL_ROOM } from '../engine/data/constants';
import { BOSSES } from '../engine/data/rooms';

const BOSS_ROOMS = [...new Set([...Object.keys(BOSSES).map(Number), FINAL_ROOM])].sort((a, b) => a - b);
const BOSS_ROOMS_TEXT =
  BOSS_ROOMS.length <= 2
    ? BOSS_ROOMS.join(' and ')
    : `${BOSS_ROOMS.slice(0, -1).join(', ')} and ${BOSS_ROOMS[BOSS_ROOMS.length - 1]}`;
import { loadRun, type SavedRun } from '../store/persist';
import { DEV_TOOLS } from '../devTools';
import { loadPref } from '../store/prefs';
import { TUTORIAL_DONE_KEY } from '../tutorial/script';
import { useTipsStore } from '../store/tips';

const PARTY_SIZE = 3;

function Stat({ label, value, max, color }: { label: string; value: number; max: number; color: string }) {
  return (
    <div className="flex items-center gap-2 text-[11px]">
      <span className="w-6 font-bold text-slate-500">{label}</span>
      <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/5">
        <div className="h-full rounded-full" style={{ width: `${(value / max) * 100}%`, background: color }} />
      </div>
      <span className="w-5 text-right font-semibold text-slate-300">{value}</span>
    </div>
  );
}

function ClassCard({ id, picked, order, onToggle, disabled }: { id: HeroClassId; picked: boolean; order: number; onToggle: () => void; disabled: boolean }) {
  const cls = HERO_CLASSES[id];
  return (
    <div
      role="button"
      tabIndex={0}
      onClick={onToggle}
      onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && onToggle()}
      className={`anim-fade-up group relative flex w-[218px] flex-col overflow-visible rounded-xl border p-4 text-left transition-all duration-200 ${
        picked ? 'border-transparent bg-white/[0.07] -translate-y-1.5' : 'border-white/10 bg-white/[0.025] hover:-translate-y-1 hover:bg-white/[0.05]'
      } ${disabled && !picked ? 'opacity-50' : ''} cursor-pointer`}
      style={picked ? { boxShadow: `0 0 0 2px ${cls.color}, 0 0 40px -10px ${cls.color}` } : undefined}
    >
      {picked && (
        <span
          className="absolute -right-2 -top-2 flex h-7 w-7 items-center justify-center rounded-full font-display text-sm font-bold text-black"
          style={{ background: cls.color }}
        >
          {order}
        </span>
      )}
      <div className="relative mx-auto mb-2 h-32 w-32">
        <svg viewBox="-34 -34 68 68" className="h-full w-full">
          <circle r="31" fill="url(#tokenBase)" stroke={cls.color} strokeWidth="2" />
          <circle r="27" fill="none" stroke={cls.color} strokeWidth="0.6" opacity="0.4" />
          <g className={picked ? 'anim-spin-slow' : undefined}>
            <circle r="33" fill="none" stroke={cls.color} strokeWidth="1" strokeDasharray="4 6" opacity={picked ? 0.9 : 0.25} />
          </g>
          <g className="anim-bob">
            <HeroArt classId={id} />
          </g>
        </svg>
      </div>
      <div className="text-center">
        <div className="font-display text-lg tracking-wider text-slate-100">{cls.name}</div>
        <div className="text-[10px] uppercase tracking-[0.2em]" style={{ color: cls.color }}>
          {cls.role}
        </div>
      </div>
      <p className="mt-2 min-h-[48px] text-center text-[11px] leading-snug text-slate-400">{cls.description}</p>
      <div className="mt-3 space-y-1">
        <Stat label="HP" value={cls.maxHp} max={45} color="#22c55e" />
        <Stat label="MP" value={cls.mp} max={5} color="#22d3ee" />
        <Stat label="AP" value={cls.ap} max={3} color="#fcd34d" />
      </div>
      <div className="mt-3 border-t border-white/5 pt-2">
        <div className="mb-1 text-[9px] uppercase tracking-widest text-slate-500">Starting kit</div>
        <div className="flex gap-1.5">
          {cls.starting.map((a) => (
            <Tooltip key={a} content={<AbilityTooltipContent abilityId={a} />} width="w-64">
              <span className="flex items-center gap-1 rounded-md border border-white/10 bg-black/30 px-1.5 py-1 text-[10px] text-slate-200">
                <AbilityIcon icon={getAbility(a).icon} size={14} />
                {getAbility(a).name}
              </span>
            </Tooltip>
          ))}
        </div>
        <div className="mb-1 mt-2 text-[9px] uppercase tracking-widest text-slate-500">Starting gear</div>
        <div className="flex flex-wrap gap-1.5">
          {STARTING_ITEMS[id].map((itemId) => (
            <ItemDefChip key={itemId} defId={itemId} classId={id} />
          ))}
        </div>
        <div className="mb-1 mt-2 text-[9px] uppercase tracking-widest text-slate-500">Unlockable</div>
        <div className="flex flex-wrap gap-1">
          {cls.pool.map((a) => (
            <Tooltip key={a} content={<AbilityTooltipContent abilityId={a} />} width="w-64">
              <span className="flex h-6 w-6 items-center justify-center rounded border border-white/10 bg-black/30 text-slate-400 hover:text-violet-200">
                <AbilityIcon icon={getAbility(a).icon} size={14} />
              </span>
            </Tooltip>
          ))}
        </div>
      </div>
    </div>
  );
}

function ContinueRun({ run, onContinue, onDiscard }: { run: SavedRun; onContinue: () => void; onDiscard: () => void }) {
  const alive = run.party.filter((h) => h.alive).length;
  const when = new Date(run.savedAt).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });
  return (
    <div className="anim-fade-up panel mt-6 flex flex-wrap items-center gap-4 px-5 py-3">
      <div className="flex -space-x-2">
        {run.party.map((h) => (
          <span key={h.id}>
            <Portrait defId={h.classId} size={34} />
          </span>
        ))}
      </div>
      <div className="leading-tight">
        <div className="panel-title">Run in progress</div>
        <div className="text-sm text-slate-200">
          Room {run.room} / {FINAL_ROOM}
          {run.screen === 'blessing' ? ' · blessing' : run.screen === 'draft' ? ' · drafting' : run.screen === 'path' ? ' · choosing a path' : run.screen === 'encounter' ? ' · encounter' : ''} · {alive}/{run.party.length} standing
        </div>
        <div className="text-[10px] text-slate-500">Saved {when}</div>
      </div>
      <div className="ml-auto flex items-center gap-2">
        <button type="button" onClick={onContinue} className="btn-arcane px-6 py-2 text-sm text-white">
          Continue Run
        </button>
        <button
          type="button"
          onClick={onDiscard}
          className="rounded-md border border-white/10 px-3 py-2 text-[11px] text-slate-400 hover:border-rose-400/50 hover:text-rose-200"
        >
          Abandon
        </button>
      </div>
    </div>
  );
}

export function PartySelect() {
  const [picked, setPicked] = useState<HeroClassId[]>([]);
  const [saved, setSaved] = useState<SavedRun | null>(() => loadRun());
  const startRun = useGame((s) => s.startRun);
  const continueRun = useGame((s) => s.continueRun);
  const discardRun = useGame((s) => s.discardRun);
  const openDev = useGame((s) => s.openDev);
  const startTutorial = useGame((s) => s.startTutorial);
  const tipsUsed = useTipsStore((s) => s.off || s.seen.length > 0);
  const resetTips = useTipsStore((s) => s.reset);
  const [tutorialDone] = useState(() => loadPref(TUTORIAL_DONE_KEY, ['0', '1'], '0') === '1');
  const toggle = (id: HeroClassId) =>
    setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : p.length < PARTY_SIZE ? [...p, id] : p));

  return (
    <div className="scroll-thin flex h-full flex-col items-center overflow-y-auto overflow-x-hidden px-6 py-8">
      <div className="text-center">
        <div className="text-[11px] uppercase tracking-[0.5em] text-violet-300/70">A tactical hex roguelike</div>
        <h1 className="anim-title-glow mt-2 font-display text-6xl tracking-[0.3em] text-violet-100">HEXFALL</h1>
        <p className="mx-auto mt-3 max-w-xl text-sm text-slate-400">
          Thirty chambers across three Acts lie between you and the bottom of the Void Abyss. Draft a party of three, deploy them
          with care, and outpace the dead on the initiative track.
        </p>
      </div>

      {!tutorialDone && !saved && (
        <div className="anim-fade-up panel mt-6 flex flex-wrap items-center gap-4 border-amber-300/30 px-5 py-3">
          <div className="leading-tight">
            <div className="panel-title text-amber-200">New to Hexfall?</div>
            <div className="text-sm text-slate-300">A short guided fight teaches deploying, moving, attacking and initiative.</div>
          </div>
          <button type="button" onClick={startTutorial} className="btn-arcane ml-auto px-6 py-2 text-sm text-white">
            Play the Tutorial
          </button>
        </div>
      )}

      {saved && (
        <ContinueRun
          run={saved}
          onContinue={continueRun}
          onDiscard={() => {
            discardRun();
            setSaved(null);
          }}
        />
      )}

      <div className="mt-8 flex flex-wrap justify-center gap-4">
        {HERO_CLASS_IDS.map((id) => (
          <ClassCard
            key={id}
            id={id}
            picked={picked.includes(id)}
            order={picked.indexOf(id) + 1}
            onToggle={() => toggle(id)}
            disabled={picked.length >= PARTY_SIZE}
          />
        ))}
      </div>

      <div className="mt-8 flex flex-col items-center gap-3">
        <div className="flex gap-2">
          {Array.from({ length: PARTY_SIZE }, (_, i) => {
            const id = picked[i];
            const cls = id ? HERO_CLASSES[id] : null;
            return (
              <div
                key={i}
                className="flex h-10 w-28 items-center justify-center rounded-md border text-xs"
                style={cls ? { borderColor: cls.color, color: cls.color, background: `${cls.color}14` } : undefined}
              >
                {cls ? cls.name : <span className="text-slate-600">Empty</span>}
              </div>
            );
          })}
        </div>
        <button
          type="button"
          disabled={picked.length !== PARTY_SIZE}
          onClick={() => startRun(picked)}
          className="btn-arcane px-10 py-3 text-base text-white"
        >
          Descend
        </button>
        {saved && picked.length === PARTY_SIZE && (
          <p className="text-[11px] text-amber-300/80">Descending starts a new run and replaces your saved one.</p>
        )}
        <button type="button" onClick={startTutorial} className="text-[11px] text-amber-300/80 underline decoration-dotted hover:text-amber-200">
          {tutorialDone ? 'Replay the tutorial' : 'Play the tutorial'}
        </button>
        {tipsUsed && (
          <button type="button" onClick={resetTips} title="Show every first-time tip again" className="text-[11px] text-sky-300/70 underline decoration-dotted hover:text-sky-200">
            Reset tips
          </button>
        )}
        {DEV_TOOLS && (
          <button type="button" onClick={openDev} className="text-[11px] text-emerald-300/70 underline decoration-dotted hover:text-emerald-200">
            Dev Room (sandbox)
          </button>
        )}
        <p className="text-[11px] text-slate-500">
          {picked.length < PARTY_SIZE ? `Choose ${PARTY_SIZE - picked.length} more hero${PARTY_SIZE - picked.length === 1 ? '' : 'es'}.` : 'Your party is ready.'}
        </p>
      </div>

      <div className="mt-8 grid max-w-4xl grid-cols-1 gap-3 text-[12px] text-slate-400 md:grid-cols-3">
        <div className="panel p-3">
          <div className="panel-title mb-1 text-cyan-300">Move & Act</div>
          Each hero has <b className="text-cyan-300">MP</b> for moving hex-to-hex and <b className="text-amber-300">AP</b> for abilities. Spend
          them on your turn, then end it.
        </div>
        <div className="panel p-3">
          <div className="panel-title mb-1 text-rose-300">Deploy & Initiative</div>
          Before each fight, place your heroes in the bottom two rows — the enemy stays hidden until battle. Then every unit acts in{' '}
          <span className="text-violet-300">initiative</span> order, so a fast foe may strike between your heroes.
        </div>
        <div className="panel p-3">
          <div className="panel-title mb-1 text-violet-300">Grow Stronger</div>
          After each room every surviving hero drafts a new ability. Bosses wait in
          rooms {BOSS_ROOMS_TEXT}.
        </div>
      </div>
    </div>
  );
}
