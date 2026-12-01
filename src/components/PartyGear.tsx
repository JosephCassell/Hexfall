/**
 * Party gear: every hero's eight equipment slots and ten-space backpack. Pick an item up (click or drag) and
 * drop it on any slot it fits or any backpack space, on any hero; a filled target swaps places.
 */

import { useEffect, useState } from 'react';
import { getItem } from '../engine/data/items';
import { getHeroClass } from '../engine/data/heroes';
import { backpackOf, EQUIP_SLOTS, itemAt, itemInSlot, moveIssue, SLOT_INFO, slotsFor, type ItemLoc } from '../engine/inventory';
import { itemName } from '../engine/encounters';
import { heroStats } from '../engine/stats';
import { emberSourceFor } from '../engine/run';
import { REVIVE_HP_PCT } from '../engine/data/constants';
import type { HeroRunState, ItemInstance } from '../engine/types';
import { useGame } from '../store/gameStore';
import { useTips } from '../store/tips';
import { AbilityIcon } from './art/AbilityIcon';
import { HpBar } from './ui/Bars';
import { ItemTooltipContent, SlotBadge, StatGrid } from './ui/ItemChip';
import { Portrait } from './ui/Portrait';
import { Tooltip } from './ui/Tooltip';

function sameLoc(a: ItemLoc | null, b: ItemLoc): boolean {
  if (!a || a.heroId !== b.heroId) return false;
  return 'slot' in a ? 'slot' in b && a.slot === b.slot : 'pack' in b && a.pack === b.pack;
}

function itemTone(item: ItemInstance): string {
  const def = getItem(item.defId);
  if (item.corrupted > 0) return 'border-fuchsia-400/50 bg-fuchsia-500/10 text-fuchsia-200';
  if (def.boss) return 'border-rose-400/50 bg-rose-500/10 text-rose-200';
  if (def.rare) return 'border-violet-400/50 bg-violet-500/10 text-violet-200';
  if (def.passives) return 'border-emerald-400/40 bg-emerald-500/5 text-amber-200';
  return 'border-white/15 bg-black/30 text-amber-200';
}

interface CellProps {
  loc: ItemLoc;
  item: ItemInstance | null;
  classId: HeroRunState['classId'];
  /** Empty equipment slots show what goes there. */
  slotLabel?: string;
  slotIcon?: Parameters<typeof AbilityIcon>[0]['icon'];
  held: ItemLoc | null;
  valid: boolean;
  onPick: (loc: ItemLoc) => void;
  onDrop: (loc: ItemLoc) => void;
}

function Cell({ loc, item, classId, slotLabel, slotIcon, held, valid, onPick, onDrop }: CellProps) {
  const isHeld = sameLoc(held, loc);
  const target = held && !isHeld && valid;
  const ring = isHeld
    ? 'ring-2 ring-amber-300'
    : target
      ? 'ring-1 ring-emerald-400/70 hover:ring-2'
      : held
        ? 'opacity-40'
        : '';
  const body = (
    <button
      type="button"
      draggable={!!item}
      onDragStart={(e) => {
        e.dataTransfer.effectAllowed = 'move';
        e.dataTransfer.setData('text/plain', 'item');
        onPick(loc);
      }}
      onDragOver={(e) => {
        if (target) e.preventDefault();
      }}
      onDrop={(e) => {
        e.preventDefault();
        onDrop(loc);
      }}
      onClick={() => (held ? onDrop(loc) : item && onPick(loc))}
      className={`relative flex h-12 w-12 flex-col items-center justify-center rounded-md border transition-all ${
        item ? itemTone(item) : 'border-dashed border-white/10 bg-black/20 text-slate-600'
      } ${ring}`}
    >
      {item ? (
        <>
          <AbilityIcon icon={getItem(item.defId).icon} size={22} />
          <SlotBadge defId={item.defId} />
        </>
      ) : (
        <>
          {slotIcon && <AbilityIcon icon={slotIcon} size={14} />}
          {slotLabel && <span className="mt-0.5 text-[7px] uppercase tracking-wider">{slotLabel}</span>}
        </>
      )}
    </button>
  );
  if (!item || held) return body;
  return (
    <Tooltip content={<ItemTooltipContent item={item} classId={classId} />} width="w-60">
      {body}
    </Tooltip>
  );
}

