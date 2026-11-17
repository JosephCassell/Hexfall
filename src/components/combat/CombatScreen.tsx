import { useEffect } from 'react';
import { getUnit, livingUnits } from '../../engine/state';
import { useGame } from '../../store/gameStore';
import { HexBoard } from '../board/HexBoard';
import { ActionBar } from './ActionBar';
import { IntelPanel } from './IntelPanel';
import { PartyPanel } from './PartyPanel';
import { PhaseBanner } from './PhaseBanner';
import { TopHud } from './TopHud';
import { TurnOrder } from './TurnOrder';

function useHotkeys() {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const s = useGame.getState();
      if (!s.combat) return;
      if (e.key >= '1' && e.key <= '4') {
        s.selectAbility(Number(e.key) - 1);
      } else if (e.key === 'Escape') {
        if (s.selectedAbility !== null) s.selectAbility(null);
        else s.selectUnit(null);
      } else if ((e.key === 'z' || e.key === 'Z') && !e.altKey) {
        e.preventDefault();
        s.undoMove();
      } else if (e.key === 'e' || e.key === 'E') {
        s.endTurn();
      } else if (e.key === 'Tab') {
        e.preventDefault();
        s.cycleHero();
      } else if ((e.key === 'f' || e.key === 'F') && !e.ctrlKey && !e.metaKey) {
        s.cycleSpeed();
      } else if (e.key === 'q' || e.key === 'Q') {
        const heroes = livingUnits(s.combat, 'hero');
        if (heroes[0]) s.selectUnit(heroes[0].id);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
}

export function CombatScreen() {
  useHotkeys();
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
            <HexBoard />
          </div>
          <TurnOrder />
          <PhaseBanner />
          {enemyActing && <div className="pointer-events-none absolute inset-0 ring-2 ring-inset ring-rose-500/30" />}
          <Legend />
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
    { swatch: 'bg-black border-violet-900', label: 'Pit (push = instant kill)' },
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
