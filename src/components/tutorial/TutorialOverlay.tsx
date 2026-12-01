import { useEffect, useState, type ReactNode } from 'react';
import { BOSSES } from '../../engine/data/rooms';
import { FINAL_ROOM } from '../../engine/data/constants';
import { savePref } from '../../store/prefs';
import { useGame, type TutorialProgress } from '../../store/gameStore';
import { TUTORIAL_DONE_KEY, TUTORIAL_STEPS, type TutorialTarget } from '../../tutorial/script';
import { rich } from '../ui/richText';

const BOSS_ROOMS = [...new Set([...Object.keys(BOSSES).map(Number), FINAL_ROOM])].sort((a, b) => a - b);

type NoteKey = keyof NonNullable<TutorialProgress['notes']>;

/**
 * Swap `{magic}` / `{physical}` / `{uproot}` / `{bump}` for the damage the Slayer actually took; `{combo}` for nothing
 * once either knock-on combo happened. Null when one hasn't happened, so the paragraph is left out.
 */
function fill(text: string, notes: TutorialProgress['notes']): string | null {
  let missing = false;
  const out = text.replace(/\{(magic|physical|uproot|bump|combo)\}/g, (_, k: NoteKey | 'combo') => {
    if (k === 'combo') {
      if (notes?.uproot === undefined && notes?.bump === undefined) missing = true;
      return '';
    }
    const v = notes?.[k];
    if (v === undefined) missing = true;
    return String(v ?? '');
  });
  return missing ? null : out;
}

/** Screen rect of the element tagged `data-tutorial={target}`, tracked while it moves or resizes. */
function useTargetRect(target: TutorialTarget | undefined): DOMRect | null {
  const [rect, setRect] = useState<DOMRect | null>(null);
  useEffect(() => {
    if (!target) {
      setRect(null);
      return;
    }
    let raf = 0;
    let last = '';
    const tick = () => {
      const el = document.querySelector(`[data-tutorial="${target}"]`);
      const r = el?.getBoundingClientRect() ?? null;
      const key = r ? `${r.x},${r.y},${r.width},${r.height}` : '';
      if (key !== last) {
        last = key;
        setRect(r && r.width > 0 && r.height > 0 ? r : null);
      }
      raf = requestAnimationFrame(tick);
    };
    tick();
    return () => cancelAnimationFrame(raf);
  }, [target]);
  return rect;
}

function Spotlight({ rect }: { rect: DOMRect }) {
  const pad = 6;
  return (
    <div
      className="pointer-events-none fixed z-40 animate-pulse rounded-xl border-2 border-amber-300 shadow-[0_0_24px_rgba(251,191,36,0.6)]"
      style={{ left: rect.left - pad, top: rect.top - pad, width: rect.width + pad * 2, height: rect.height + pad * 2 }}
    />
  );
}

function Card({ children, wide = false }: { children: ReactNode; wide?: boolean }) {
  return (
    <div
      className={`anim-fade-up panel pointer-events-auto absolute left-2 top-16 z-30 ${wide ? 'w-[360px]' : 'w-[300px]'} max-w-[calc(100%-1rem)] border-amber-300/40 p-3 shadow-[0_8px_32px_rgba(0,0,0,0.7)]`}
    >
      {children}
    </div>
  );
}

function ExitButton() {
  const backToMenu = useGame((s) => s.backToMenu);
  return (
    <button type="button" onClick={backToMenu} className="text-[10px] text-slate-500 underline decoration-dotted hover:text-slate-300">
      Exit tutorial
    </button>
  );
}

