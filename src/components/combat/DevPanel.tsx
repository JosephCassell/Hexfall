/**
 * Dev room controls over the board: spawn enemies by clicking a hex, refill heroes, toggle or remove units, and
 * change a hero's abilities (any, at any level) and worn items mid-fight.
 */

import { useState } from 'react';
import { ABILITIES, getAbility } from '../../engine/data/abilities';
import { MAX_ABILITIES, MAX_ABILITY_LEVEL, MAX_PASSIVES } from '../../engine/data/constants';
import { hasRoomFor, kitCount } from '../../engine/kit';
import { ENEMIES, getEnemy } from '../../engine/data/enemies';
import { getItem, ITEMS } from '../../engine/data/items';
import { EQUIP_SLOTS, SLOT_INFO } from '../../engine/inventory';
import type { AbilityOwner } from '../../engine/types';
import { AbilityTooltipContent } from '../ui/AbilityTooltip';
import { ItemChip } from '../ui/ItemChip';
import { Tooltip } from '../ui/Tooltip';
import { getUnit } from '../../engine/state';
import { useGame } from '../../store/gameStore';

const selectCls = 'rounded border border-white/10 bg-slate-900 px-1.5 py-1 text-[11px] text-slate-200 focus:outline-none';
const btn = 'rounded border px-2 py-1 text-[11px] font-semibold disabled:opacity-30';

const OWNERS: AbilityOwner[] = ['guardian', 'archer', 'mage', 'rogue', 'cleric', 'universal', 'enemy'];
const ITEM_GROUPS: { label: string; ids: string[] }[] = [
  { label: 'Starter', ids: Object.values(ITEMS).filter((i) => i.starter).map((i) => i.id) },
  { label: 'Treasure', ids: Object.values(ITEMS).filter((i) => !i.starter && !i.rare && !i.boss).map((i) => i.id) },
  { label: 'Rare', ids: Object.values(ITEMS).filter((i) => i.rare).map((i) => i.id) },
  { label: 'Boss relic', ids: Object.values(ITEMS).filter((i) => i.boss).map((i) => i.id) },
];

