/** Dev room controls over the board: spawn enemies by clicking a hex, refill heroes, toggle or remove units. */

import { useState } from 'react';
import { ENEMIES, getEnemy } from '../../engine/data/enemies';
import { getUnit } from '../../engine/state';
import { useGame } from '../../store/gameStore';

const selectCls = 'rounded border border-white/10 bg-slate-900 px-1.5 py-1 text-[11px] text-slate-200 focus:outline-none';
const btn = 'rounded border px-2 py-1 text-[11px] font-semibold disabled:opacity-30';

export function DevPanel() {
  const combat = useGame((s) => s.combat);
  const arm = useGame((s) => s.devArm);
  const armSpawn = useGame((s) => s.armDevSpawn);
  const refill = useGame((s) => s.devRefill);
  const remove = useGame((s) => s.devRemove);
  const toggle = useGame((s) => s.devToggle);
  const openDev = useGame((s) => s.openDev);
  const isAnimating = useGame((s) => s.isAnimating);
  const focusId = useGame((s) => s.inspectUnitId ?? s.selectedUnitId);
  const [enemyId, setEnemyId] = useState('ghoul');
  const [immortal, setImmortal] = useState(true);
  const [dormant, setDormant] = useState(false);
  const [open, setOpen] = useState(true);
  if (!combat) return null;
  const focus = focusId ? getUnit(combat, focusId) : undefined;

  return (
    <div className="pointer-events-auto absolute left-2 top-2 z-20 w-60 rounded-lg border border-emerald-400/30 bg-slate-950/90 p-2 text-slate-300 shadow-lg">
      <button type="button" onClick={() => setOpen(!open)} className="flex w-full items-center justify-between">
        <span className="text-[10px] font-semibold uppercase tracking-widest text-emerald-300">Dev Room</span>
        <span className="text-[10px] text-slate-500">{open ? '▾' : '▸'}</span>
      </button>
      {open && (
        <div className="mt-2 space-y-2">
          <div className="space-y-1">
            <div className="panel-title">Spawn enemy</div>
            <select className={`${selectCls} w-full`} value={enemyId} onChange={(e) => setEnemyId(e.target.value)}>
              {Object.keys(ENEMIES).map((id) => (
                <option key={id} value={id}>
                  {getEnemy(id).name}
                </option>
              ))}
            </select>
            <div className="flex items-center gap-3 text-[10px]">
              <label className="flex items-center gap-1 text-amber-200">
                <input type="checkbox" checked={immortal} onChange={(e) => setImmortal(e.target.checked)} /> Immortal
              </label>
              <label className="flex items-center gap-1 text-sky-200">
                <input type="checkbox" checked={dormant} onChange={(e) => setDormant(e.target.checked)} /> Dormant
              </label>
            </div>
            {arm ? (
              <button type="button" onClick={() => armSpawn(null)} className={`${btn} w-full animate-pulse border-emerald-300 bg-emerald-500/20 text-emerald-100`}>
                Click hexes to drop {getEnemy(arm.enemyId).name} · Esc to stop
              </button>
            ) : (
              <button
                type="button"
                onClick={() => armSpawn({ enemyId, immortal, dormant })}
                className={`${btn} w-full border-emerald-400/40 text-emerald-200 hover:bg-emerald-500/15`}
              >
                Place on board…
              </button>
            )}
          </div>

          <div className="flex gap-1.5">
            <button type="button" disabled={isAnimating} onClick={refill} className={`${btn} flex-1 border-sky-400/40 text-sky-200 hover:bg-sky-500/15`} title="Full HP, AP, MP, mana; cooldowns reset; fallen heroes revived">
              Refill heroes
            </button>
            <button type="button" onClick={openDev} className={`${btn} flex-1 border-white/15 text-slate-300 hover:bg-white/5`}>
              Back to setup
            </button>
          </div>

          {focus && focus.alive && (
            <div className="space-y-1 border-t border-white/10 pt-2">
              <div className="panel-title truncate">Unit: {focus.name}</div>
              <div className="flex gap-1.5">
                <button
                  type="button"
                  disabled={isAnimating}
                  onClick={() => toggle(focus.id, 'immortal')}
                  className={`${btn} flex-1 ${focus.immortal ? 'border-amber-300 bg-amber-500/20 text-amber-100' : 'border-amber-400/30 text-amber-200/80'}`}
                >
                  Immortal {focus.immortal ? 'on' : 'off'}
                </button>
                {focus.team === 'enemy' && (
                  <button
                    type="button"
                    disabled={isAnimating}
                    onClick={() => toggle(focus.id, 'dormant')}
                    className={`${btn} flex-1 ${focus.dormant ? 'border-sky-300 bg-sky-500/20 text-sky-100' : 'border-sky-400/30 text-sky-200/80'}`}
                  >
                    Dormant {focus.dormant ? 'on' : 'off'}
                  </button>
                )}
              </div>
              <button type="button" disabled={isAnimating} onClick={() => remove(focus.id)} className={`${btn} w-full border-rose-400/40 text-rose-200 hover:bg-rose-500/15`}>
                Remove unit
              </button>
              <p className="text-[10px] text-slate-500">Click an enemy to pick it here.</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