/** The coach card for the guided first fight, plus a spotlight on the part of the screen it talks about. */
export function TutorialOverlay() {
  const tutorial = useGame((s) => s.tutorial);
  const phase = useGame((s) => s.combat?.phase);
  const isAnimating = useGame((s) => s.isAnimating);
  const next = useGame((s) => s.nextTutorialStep);
  const back = useGame((s) => s.prevTutorialStep);
  const restart = useGame((s) => s.startTutorial);
  const backToMenu = useGame((s) => s.backToMenu);
  const step = tutorial ? TUTORIAL_STEPS[tutorial.step] : undefined;
  const live = !!tutorial && tutorial.step === tutorial.furthest;
  // A win can land mid-lesson (the Shield Bash may finish the Slayer): a read-only card the fight has reached
  // still shows first, and its Next leads to the victory card. Defeat, or a step still waiting on the fight, ends at once.
  const pendingCard = !!step && (!live || (!step.on && !step.until));
  const ended = (phase === 'DEFEAT' || (phase === 'VICTORY' && !pendingCard)) && !isAnimating;
  const rect = useTargetRect(ended ? undefined : step?.target);

  useEffect(() => {
    if (phase === 'VICTORY' && !isAnimating) savePref(TUTORIAL_DONE_KEY, '1');
  }, [phase, isAnimating]);

  if (!tutorial) return null;

  if (ended && phase === 'VICTORY') {
    return (
      <Card wide>
        <div className="panel-title text-amber-200">Tutorial complete</div>
        <div className="mt-1 font-display text-lg text-slate-100">Victory!</div>
        <div className="mt-2 space-y-2 text-[12px] leading-snug text-slate-300">
          <p>That is the heart of every fight. A full run adds more:</p>
          <ul className="list-disc space-y-1 pl-4 text-slate-400">
            <li>Pick a party of three from five classes, each with its own resource to master.</li>
            <li>After each room, every surviving hero drafts a new ability.</li>
            <li>Choose your path between doors: battles, merchants, campfires, shrines and vaults.</li>
            <li>Bosses wait in rooms {BOSS_ROOMS.join(' and ')}.</li>
          </ul>
        </div>
        <div className="mt-3 flex items-center gap-2">
          <button type="button" onClick={backToMenu} className="btn-arcane px-4 py-1.5 text-sm text-white">
            Back to menu
          </button>
          <button type="button" onClick={restart} className="text-[11px] text-slate-400 underline decoration-dotted hover:text-slate-200">
            Play again
          </button>
        </div>
      </Card>
    );
  }

  if (ended && phase === 'DEFEAT') {
    return (
      <Card>
        <div className="panel-title text-rose-300">Tutorial</div>
        <div className="mt-1 font-display text-lg text-slate-100">Your party fell</div>
        <p className="mt-2 text-[12px] leading-snug text-slate-300">
          Keep your heroes together, let the Guardian take the hits, and strike first. Give it another go.
        </p>
        <div className="mt-3 flex items-center gap-2">
          <button type="button" onClick={restart} className="btn-arcane px-4 py-1.5 text-sm text-white">
            Try again
          </button>
          <ExitButton />
        </div>
      </Card>
    );
  }

  if (!step) return null;
  // Only the step the fight has reached waits on the player; earlier cards are being re-read.
  const waits = live && (!!step.on || !!step.until);
  return (
    <>
      {rect && <Spotlight rect={rect} />}
      <Card>
        <div className="flex items-baseline justify-between gap-2">
          <span className="panel-title text-amber-200">
            Tutorial · {tutorial.step + 1}/{TUTORIAL_STEPS.length}
          </span>
          <ExitButton />
        </div>
        <div className="mt-1 font-display text-base text-slate-100">{step.title}</div>
        <div className="mt-1.5 space-y-1.5 text-[12px] leading-snug text-slate-300">
          {step.body.map((p, i) => {
            const text = fill(p, tutorial.notes);
            return text === null ? null : <p key={i}>{rich(text)}</p>;
          })}
        </div>
        <div className="mt-3 flex items-center gap-2">
          {tutorial.step > 0 && (
            <button
              type="button"
              onClick={back}
              title="Re-read the previous card"
              className="rounded-md border border-white/15 px-2.5 py-1 text-[11px] text-slate-300 hover:border-violet-300/60 hover:text-violet-100"
            >
              ‹ Back
            </button>
          )}
          {waits ? (
            <>
              <span className="ml-auto flex items-center gap-1.5 text-right text-[11px] text-amber-200/90">
                <span className="h-1.5 w-1.5 shrink-0 animate-pulse rounded-full bg-amber-300" />
                {step.waiting ?? 'Your move'}
              </span>
              {!step.required && (
                <button type="button" onClick={next} className="text-[10px] text-slate-500 underline decoration-dotted hover:text-slate-300">
                  Skip
                </button>
              )}
            </>
          ) : (
            <button type="button" onClick={next} className="btn-arcane ml-auto px-4 py-1 text-sm text-white">
              {live ? 'Next' : 'Next ›'}
            </button>
          )}
        </div>
      </Card>
    </>
  );
}
