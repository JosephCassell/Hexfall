import { getHeroClass, isHeroClassId } from '../../engine/data/heroes';
import { getStance } from '../../engine/data/stances';
import { isEscaped, livingUnits } from '../../engine/state';
import type { Unit } from '../../engine/types';
import { useGame } from '../../store/gameStore';
import { AbilityIcon } from '../art/AbilityIcon';
import { HpBar, Pips } from '../ui/Bars';
import { Portrait } from '../ui/Portrait';
import { StatusBadge } from '../ui/StatusBadge';
import { CollapseButton, Zoom } from '../ui/Resizable';
import { useLayout } from '../../store/layoutSettings';

function HeroCard({ unit }: { unit: Unit }) {
  const selected = useGame((s) => s.selectedUnitId === unit.id);
  const view = useGame((s) => s.view[unit.id]);
  const selectUnit = useGame((s) => s.selectUnit);
  const ready = useGame((s) => !!s.combat && s.combat.group.includes(unit.id) && s.combat.group[0] !== unit.id);
  const escaped = useGame((s) => !!s.combat && isEscaped(s.combat, unit.id));
  if (!isHeroClassId(unit.defId)) return null;
  const cls = getHeroClass(unit.defId);
  const hp = view?.hp ?? unit.hp;
  const shield = view?.shield ?? unit.shield;
  const alive = unit.alive && !escaped && (view ? view.alive : true);

  return (
    <button
      type="button"
      onClick={() => alive && selectUnit(unit.id)}
      className={`relative w-full overflow-hidden rounded-lg border p-2.5 text-left transition-all ${
        selected ? 'border-transparent bg-white/[0.06]' : 'border-white/5 bg-white/[0.02] hover:bg-white/[0.05]'
      } ${alive ? '' : escaped ? 'opacity-75' : 'opacity-50'}`}
      style={selected ? { boxShadow: `0 0 0 1.5px ${cls.color}, 0 0 22px -6px ${cls.color}` } : undefined}
    >
      <div className="absolute inset-y-0 left-0 w-1" style={{ background: cls.color }} />
      <div className="flex items-center gap-2.5">
        <Portrait defId={unit.defId} size={46} dim={!unit.alive} />
        <div className="min-w-0 flex-1">
          <div className="flex items-baseline justify-between gap-1">
            <span className="truncate font-display text-sm text-slate-100">{unit.name}</span>
            <span className="flex items-center gap-1 text-[10px] text-slate-500">
              {ready && (
                <span className="rounded border border-cyan-400/50 bg-cyan-500/10 px-1 text-[9px] font-semibold uppercase text-cyan-200" title="Shares this turn — click to switch">
                  Ready
                </span>
              )}
              <span title="Initiative">Init {unit.initiative}</span>
            </span>
          </div>
          <div className="text-[10px] uppercase tracking-wider" style={{ color: cls.color }}>
            {cls.name}
          </div>
        </div>
      </div>
      {alive ? (
        <div className="mt-2 space-y-1.5">
          <HpBar hp={hp} maxHp={unit.maxHp} shield={shield} />
          <div className="flex items-center justify-between">
            <Pips value={unit.ap} max={unit.maxAp} color="#fcd34d" label="AP" />
            {(unit.maxMalice ?? 0) > 0 ? (
              <Pips value={unit.malice ?? 0} max={unit.maxMalice ?? 0} color="#fb7185" label="Malice" />
            ) : (unit.maxZeal ?? 0) > 0 ? (
              <Pips value={unit.zeal ?? 0} max={unit.maxZeal ?? 0} color="#c084fc" label="Zeal" />
            ) : (unit.maxPrep ?? 0) > 0 ? (
              <Pips value={unit.prep ?? 0} max={unit.maxPrep ?? 0} color="#34d399" label="Prep" />
            ) : unit.stance ? (
              (() => {
                const st = getStance(unit.stance);
                return (
                  <span
                    className="inline-flex items-center gap-1 rounded border px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider"
                    style={{ borderColor: `${st.color}66`, backgroundColor: `${st.color}18`, color: st.color }}
                    title={`${st.name}: ${st.summary}`}
                  >
                    <AbilityIcon icon={st.icon} size={10} />
                    {st.name}
                  </span>
                );
              })()
            ) : (
              <Pips value={unit.mana} max={unit.maxMana} color="#38bdf8" label="Mana" />
            )}
            <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-500" title="Hexes per move action (1 AP)">
              Move <b className="text-sm text-cyan-300">{unit.mp}</b>
            </span>
          </div>
          {unit.statuses.length > 0 && (
            <div className="flex flex-wrap gap-1">
              {unit.statuses.map((st) => (
                <StatusBadge key={st.id} status={st} />
              ))}
            </div>
          )}
        </div>
      ) : escaped ? (
        <div className="mt-2 font-display text-xs tracking-widest text-emerald-300">ESCAPED</div>
      ) : (
        <div className="mt-2 font-display text-xs tracking-widest text-rose-400">FALLEN</div>
      )}
    </button>
  );
}

export function PartyPanel({ width }: { width: number }) {
  const combat = useGame((s) => s.combat);
  const scale = useLayout((s) => s.uiScale);
  const toggle = useLayout((s) => s.toggle);
  if (!combat) return null;
  const heroes = combat.units.filter((u) => u.team === 'hero');
  const living = livingUnits(combat, 'hero').length;
  const escaped = combat.vault?.escapedIds.length ?? 0;
  return (
    <aside className="panel min-h-0 shrink-0 overflow-hidden" style={{ width }}>
      <Zoom scale={scale} className="scroll-thin flex h-full flex-col gap-2 overflow-y-auto p-3">
      <div className="flex items-center justify-between gap-1">
        <span className="panel-title">Party</span>
        <span className="ml-auto truncate text-[10px] text-slate-500">
          {combat.vault ? `${escaped} escaped · ${living} inside` : `${living} standing`}
        </span>
        <CollapseButton side="left" label="party panel" hotkey="[" onClick={() => toggle('partyOpen')} />
      </div>
      {heroes.map((u) => (
        <HeroCard key={u.id} unit={u} />
      ))}
      <div className="mt-auto space-y-1 rounded-md border border-white/5 bg-black/20 p-2 text-[10px] leading-relaxed text-slate-500">
        {combat.phase === 'DEPLOY' ? (
          <div>
            <b className="text-slate-400">Click</b> a hero, then a violet hex to place them · <b className="text-slate-400">Tab</b> next hero ·{' '}
            <b className="text-slate-400">Enter</b> start battle
          </div>
        ) : (
          <>
            <div>
              Move (1 AP) on cyan hexes · <b className="text-slate-400">Z</b> undo move/miss · <b className="text-slate-400">1–5</b> abilities
            </div>
            <div>
              <b className="text-slate-400">Tab</b> switch hero (shared turn) · <b className="text-slate-400">Esc</b> cancel · <b className="text-slate-400">G</b> guard ·{' '}
              <b className="text-slate-400">X</b> meditate · <b className="text-slate-400">Enter</b> end turn
            </div>
          </>
        )}
      </div>
      </Zoom>
    </aside>
  );
}
