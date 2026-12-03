import { FINAL_ROOM } from '../engine/data/constants';
import { getEnemy } from '../engine/data/enemies';
import { getHeroClass } from '../engine/data/heroes';
import { BOSSES } from '../engine/data/rooms';
import { useGame } from '../store/gameStore';
import { Portrait } from './ui/Portrait';

export function EndScreen({ victory }: { victory: boolean }) {
  const party = useGame((s) => s.party);
  const room = useGame((s) => s.room);
  const stats = useGame((s) => s.stats);
  const back = useGame((s) => s.backToMenu);
  const runBosses = useGame((s) => s.runBosses);
  const canRestart = useGame((s) => !victory && !s.devMode && s.restartsLeft > 0 && !!s.roomStart);
  const restartRoom = useGame((s) => s.restartRoom);
  const finalBossName = getEnemy(runBosses[FINAL_ROOM] ?? BOSSES[FINAL_ROOM] ?? 'lich').name;
  return (
    <div className="flex h-full flex-col items-center justify-center gap-6 px-6 text-center">
      <div className="anim-fade-up">
        <div className={`text-[11px] uppercase tracking-[0.5em] ${victory ? 'text-amber-300/80' : 'text-rose-400/80'}`}>
          {victory ? 'The crypt falls silent' : `Fallen in room ${room}`}
        </div>
        <h1
          className={`mt-2 font-display text-6xl tracking-[0.3em] ${
            victory ? 'text-amber-100 [text-shadow:0_0_30px_rgba(251,191,36,0.6)]' : 'text-rose-200 [text-shadow:0_0_30px_rgba(225,29,72,0.6)]'
          }`}
        >
          {victory ? 'VICTORY' : 'DEFEAT'}
        </h1>
        <p className="mx-auto mt-3 max-w-md text-sm text-slate-400">
          {victory
            ? `The ${finalBossName} is destroyed and the Abyss falls silent. Songs will be sung of this company.`
            : 'The darkness claims another band of heroes. Perhaps a different party — or different choices — will fare better.'}
        </p>
      </div>
      <div className="flex gap-4">
        {party.map((h) => (
          <div key={h.id} className="panel anim-fade-up flex w-40 flex-col items-center gap-1 p-3">
            <Portrait defId={h.classId} size={64} dim={!h.alive} />
            <div className="font-display text-sm text-slate-100">{h.name}</div>
            <div className="text-[10px] uppercase tracking-widest" style={{ color: getHeroClass(h.classId).color }}>
              {getHeroClass(h.classId).name}
            </div>
            <div className="text-[10px] text-slate-500">{h.abilities.length} abilities</div>
          </div>
        ))}
      </div>
      <div className="panel flex gap-8 px-6 py-3 text-sm">
        <div>
          <div className="panel-title">Rooms</div>
          <div className="font-display text-xl">{victory ? room : room - 1}</div>
        </div>
        <div>
          <div className="panel-title">Turns</div>
          <div className="font-display text-xl">{stats.turns}</div>
        </div>
        <div>
          <div className="panel-title">Kills</div>
          <div className="font-display text-xl">{stats.kills}</div>
        </div>
        <div>
          <div className="panel-title">Damage</div>
          <div className="font-display text-xl">{stats.damageDealt}</div>
        </div>
      </div>
      <div className="flex flex-col items-center gap-3">
        {canRestart && (
          <button
            type="button"
            onClick={restartRoom}
            className="rounded-md border border-amber-300/50 bg-amber-400/10 px-10 py-3 font-display tracking-wider text-amber-100 hover:bg-amber-400/20"
            title="Replay this room from the start with your party as it entered. One restart per run."
          >
            Restart Level (1 left)
          </button>
        )}
        <button type="button" onClick={back} className="btn-arcane px-10 py-3 text-white">
          New Run
        </button>
      </div>
    </div>
  );
}
