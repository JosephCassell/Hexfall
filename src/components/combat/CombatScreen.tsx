import { activeIndices } from '../../engine/kit';
import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { LIMITS, useLayout } from '../../store/layoutSettings';
import { CollapsedStrip, CollapseButton, ResizeHandle, Zoom } from '../ui/Resizable';
import { getUnit } from '../../engine/state';
import { useGame } from '../../store/gameStore';
import { useTips } from '../../store/tips';
import type { TipId } from '../../tips/tips';
import { isTypingTarget } from '../../ui/keys';
import { useCamera } from '../../three/camera/cameraStore';
import { ActionBar } from './ActionBar';
import { DevPanel } from './DevPanel';
import { DEV_TOOLS } from '../../devTools';
import { ControlsCard } from './ControlsCard';
import { IntelPanel } from './IntelPanel';
import { PartyPanel } from './PartyPanel';
import { PhaseBanner } from './PhaseBanner';
import { TopHud } from './TopHud';
import { TurnOrder } from './TurnOrder';
import { TutorialOverlay } from '../tutorial/TutorialOverlay';

// three.js and the 3D scene download separately, so the menu opens fast.
const Board3D = lazy(() => import('../../three/Board3D'));

/**
 * Combat hotkeys. Q/E and WASD/arrows belong to the 3D camera (see TacticalCamera).
 * Ignored while typing in a field or with Ctrl/Cmd/Alt held; only mounted on the combat screen.
 */
function useHotkeys() {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const s = useGame.getState();
      if (!s.combat || isTypingTarget(e.target) || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === 'Enter') {
        // Stop a focused button from also "clicking" on Enter, then end the turn.
        e.preventDefault();
        if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
        if (!e.repeat) s.endTurn();
      } else if (e.key >= '1' && e.key <= '5') {
        // 1–5 pick the hero's active abilities; passives sit after them and are never cast.
        const unit = s.selectedUnitId ? s.combat.units.find((u) => u.id === s.selectedUnitId) : undefined;
        const idx = unit ? activeIndices(unit.abilities)[Number(e.key) - 1] : undefined;
        if (idx !== undefined) s.selectAbility(idx);
      } else if (e.key === 'Escape') {
        if (s.devArm) s.armDevSpawn(null);
        else if (s.selectedAbility !== null || s.selectedConsumable !== null) s.selectAbility(null);
        else s.selectUnit(null);
      } else if ((e.key === 'z' || e.key === 'Z') && !e.altKey) {
        e.preventDefault();
        s.undoMove();
      } else if (e.key === 'g' || e.key === 'G') {
        if (!e.repeat) s.guard();
      } else if (e.key === 'x' || e.key === 'X') {
        if (!e.repeat) s.meditate();
      } else if (e.key === 'Tab') {
        e.preventDefault();
        s.cycleHero();
      } else if ((e.key === 'f' || e.key === 'F') && !e.ctrlKey && !e.metaKey) {
        s.cycleSpeed();
      } else if (e.key === 't' || e.key === 'T') {
        useCamera.getState().toggleTactical();
      } else if (e.key === 'c' || e.key === 'C') {
        useCamera.getState().requestFrame();
      } else if (e.key === 'r' || e.key === 'R') {
        useCamera.getState().requestReset();
      } else if (e.key === '[') {
        useLayout.getState().toggle('partyOpen');
      } else if (e.key === ']') {
        useLayout.getState().toggle('intelOpen');
      } else if (e.key === 'b' || e.key === 'B') {
        useLayout.getState().toggle('actionOpen');
      } else if (e.key === 'h' || e.key === 'H') {
        useLayout.getState().toggleAll();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
}

function useWindowWidth() {
  const [w, setW] = useState(() => window.innerWidth);
  useEffect(() => {
    const onResize = () => setW(window.innerWidth);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);
  return w;
}

/** The board always keeps at least this much width; sidebars shrink first. */
const MIN_BOARD = 360;
/** Ability bar height at 100% scale, used to turn drag distance into a scale change. */
const ACTION_BASE_HEIGHT = 92;

/**
 * Sidebar widths actually used this frame: the saved widths, scaled down together
 * (never below their minimums) when the window is too narrow to fit them beside the board.
 */
function fitSidebars(vw: number, party: number | null, intel: number | null) {
  const room = vw - MIN_BOARD - 24 - 24; // outer padding + two gutters
  const want = (party ?? 0) + (intel ?? 0);
  if (want <= room || want === 0) return { party, intel };
  const k = Math.max(0, room) / want;
  return {
    party: party === null ? null : Math.max(LIMITS.partyWidth[0], Math.floor(party * k)),
    intel: intel === null ? null : Math.max(LIMITS.intelWidth[0], Math.floor(intel * k)),
  };
}

export function CombatScreen() {
  useHotkeys();
  const devMode = useGame((s) => s.devMode);
  // First-time tips in a real run: what a room pays, then each class resource the first time that class fights.
  const inRun = useGame((s) => !s.devMode && !s.tutorial);
  const heroClasses = useGame((s) => [...new Set(s.combat?.units.filter((u) => u.team === 'hero').map((u) => u.defId) ?? [])].join(','));
  useTips(['runCombat', ...(heroClasses ? heroClasses.split(',').map((c) => `class:${c}` as TipId) : [])], inRun);
  const isAnimating = useGame((s) => s.isAnimating);
  const enemyActing = useGame((s) => !!s.combat && !!s.activeUnitId && getUnit(s.combat, s.activeUnitId)?.team === 'enemy');
  const layout = useLayout();
  const vw = useWindowWidth();
  const fit = fitSidebars(vw, layout.partyOpen ? layout.partyWidth : null, layout.intelOpen ? layout.intelWidth : null);
  const dragStart = useRef(0);

  return (
    <div className="flex h-full flex-col overflow-hidden">
      <Zoom scale={layout.uiScale} className="shrink-0">
        <TopHud />
      </Zoom>
      <div className="flex min-h-0 flex-1 px-3 pt-3">
        {fit.party !== null ? (
          <>
            <PartyPanel width={fit.party} />
            <ResizeHandle
              axis="x"
              title="Drag to resize the party panel · double-click to reset"
              onStart={() => (dragStart.current = fit.party ?? layout.partyWidth)}
              onDrag={(d) => layout.set({ partyWidth: dragStart.current + d })}
              onReset={() => layout.set({ partyWidth: 240 })}
            />
          </>
        ) : (
          <>
            <CollapsedStrip label="Party" side="left" hotkey="[" onOpen={() => layout.toggle('partyOpen')} />
            <div className="w-3 shrink-0" />
          </>
        )}
        <main data-tutorial="board" className="panel relative min-w-0 flex-1 overflow-hidden">
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(139,92,246,0.08),transparent_65%)]" />
          <div className={`absolute inset-0 p-2 ${isAnimating ? 'cursor-wait' : ''}`}>
            <Suspense fallback={<div className="flex h-full items-center justify-center text-xs text-slate-500">Loading board…</div>}>
              <Board3D />
            </Suspense>
          </div>
          <TurnOrder />
          <PhaseBanner />
          {enemyActing && <div className="pointer-events-none absolute inset-0 ring-2 ring-inset ring-rose-500/30" />}
          {layout.showLegend && <Legend />}
          {DEV_TOOLS && devMode && <DevPanel />}
          <ControlsCard />
          <TutorialOverlay />
        </main>
        {fit.intel !== null ? (
          <>
            <ResizeHandle
              axis="x"
              title="Drag to resize the inspect panel · double-click to reset"
              onStart={() => (dragStart.current = fit.intel ?? layout.intelWidth)}
              onDrag={(d) => layout.set({ intelWidth: dragStart.current - d })}
              onReset={() => layout.set({ intelWidth: 288 })}
            />
            <IntelPanel width={fit.intel} />
          </>
        ) : (
          <>
            <div className="w-3 shrink-0" />
            <CollapsedStrip label="Inspect" side="right" hotkey="]" onOpen={() => layout.toggle('intelOpen')} />
          </>
        )}
      </div>
      {layout.actionOpen ? (
        <>
          <ResizeHandle
            axis="y"
            title="Drag to resize the ability bar · double-click to reset"
            onStart={() => (dragStart.current = layout.actionScale)}
            onDrag={(d) => layout.set({ actionScale: dragStart.current - d / ACTION_BASE_HEIGHT })}
            onReset={() => layout.set({ actionScale: 1 })}
            className="mx-auto w-40"
          />
          <div className="relative mx-3 mb-3 shrink-0">
            <Zoom scale={layout.actionScale}>
              <ActionBar />
            </Zoom>
            <div className="absolute right-1.5 top-1">
              <CollapseButton side="down" label="ability bar" hotkey="B" onClick={() => layout.toggle('actionOpen')} />
            </div>
          </div>
        </>
      ) : (
        <button
          type="button"
          onClick={() => layout.toggle('actionOpen')}
          title="Show the ability bar (B)"
          className="panel mx-3 my-2 shrink-0 py-0.5 text-center text-[10px] uppercase tracking-widest text-slate-500 transition-colors hover:text-violet-200"
        >
          ▴ Abilities (B)
        </button>
      )}
    </div>
  );
}