/** Mid-fight loadout editor for one hero: ability levels, learn / forget, equip / unequip. */
function HeroLoadout({ heroId }: { heroId: string }) {
  const hero = useGame((s) => s.party.find((h) => h.id === heroId));
  const edit = useGame((s) => s.devEditHero);
  const isAnimating = useGame((s) => s.isAnimating);
  if (!hero) return null;
  const owned = new Set(hero.abilities.map((a) => a.id));
  return (
    <div className="space-y-1.5">
      <div className="panel-title">
        Abilities ({kitCount(hero.abilities, false)}/{MAX_ABILITIES} · {kitCount(hero.abilities, true)}/{MAX_PASSIVES} passive)
      </div>
      {hero.abilities.map((a, i) => (
        <div key={a.id} className="flex items-center gap-1">
          <Tooltip content={<AbilityTooltipContent abilityId={a.id} level={a.level} classId={hero.classId} />} className="min-w-0 flex-1">
            <span className="block truncate text-[11px] text-slate-200">{getAbility(a.id).name}</span>
          </Tooltip>
          <select
            className={selectCls}
            disabled={isAnimating}
            value={a.level}
            onChange={(e) => edit(heroId, { kind: 'level', index: i, level: Number(e.target.value) })}
            title="Level"
          >
            {Array.from({ length: MAX_ABILITY_LEVEL }, (_, n) => (
              <option key={n} value={n + 1}>
                L{n + 1}
              </option>
            ))}
          </select>
          <button
            type="button"
            disabled={isAnimating}
            onClick={() => edit(heroId, { kind: 'forget', index: i })}
            className="rounded px-1 text-[11px] text-rose-300 hover:bg-rose-500/20"
            title="Forget ability"
          >
            ✕
          </button>
        </div>
      ))}
      {(kitCount(hero.abilities, false) < MAX_ABILITIES || kitCount(hero.abilities, true) < MAX_PASSIVES) && (
        <select
          className={`${selectCls} w-full`}
          disabled={isAnimating}
          value=""
          onChange={(e) => e.target.value && edit(heroId, { kind: 'learn', abilityId: e.target.value })}
        >
          <option value="">+ Learn ability…</option>
          {[hero.classId as AbilityOwner, ...OWNERS.filter((o) => o !== hero.classId)].map((owner) => (
            <optgroup key={owner} label={owner}>
              {Object.values(ABILITIES)
                .filter((d) => d.owner === owner && !owned.has(d.id) && hasRoomFor(hero.abilities, d.id))
                .map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                    {d.rarity === 'legendary' ? ' ★★' : d.rarity === 'rare' ? ' ★' : ''}
                  </option>
                ))}
            </optgroup>
          ))}
        </select>
      )}

      <div className="panel-title pt-1">
        Worn items ({hero.items.length}/{EQUIP_SLOTS.length})
      </div>
      {EQUIP_SLOTS.map((slot) => {
        const it = hero.items.find((x) => x.slot === slot);
        if (!it) return null;
        return (
          <div key={slot} className="flex items-center gap-1">
            <span className="w-14 shrink-0 text-[9px] uppercase tracking-wider text-slate-500">{SLOT_INFO[slot].name}</span>
            <ItemChip item={it} classId={hero.classId} />
            <button
              type="button"
              disabled={isAnimating}
              onClick={() => edit(heroId, { kind: 'unequip', uid: it.uid })}
              className="ml-auto rounded px-1 text-[11px] text-rose-300 hover:bg-rose-500/20"
              title="Unequip"
            >
              ✕
            </button>
          </div>
        );
      })}
      <select
        className={`${selectCls} w-full`}
        disabled={isAnimating}
        value=""
        onChange={(e) => e.target.value && edit(heroId, { kind: 'equip', defId: e.target.value })}
        title="Goes in the first free slot it fits, else replaces what's there"
      >
        <option value="">+ Equip item…</option>
        {ITEM_GROUPS.map((g) => (
          <optgroup key={g.label} label={g.label}>
            {g.ids.map((id) => (
              <option key={id} value={id}>
                {getItem(id).name}
                {getItem(id).passives ? ' ✦' : ''}
              </option>
            ))}
          </optgroup>
        ))}
      </select>
    </div>
  );
}

export function DevPanel() {
  const combat = useGame((s) => s.combat);
  const arm = useGame((s) => s.devArm);
  const armSpawn = useGame((s) => s.armDevSpawn);
  const refill = useGame((s) => s.devRefill);
  const remove = useGame((s) => s.devRemove);
  const toggle = useGame((s) => s.devToggle);
  const openDev = useGame((s) => s.openDev);
  const leave = useGame((s) => s.backToMenu);
  const isAnimating = useGame((s) => s.isAnimating);
  const focusId = useGame((s) => s.inspectUnitId ?? s.selectedUnitId);
  const [enemyId, setEnemyId] = useState('ghoul');
  const [immortal, setImmortal] = useState(true);
  const [dormant, setDormant] = useState(false);
  const [open, setOpen] = useState(true);
  if (!combat) return null;
  const focus = focusId ? getUnit(combat, focusId) : undefined;

  return (
    <div className="scroll-thin pointer-events-auto absolute left-2 top-2 z-20 max-h-[calc(100%-1rem)] w-64 overflow-y-auto rounded-lg border border-emerald-400/30 bg-slate-950/90 p-2 text-slate-300 shadow-lg">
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
          <button type="button" onClick={leave} className={`${btn} w-full border-rose-400/40 text-rose-200 hover:bg-rose-500/15`} title="Leave the Dev Room (nothing here is saved)">
            Leave to main menu
          </button>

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
              {focus.team === 'hero' && <HeroLoadout heroId={focus.id} />}
              <p className="text-[10px] text-slate-500">Click a unit to pick it here.</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
