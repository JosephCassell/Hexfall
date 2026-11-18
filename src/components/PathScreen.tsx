import { FINAL_ROOM } from '../engine/data/constants';
import { isBossRoom, THEME_INFO } from '../engine/data/rooms';
import { enemySummary } from '../engine/run';
import type { Door as DoorSpec, IconId, RoomTheme } from '../engine/types';
import { useGame } from '../store/gameStore';
import { AbilityIcon } from './art/AbilityIcon';
import { HeroSheet } from './HeroSheet';

const THEME_ICON: Record<RoomTheme, IconId> = {
  standard: 'sword',
  horde: 'summon',
  hazard: 'fire',
  elite: 'shield',
  ritual: 'gem',
};

/** Tag chip colour: warnings red, rewards gold, everything else neutral. */
function tagTone(tag: string): string {
  if (/treasure|bonus|safe/i.test(tag)) return 'border-amber-300/40 bg-amber-400/10 text-amber-200';
  if (/hazard|pit|volatile|barrel|boss|chasm|edges/i.test(tag)) return 'border-rose-400/40 bg-rose-500/10 text-rose-200';
  if (/objective/i.test(tag)) return 'border-emerald-300/40 bg-emerald-400/10 text-emerald-200';
  return 'border-white/10 bg-white/5 text-slate-300';
}

function Door({ door, boss, onPick }: { door: DoorSpec; boss: boolean; onPick: () => void }) {
  const combat = door.kind === 'combat';
  const theme = THEME_INFO[door.theme ?? 'standard'];
  const title = boss ? 'Boss Chamber' : combat ? theme.title : door.scouted ? 'Encounter' : 'Unknown';
  const text = boss
    ? 'Something enormous stirs beyond this door. There is no way around it.'
    : combat
      ? theme.text
      : door.scouted
        ? 'Your scouts found no ambush: a spring, a cache, a shrine, an altar, a training ground or a campfire.'
        : 'A healing spring, treasure, a shrine, a cursed or bloody altar, a training ground, a campfire — or an ambush.';
  const tone = boss
    ? 'border-rose-500/60 hover:border-rose-300 hover:shadow-[0_0_32px_-6px_rgba(244,63,94,0.8)]'
    : combat
      ? 'border-amber-400/30 hover:border-amber-300 hover:shadow-[0_0_28px_-8px_rgba(251,191,36,0.8)]'
      : 'border-violet-400/30 hover:border-violet-300 hover:shadow-[0_0_28px_-8px_rgba(167,139,250,0.8)]';
  return (
    <button type="button" onClick={onPick} className={`panel anim-fade-up group flex w-60 flex-col items-center gap-3 p-5 text-center transition-all ${tone}`}>
      <div
        className={`flex h-24 w-20 items-center justify-center rounded-t-full border-2 bg-black/40 ${
          boss ? 'border-rose-400/70 text-rose-300' : combat ? 'border-amber-300/50 text-amber-200' : 'border-violet-300/50 text-violet-200'
        }`}
      >
        {combat ? <AbilityIcon icon={boss ? 'skull' : THEME_ICON[door.theme ?? 'standard']} size={34} /> : <span className="font-display text-4xl">?</span>}
      </div>
      <div className="font-display text-lg tracking-wider text-slate-100">{title}</div>
      {door.tags.length > 0 && (
        <div className="flex flex-wrap justify-center gap-1">
          {door.tags.map((t) => (
            <span key={t} className={`rounded border px-1.5 py-0.5 text-[10px] font-semibold ${tagTone(t)}`}>
              {t}
            </span>
          ))}
        </div>
      )}
      <p className="text-[11px] leading-snug text-slate-400">{text}</p>
      {door.enemies && door.enemies.length > 0 && (
        <p className="rounded border border-sky-400/20 bg-sky-500/5 px-2 py-1 text-[10px] leading-snug text-sky-200">
          <span className="font-semibold">Scouted:</span> {enemySummary(door.enemies)}
        </p>
      )}
    </button>
  );
}

export function PathScreen() {
  const party = useGame((s) => s.party);
  const room = useGame((s) => s.room);
  const doors = useGame((s) => s.pathChoices);
  const choose = useGame((s) => s.choosePath);
  const next = room + 1;
  const boss = isBossRoom(next);

  return (
    <div className="scroll-thin flex h-full flex-col items-center overflow-y-auto overflow-x-hidden px-6 py-6">
      <div className="text-center">
        <div className="text-[11px] uppercase tracking-[0.45em] text-amber-300/80">
          Room {next} / {FINAL_ROOM}
        </div>
        <h2 className="mt-1 font-display text-4xl tracking-[0.25em] text-amber-100 [text-shadow:0_0_24px_rgba(251,191,36,0.5)]">
          Choose Your Path
        </h2>
        <p className="mt-2 text-sm text-slate-400">
          {doors.length > 1 ? 'The corridor forks. Pick a door.' : boss ? 'The way ahead is sealed but for one door.' : 'Only one way forward.'}
        </p>
      </div>

      <div className="mt-6 flex flex-wrap justify-center gap-4">
        {doors.map((door, i) => (
          <Door key={i} door={door} boss={boss && door.kind === 'combat'} onPick={() => choose(i)} />
        ))}
      </div>

      <div className="panel-title mt-8">Your party</div>
      <div className="mt-2 flex flex-wrap justify-center gap-3">
        {party.map((h) => (
          <HeroSheet key={h.id} hero={h} />
        ))}
      </div>
    </div>
  );
}