function Legend() {
  const vault = useGame((s) => !!s.combat?.vault);
  const items = vault
    ? [
        { swatch: 'bg-cyan-400/30 border-cyan-300', label: 'Reachable' },
        { swatch: 'bg-amber-400/20 border-amber-300 border-dashed', label: 'Valid target' },
        { swatch: 'bg-emerald-400/30 border-emerald-300', label: 'Exit portal' },
        { swatch: 'bg-amber-400/60 border-amber-200', label: 'Chest / gold (walk over to take)' },
        { swatch: 'bg-orange-500/40 border-yellow-300 border-dashed', label: 'Collapses next round' },
        { swatch: 'bg-black border-violet-900', label: 'Pit (impassable)' },
      ]
    : [
        { swatch: 'bg-cyan-400/30 border-cyan-300', label: 'Reachable' },
        { swatch: 'bg-amber-400/20 border-amber-300 border-dashed', label: 'Valid target' },
        { swatch: 'bg-slate-900/80 border-slate-400 border-dashed', label: 'No line of sight' },
        { swatch: 'bg-rose-500/20 border-rose-400/60', label: 'Enemy threat (hover)' },
        { swatch: 'bg-rose-500/40 border-rose-300', label: 'Ability area' },
        { swatch: 'bg-violet-500/20 border-violet-300 border-dashed', label: 'Deploy zone' },
        { swatch: 'bg-orange-500/40 border-yellow-300 border-dashed', label: 'Boss wind-up (lands next turn)' },
        { swatch: 'bg-black border-violet-900', label: 'Pit / chasm edge (push = instant kill)' },
        { swatch: 'bg-slate-600 border-slate-400', label: 'Wall edge (push = bump)' },
      ];
  return (
    <div className="pointer-events-none absolute bottom-2 left-2 flex flex-wrap gap-x-3 gap-y-1 rounded-md bg-black/40 px-2 py-1 text-[10px] text-slate-400">
      {items.map((i) => (
        <span key={i.label} className="flex items-center gap-1">
          <span className={`h-2.5 w-2.5 border ${i.swatch}`} />
          {i.label}
        </span>
      ))}
    </div>
  );
}
