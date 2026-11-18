import { lazy, Suspense, useEffect } from 'react';
import { getUnit } from '../../engine/state';
import { useGame } from '../../store/gameStore';
import { isTypingTarget } from '../../ui/keys';
import { useCamera } from '../../three/camera/cameraStore';
import { ActionBar } from './ActionBar';
import { DevPanel } from './DevPanel';
import { ControlsCard } from './ControlsCard';
import { IntelPanel } from './IntelPanel';
import { PartyPanel } from './PartyPanel';
import { PhaseBanner } from './PhaseBanner';
import { TopHud } from './TopHud';
import { TurnOrder } from './TurnOrder';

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
      } else if (e.key >= '1' && e.key <= '4') {
        s.selectAbility(Number(e.key) - 1);
      } else if (e.key === 'Escape') {
        if (s.devArm) s.armDevSpawn(null);
        else if (s.selectedAbility !== null) s.selectAbility(null);
        else s.selectUnit(null);
      } else if ((e.key === 'z' || e.key === 'Z') && !e.altKey) {
        e.preventDefault();
        s.undoMove();
      } else if (e.key === 'g' || e.key === 'G') {
        if (!e.repeat) s.guard();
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
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
}

export function CombatScreen() {
  useHotkeys();
  const devMode = useGame((s) => s.devMode);
  const isAnimating = useGame((s) => s.isAnimating);
  const enemyActing = useGame((s) => !!s.combat && !!s.activeUnitId && getUnit(s.combat, s.activeUnitId)?.team === 'enemy');
  return (
    <div className="flex h-full flex-col overflow-hidden">
      <TopHud />
      <div className="flex min-h-0 flex-1 gap-3 p-3">
        <PartyPanel />
        <main className="panel relative min-w-0 flex-1 overflow-hidden">
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(139,92,246,0.08),transparent_65%)]" />
          <div className={`absolute inset-0 p-2 ${isAnimating ? 'cursor-wait' : ''}`}>
            <Suspense fallback={<div className="flex h-full items-center justify-center text-xs text-slate-500">Loading board…</div>}>
              <Board3D />
            </Suspense>
          </div>
          <TurnOrder />
          <PhaseBanner />
          {enemyActing && <div className="pointer-events-none absolute inset-0 ring-2 ring-inset ring-rose-500/30" />}
          <Legend />
          {devMode && <DevPanel />}
          <ControlsCard />
        </main>
        <IntelPanel />
      </div>
      <ActionBar />
    </div>
  );
}

function Legend() {
  const items = [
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
