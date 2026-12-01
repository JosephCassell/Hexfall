import { useGame } from '../../store/gameStore';
import { currentTip, useTipsStore } from '../../store/tips';
import { TIPS } from '../../tips/tips';
import { rich } from './richText';

/**
 * The one first-time tip on screen: the first tip a mounted screen asked for that this browser hasn't seen.
 * Hidden in the tutorial (its coach cards do the teaching) and in the Dev Room.
 */
export function TipHost() {
  const id = useTipsStore(currentTip);
  const remaining = useTipsStore((s) => (s.off ? 0 : new Set(s.requests.flatMap((r) => r.ids).filter((t) => !s.seen.includes(t))).size));
  const dismiss = useTipsStore((s) => s.dismiss);
  const hideAll = useTipsStore((s) => s.hideAll);
  const quiet = useGame((s) => !!s.tutorial || s.devMode || s.screen === 'dev' || s.screen === 'select');
  const combat = useGame((s) => s.screen === 'combat');
  if (!id || quiet) return null;
  const tip = TIPS[id];
  return (
    <div
      key={id}
      role="dialog"
      aria-label={tip.title}
      className={`anim-fade-up panel fixed right-4 z-50 w-[320px] max-w-[calc(100vw-2rem)] border-sky-300/40 p-3 shadow-[0_8px_32px_rgba(0,0,0,0.7)] ${
        combat ? 'bottom-36' : 'bottom-6'
      }`}
    >
      <div className="flex items-baseline justify-between gap-2">
        <span className="panel-title text-sky-200">Tip{remaining > 1 ? ` · ${remaining - 1} more` : ''}</span>
        <button type="button" onClick={hideAll} className="text-[10px] text-slate-500 underline decoration-dotted hover:text-slate-300">
          Hide all tips
        </button>
      </div>
      <div className="mt-1 font-display text-base text-slate-100">{tip.title}</div>
      <div className="mt-1.5 space-y-1.5 text-[12px] leading-snug text-slate-300">
        {tip.body.map((p, i) => (
          <p key={i}>{rich(p)}</p>
        ))}
      </div>
      <div className="mt-3 flex justify-end">
        <button type="button" onClick={() => dismiss(id)} className="btn-arcane px-4 py-1 text-sm text-white">
          Got it
        </button>
      </div>
    </div>
  );
}
