import { PLAYBACK_SPEEDS, useGame } from '../../store/gameStore';

/** 1× / 2× / 3× combat playback speed (F cycles). Persists per browser. */
export function SpeedControl() {
  const speed = useGame((s) => s.speed);
  const setSpeed = useGame((s) => s.setSpeed);
  return (
    <div
      className="flex h-8 items-center overflow-hidden rounded-md border border-violet-400/40 bg-violet-500/10 text-[11px] font-semibold"
      title="Combat animation speed (F cycles)"
      role="group"
      aria-label="Animation speed"
    >
      {PLAYBACK_SPEEDS.map((s) => (
        <button
          key={s}
          type="button"
          aria-pressed={speed === s}
          onClick={() => setSpeed(s)}
          className={`h-full px-2 transition-colors ${speed === s ? 'bg-violet-500/40 text-white' : 'text-violet-200/70 hover:bg-violet-500/20'}`}
        >
          {s}×
        </button>
      ))}
    </div>
  );
}
