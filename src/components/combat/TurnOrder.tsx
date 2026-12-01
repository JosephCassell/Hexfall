import { getEnemy } from '../../engine/data/enemies';
import { getHeroClass, isHeroClassId } from '../../engine/data/heroes';
import { activeUnit, getUnit } from '../../engine/state';
import type { Unit } from '../../engine/types';
import { useGame } from '../../store/gameStore';
import { Portrait } from '../ui/Portrait';

type SlotState = 'current' | 'ready' | 'done' | 'waiting';
type UnitSlotData = { kind: 'unit'; unit: Unit; state: SlotState; grouped: boolean };
type Slot = UnitSlotData | { kind: 'round'; round: number };

function UnitSlot({ unit, state }: { unit: Unit; state: SlotState }) {
  const hp = useGame((s) => s.view[unit.id]?.hp ?? unit.hp);
  const selectUnit = useGame((s) => s.selectUnit);
  const hero = isHeroClassId(unit.defId);
  const color = isHeroClassId(unit.defId) ? getHeroClass(unit.defId).color : getEnemy(unit.defId).color;
  const current = state === 'current';
  const size = current ? 50 : 38;
  const pct = Math.max(0, hp / unit.maxHp);
  const title =
    state === 'ready'
      ? `${unit.name} · Initiative ${unit.initiative} — click to switch to this hero`
      : `${unit.name} · Initiative ${unit.initiative}${state === 'done' ? ' (turn done)' : ''}`;

  return (
    <button
      type="button"
      onClick={() => selectUnit(unit.id)}
      title={title}
      className={`pointer-events-auto relative flex shrink-0 flex-col items-center rounded-lg px-0.5 pb-1 pt-0.5 transition-all ${
        current
          ? 'bg-white/10 shadow-[0_0_18px_-4px_rgba(251,146,60,0.9)] ring-2 ring-orange-400'
          : state === 'ready'
            ? 'ring-1 ring-cyan-300/70 hover:bg-cyan-400/10'
            : state === 'done'
              ? 'opacity-40 grayscale'
              : 'opacity-85 hover:opacity-100'
      }`}
    >
      <Portrait defId={unit.defId} size={size} animated={current} />
      <span
        className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full border px-0.5 text-[9px] font-bold"
        style={{ borderColor: color, background: '#0b0d18', color }}
      >
        {unit.initiative}
      </span>
      <span className="mt-0.5 h-1 w-full overflow-hidden rounded-full bg-black/60">
        <span className={`block h-full ${hero ? 'bg-emerald-400' : 'bg-rose-500'}`} style={{ width: `${pct * 100}%` }} />
      </span>
    </button>
  );
}

/**
 * Initiative tracker (hidden during deployment). Heroes adjacent in the order share a turn and are
 * drawn as one linked block; click any hero in it that hasn't finished to switch to them.
 */
export function TurnOrder() {
  const combat = useGame((s) => s.combat);
  const view = useGame((s) => s.view);
  const playbackActive = useGame((s) => s.activeUnitId);
  const isAnimating = useGame((s) => s.isAnimating);
  if (!combat || combat.phase !== 'COMBAT') return null;

  const order = combat.order;
  const enemyPlayback = isAnimating && !!playbackActive && !combat.group.includes(playbackActive);
  const start = Math.max(0, enemyPlayback && playbackActive ? order.indexOf(playbackActive) : combat.activeIndex);
  const currentId = enemyPlayback ? playbackActive : (activeUnit(combat)?.id ?? null);
  const groupSpan = combat.group.length > 0 && !enemyPlayback ? combat.groupEnd - combat.activeIndex : -1;

  const slots: Slot[] = [];
  for (let i = 0; i < order.length; i++) {
    const idx = (start + i) % order.length;
    if (idx === 0 && i > 0) slots.push({ kind: 'round', round: combat.turn + 1 });
    const unit = getUnit(combat, order[idx]);
    const v = view[order[idx]];
    if (!unit || !v || !v.alive) continue;
    const grouped = i <= groupSpan;
    const state: SlotState =
      unit.id === currentId ? 'current' : grouped ? (combat.group.includes(unit.id) ? 'ready' : 'done') : 'waiting';
    slots.push({ kind: 'unit', unit, state, grouped });
  }
  if (slots[slots.length - 1]?.kind === 'round') slots.pop();

  const groupSlots = slots.filter((s): s is UnitSlotData => s.kind === 'unit' && s.grouped);
  const rest = slots.filter((s) => !(s.kind === 'unit' && s.grouped));
  const linked = groupSlots.length > 1;

  return (
    <div className="pointer-events-none absolute inset-x-0 top-2 z-10 flex justify-center px-2">
      <div data-tutorial="turn-order" className="flex max-w-full items-center gap-1.5 overflow-hidden rounded-xl border border-white/10 bg-black/50 px-2 py-1.5 backdrop-blur-sm">
        <span className="panel-title mr-1 hidden rotate-180 text-[9px] [writing-mode:vertical-rl] md:block">Round {combat.turn}</span>
        {groupSlots.length > 0 && (
          <div
            className={`flex shrink-0 items-center gap-1 ${linked ? 'rounded-lg border border-cyan-400/40 bg-cyan-500/[0.07] px-1 py-0.5' : ''}`}
            title={linked ? 'These heroes share a turn — act with them in any order' : undefined}
          >
            {groupSlots.map((s) => (
              <UnitSlot key={s.unit.id} unit={s.unit} state={s.state} />
            ))}
          </div>
        )}
        {rest.map((slot, i) =>
          slot.kind === 'round' ? (
            <div key={`r${i}`} className="flex shrink-0 flex-col items-center px-1 text-[9px] uppercase tracking-wider text-slate-500">
              <span className="h-6 w-px bg-white/20" />
              R{slot.round}
            </div>
          ) : (
            <UnitSlot key={slot.unit.id} unit={slot.unit} state={slot.state} />
          ),
        )}
      </div>
    </div>
  );
}