function HeroGear({
  hero,
  party,
  held,
  onPick,
  onDrop,
}: {
  hero: HeroRunState;
  party: HeroRunState[];
  held: ItemLoc | null;
  onPick: (loc: ItemLoc) => void;
  onDrop: (loc: ItemLoc) => void;
}) {
  const cls = getHeroClass(hero.classId);
  const revive = useGame((s) => s.reviveHero);
  const valid = (loc: ItemLoc) => !!held && moveIssue(party, held, loc) === null;
  const ember = hero.alive ? null : emberSourceFor(party, hero.id);
  const emberOwner = ember ? party.find((h) => h.id === ember.heroId) : undefined;
  const pack = backpackOf(hero);
  return (
    <div className="panel flex w-[300px] flex-col gap-2 p-3" style={{ boxShadow: `inset 3px 0 0 ${cls.color}` }}>
      <div className="flex items-center gap-2.5">
        <Portrait defId={hero.classId} size={40} dim={!hero.alive} />
        <div className="min-w-0 flex-1">
          <div className="truncate font-display text-sm text-slate-100">{hero.name}</div>
          <div className="text-[10px] uppercase tracking-wider" style={{ color: cls.color }}>
            {cls.name}
          </div>
          {hero.alive ? (
            <HpBar hp={hero.hp} maxHp={hero.maxHp} className="mt-1" />
          ) : (
            <div className="mt-1 font-display text-xs tracking-widest text-rose-400">FALLEN</div>
          )}
        </div>
      </div>
      {!hero.alive && (
        <div className="rounded-md border border-amber-300/30 bg-amber-400/5 p-2 text-[11px] text-slate-300">
          {ember ? (
            <button
              type="button"
              onClick={() => revive(hero.id)}
              className="w-full rounded border border-amber-300/60 bg-amber-400/15 px-2 py-1 font-semibold text-amber-100 transition-colors hover:bg-amber-400/30"
            >
              Revive with {emberOwner && emberOwner.id !== hero.id ? `${emberOwner.name}'s` : 'their'} Ember of Return ({Math.round(REVIVE_HP_PCT * 100)}% HP)
            </button>
          ) : (
            <span>No Ember of Return in the party. Rest at a campfire or visit the merchant's healer to revive {hero.name}.</span>
          )}
          {ember && <p className="mt-1 text-[10px] text-slate-500">Or drag an Ember of Return into {hero.name}'s backpack.</p>}
        </div>
      )}
      <StatGrid stats={heroStats(hero)} />
      <div>
        <div className="panel-title mb-1">Equipped</div>
        <div className="grid grid-cols-4 justify-items-center gap-1.5">
          {EQUIP_SLOTS.map((slot) => {
            const loc: ItemLoc = { heroId: hero.id, slot };
            return (
              <Cell
                key={slot}
                loc={loc}
                item={itemInSlot(hero, slot) ?? null}
                classId={hero.classId}
                slotLabel={SLOT_INFO[slot].name}
                slotIcon={SLOT_INFO[slot].icon}
                held={held}
                valid={valid(loc)}
                onPick={onPick}
                onDrop={onDrop}
              />
            );
          })}
        </div>
      </div>
      <div>
        <div className="panel-title mb-1">
          Backpack ({pack.filter(Boolean).length}/{pack.length})
        </div>
        <div className="grid grid-cols-5 justify-items-center gap-1.5">
          {pack.map((item, i) => {
            const loc: ItemLoc = { heroId: hero.id, pack: i };
            return <Cell key={i} loc={loc} item={item} classId={hero.classId} held={held} valid={valid(loc)} onPick={onPick} onDrop={onDrop} />;
          })}
        </div>
      </div>
    </div>
  );
}

/** Rearrange the whole party's gear. Only usable outside combat. */
export function PartyGear() {
  useTips(['gear']);
  const party = useGame((s) => s.party);
  const move = useGame((s) => s.moveItem);
  const discard = useGame((s) => s.discardItem);
  const [held, setHeld] = useState<ItemLoc | null>(null);
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const heldItem = held ? itemAt(party, held) : null;

  useEffect(() => {
    if (!held) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setHeld(null);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [held]);

  const pick = (loc: ItemLoc) => {
    setHeld(loc);
    setConfirmDiscard(false);
  };
  const drop = (loc: ItemLoc) => {
    if (!held) return;
    if (!sameLoc(held, loc) && moveIssue(party, held, loc) === null) move(held, loc);
    setHeld(null);
    setConfirmDiscard(false);
  };

  return (
    <div className="flex w-full flex-col items-center">
      <div className="flex min-h-[28px] flex-wrap items-center justify-center gap-2 text-[11px] text-slate-400">
        {heldItem ? (
          <>
            <span>
              Holding <b className="text-amber-200">{itemName(heldItem)}</b> — fits{' '}
              {slotsFor(heldItem.defId)
                .map((sl) => SLOT_INFO[sl].name.toLowerCase())
                .join(' or ')}
              , or any backpack space. Click a highlighted spot (Esc to cancel).
              {getItem(heldItem.defId).revive && party.some((h) => !h.alive) && (
                <b className="text-amber-200"> Drop it in a fallen hero's backpack to revive them now.</b>
              )}
            </span>
            <button
              type="button"
              onClick={() => {
                if (!confirmDiscard) return setConfirmDiscard(true);
                discard(held as ItemLoc);
                setHeld(null);
                setConfirmDiscard(false);
              }}
              className={`rounded px-2 py-0.5 font-semibold ${confirmDiscard ? 'bg-rose-500 text-white' : 'bg-rose-500/15 text-rose-300 hover:bg-rose-500/30'}`}
            >
              {confirmDiscard ? 'Click again to discard for good' : 'Discard'}
            </button>
          </>
        ) : (
          <span>Click or drag an item to move it between slots, backpacks and heroes. Only equipped items count.</span>
        )}
      </div>
      <div className="mt-2 flex flex-wrap items-start justify-center gap-3">
        {party.map((h) => (
          <HeroGear key={h.id} hero={h} party={party} held={held} onPick={pick} onDrop={drop} />
        ))}
      </div>
    </div>
  );
}
