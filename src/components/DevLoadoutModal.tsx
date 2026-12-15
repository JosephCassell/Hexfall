/**
 * Shared Dev Room loadout editor modal for both pre-combat setup (DevRoom) and mid-fight (DevPanel).
 * Displays abilities as full post-battle OfferCard-style cards with filters (subclass, replaces main attack,
 * active/passive, rarity, owner/source, text search), and items alongside the hero's 8 equipment slots + backpack.
 */

import { useEffect, useMemo, useState } from 'react';
import { ABILITIES, getAbility } from '../engine/data/abilities';
import { MAX_ABILITIES, MAX_ABILITY_LEVEL, MAX_PASSIVES } from '../engine/data/constants';
import { HERO_CLASSES } from '../engine/data/heroes';
import { getItem, ITEMS } from '../engine/data/items';
import { describeAbility } from '../engine/describe';
import type { DevHeroEdit } from '../engine/dev';
import { backpackOf, EQUIP_SLOTS, fitsSlot, itemInSlot, SLOT_INFO, slotsFor } from '../engine/inventory';
import { hasRoomFor, isPassiveAbility, kitCount } from '../engine/kit';
import { heroStats, passiveLabel } from '../engine/stats';
import type { AbilityDef, AbilityOwner, EquipSlot, HeroClassId, HeroRunState, ItemDef, SubclassId } from '../engine/types';
import { AbilityIcon } from './art/AbilityIcon';
import { AbilityTooltipContent, ApPips } from './ui/AbilityTooltip';
import { blockLabel, ItemTooltipContent, ModList, PassiveList, RarityTag, SlotBadge, SlotTag, StatGrid } from './ui/ItemChip';
import { Portrait } from './ui/Portrait';
import { Tooltip } from './ui/Tooltip';

const OWNER_LABEL: Record<AbilityOwner, string> = {
  guardian: 'Guardian',
  archer: 'Archer',
  mage: 'Mage',
  rogue: 'Rogue',
  cleric: 'Cleric',
  universal: 'Universal',
  blood: 'Blood',
  consumable: 'Consumable',
  enemy: 'Enemy',
};

const BROWSE_OWNERS: AbilityOwner[] = ['guardian', 'archer', 'mage', 'rogue', 'cleric', 'universal', 'blood', 'enemy'];

const CLASS_SUBCLASSES: Record<HeroClassId, { id: SubclassId; label: string }[]> = {
  guardian: [
    { id: 'juggernaut', label: 'Juggernaut' },
    { id: 'warden', label: 'Warden' },
  ],
  archer: [
    { id: 'marksman', label: 'Marksman' },
    { id: 'bombardier', label: 'Bombardier' },
  ],
  mage: [
    { id: 'evoker', label: 'Evoker' },
    { id: 'hexbinder', label: 'Hexbinder' },
  ],
  rogue: [
    { id: 'assassin', label: 'Assassin' },
    { id: 'umbral', label: 'Umbral' },
  ],
  cleric: [
    { id: 'luminary', label: 'Luminary' },
    { id: 'templar', label: 'Templar' },
  ],
};

const SUBCLASS_LABEL: Record<SubclassId, string> = {
  juggernaut: 'Juggernaut',
  warden: 'Warden',
  marksman: 'Marksman',
  bombardier: 'Bombardier',
  evoker: 'Evoker',
  hexbinder: 'Hexbinder',
  assassin: 'Assassin',
  umbral: 'Umbral',
  luminary: 'Luminary',
  templar: 'Templar',
};

const RARITY_ORDER: Record<AbilityDef['rarity'], number> = {
  starter: 0,
  common: 1,
  rare: 2,
  legendary: 3,
};

type OwnerFilter = AbilityOwner | 'all';
type SubclassFilter = SubclassId | 'all' | 'core';
type KindFilter = 'all' | 'active' | 'passive' | 'replaces';
type RarityFilter = 'all' | AbilityDef['rarity'];

type ItemSlotFilter = 'all' | EquipSlot | 'consumable';
type ItemTierFilter = 'all' | 'starter' | 'treasure' | 'rare' | 'boss' | 'consumable';

const ALL_ABILITIES = Object.values(ABILITIES).filter((d) => d.owner !== 'consumable');
const ALL_ITEMS = Object.values(ITEMS);

function itemTier(def: ItemDef): Exclude<ItemTierFilter, 'all'> {
  if (def.consumableAbility || def.kind === 'consumable') return 'consumable';
  if (def.boss) return 'boss';
  if (def.rare) return 'rare';
  if (def.starter) return 'starter';
  return 'treasure';
}

function itemCardBorder(def: ItemDef, equipped: boolean): string {
  if (equipped) return 'border-amber-300/80 bg-amber-400/[0.08] shadow-[0_0_18px_-8px_rgba(251,191,36,0.75)]';
  if (def.boss) return 'border-rose-400/50 bg-rose-500/[0.06] hover:border-rose-300';
  if (def.rare) return 'border-fuchsia-400/45 bg-fuchsia-500/[0.06] hover:border-fuchsia-300';
  if (def.passives?.length) return 'border-emerald-400/35 bg-emerald-500/[0.04] hover:border-emerald-300';
  return 'border-white/10 bg-white/[0.03] hover:border-violet-400/60 hover:bg-white/[0.05]';
}

function Pill({
  active,
  onClick,
  children,
  accentColor,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
  accentColor?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`rounded-md border px-2 py-0.5 text-[11px] font-medium transition-colors ${
        active
          ? 'border-violet-400/80 bg-violet-500/30 text-white'
          : 'border-white/10 bg-black/30 text-slate-400 hover:border-white/25 hover:text-slate-200'
      }`}
      style={active && accentColor ? { borderColor: `${accentColor}aa`, backgroundColor: `${accentColor}26`, color: '#fff' } : undefined}
    >
      {children}
    </button>
  );
}

export interface DevLoadoutModalProps {
  hero: HeroRunState;
  initialTab?: 'abilities' | 'items';
  disabled?: boolean;
  onClose: () => void;
  onEdit: (edit: DevHeroEdit) => void;
}

export function DevLoadoutModal({ hero, initialTab = 'abilities', disabled = false, onClose, onEdit }: DevLoadoutModalProps) {
  const cls = HERO_CLASSES[hero.classId];
  const [tab, setTab] = useState<'abilities' | 'items'>(initialTab);

  // Ability filters
  const [abilitySearch, setAbilitySearch] = useState('');
  const [ownerFilter, setOwnerFilter] = useState<OwnerFilter>(hero.classId);
  const [subclassFilter, setSubclassFilter] = useState<SubclassFilter>('all');
  const [kindFilter, setKindFilter] = useState<KindFilter>('all');
  const [rarityFilter, setRarityFilter] = useState<RarityFilter>('all');
  const [addLevel, setAddLevel] = useState<number>(1);

  // Item filters
  const [itemSearch, setItemSearch] = useState('');
  const [slotFilter, setSlotFilter] = useState<ItemSlotFilter>('all');
  const [tierFilter, setTierFilter] = useState<ItemTierFilter>('all');
  const [onlyPassives, setOnlyPassives] = useState(false);

  // Reset class-scoped filters if user opens modal for a different hero
  useEffect(() => {
    setOwnerFilter(hero.classId);
    setSubclassFilter('all');
  }, [hero.id, hero.classId]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  // Available subclasses for the current owner filter
  const subclassOptions = useMemo(() => {
    if (ownerFilter === 'all') {
      return Object.values(CLASS_SUBCLASSES).flat();
    }
    if (ownerFilter in CLASS_SUBCLASSES) {
      return CLASS_SUBCLASSES[ownerFilter as HeroClassId];
    }
    return [];
  }, [ownerFilter]);

  const handleOwnerChange = (next: OwnerFilter) => {
    setOwnerFilter(next);
    setSubclassFilter('all');
  };

  const ownedIndexById = useMemo(() => {
    const map = new Map<string, number>();
    hero.abilities.forEach((a, i) => map.set(a.id, i));
    return map;
  }, [hero.abilities]);

  const filteredAbilities = useMemo(() => {
    const q = abilitySearch.trim().toLowerCase();
    return ALL_ABILITIES.filter((def) => {
      if (ownerFilter !== 'all' && def.owner !== ownerFilter) return false;
      if (subclassFilter === 'core') {
        if (def.subclass) return false;
      } else if (subclassFilter !== 'all') {
        if (def.subclass !== subclassFilter) return false;
      }
      if (kindFilter === 'active' && def.passive) return false;
      if (kindFilter === 'passive' && !def.passive) return false;
      if (kindFilter === 'replaces' && !def.replaces?.length) return false;
      if (rarityFilter !== 'all' && def.rarity !== rarityFilter) return false;
      if (q) {
        const desc = describeAbility(def.id, addLevel);
        const haystack = [
          def.name,
          def.flavor,
          def.subclass ? SUBCLASS_LABEL[def.subclass] : '',
          OWNER_LABEL[def.owner],
          ...desc.effects,
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    }).sort((a, b) => {
      // Hero's own class first when viewing 'all', then rarity, then name
      const aOwn = a.owner === hero.classId ? 0 : 1;
      const bOwn = b.owner === hero.classId ? 0 : 1;
      if (aOwn !== bOwn) return aOwn - bOwn;
      const rDiff = RARITY_ORDER[a.rarity] - RARITY_ORDER[b.rarity];
      if (rDiff !== 0) return rDiff;
      return a.name.localeCompare(b.name);
    });
  }, [abilitySearch, ownerFilter, subclassFilter, kindFilter, rarityFilter, addLevel, hero.classId]);

  const filteredItems = useMemo(() => {
    const q = itemSearch.trim().toLowerCase();
    return ALL_ITEMS.filter((def) => {
      const tier = itemTier(def);
      if (tierFilter !== 'all' && tier !== tierFilter) return false;
      if (slotFilter === 'consumable') {
        if (tier !== 'consumable') return false;
      } else if (slotFilter !== 'all') {
        if (!fitsSlot(def.id, slotFilter)) return false;
      }
      if (onlyPassives && (!def.passives || def.passives.length === 0)) return false;
      if (q) {
        const passiveText = (def.passives ?? []).map((p) => passiveLabel(p, hero.classId)).join(' ');
        const statText = Object.keys(def.stats).join(' ');
        const haystack = `${def.name} ${def.flavor} ${def.kind} ${passiveText} ${statText}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    }).sort((a, b) => {
      const order: Record<Exclude<ItemTierFilter, 'all'>, number> = {
        starter: 0,
        treasure: 1,
        rare: 2,
        boss: 3,
        consumable: 4,
      };
      const tDiff = order[itemTier(a)] - order[itemTier(b)];
      if (tDiff !== 0) return tDiff;
      return a.name.localeCompare(b.name);
    });
  }, [itemSearch, slotFilter, tierFilter, onlyPassives, hero.classId]);

  const stats = useMemo(() => heroStats(hero), [hero]);
  const pack = useMemo(() => backpackOf(hero), [hero]);
  const packItems = useMemo(() => pack.filter((it): it is NonNullable<typeof it> => !!it), [pack]);
  const activeCount = kitCount(hero.abilities, false);
  const passiveCount = kitCount(hero.abilities, true);
  const primaryAbility = hero.abilities[0];
  const primaryDef = primaryAbility ? getAbility(primaryAbility.id) : null;

  const hasActiveAbilityFilters =
    abilitySearch.trim() !== '' ||
    ownerFilter !== hero.classId ||
    subclassFilter !== 'all' ||
    kindFilter !== 'all' ||
    rarityFilter !== 'all';

  const hasActiveItemFilters = itemSearch.trim() !== '' || slotFilter !== 'all' || tierFilter !== 'all' || onlyPassives;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex h-[90vh] w-full max-w-[1320px] flex-col overflow-hidden rounded-xl border border-white/15 bg-slate-950/95 shadow-2xl">
        {/* Header */}
        <div
          className="flex flex-wrap items-center gap-4 border-b border-white/10 bg-slate-900/60 px-5 py-3"
          style={{ boxShadow: `inset 4px 0 0 ${cls.color}` }}
        >
          <Portrait defId={hero.classId} size={46} />
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h3 className="font-display text-lg tracking-wide text-slate-100">{hero.name}</h3>
              <span className="text-[11px] font-semibold uppercase tracking-widest" style={{ color: cls.color }}>
                {cls.name}
              </span>
            </div>
            <div className="text-[11px] text-slate-400">
              {hero.maxHp} HP · {stats.mobility} MP · {cls.ap} AP
            </div>
          </div>

          <div className="hidden w-[290px] xl:block">
            <StatGrid stats={stats} />
          </div>

          {/* Primary Tabs */}
          <div className="ml-auto flex items-center gap-3">
            <div className="flex overflow-hidden rounded-lg border border-white/15 bg-black/40">
              <button
                type="button"
                onClick={() => setTab('abilities')}
                className={`px-4 py-1.5 text-xs font-semibold tracking-wider transition-colors ${
                  tab === 'abilities' ? 'bg-violet-500/80 text-white' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Abilities ({activeCount}/{MAX_ABILITIES} · {passiveCount}/{MAX_PASSIVES}P)
              </button>
              <button
                type="button"
                onClick={() => setTab('items')}
                className={`px-4 py-1.5 text-xs font-semibold tracking-wider transition-colors ${
                  tab === 'items' ? 'bg-violet-500/80 text-white' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Items ({hero.items.length}/{EQUIP_SLOTS.length}
                {packItems.length > 0 ? ` · +${packItems.length}` : ''})
              </button>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="rounded-md border border-white/10 px-2.5 py-1.5 text-xs text-slate-300 hover:border-white/25 hover:bg-white/5 hover:text-white"
              title="Close (Esc)"
            >
              Done ✕
            </button>
          </div>
        </div>

        {/* Main 2-column body */}
        <div className="flex min-h-0 flex-1">
          {/* Left Sidebar: Hero's Current Kit OR 8 Equipment Slots + Backpack */}
          <aside className="scroll-thin flex w-[300px] shrink-0 flex-col gap-3 overflow-y-auto border-r border-white/10 bg-slate-900/30 p-3.5">
            {tab === 'abilities' ? (
              <>
                <div className="flex items-center justify-between">
                  <span className="panel-title">Current Kit</span>
                  <span className="text-[10px] text-slate-400">
                    {activeCount}/{MAX_ABILITIES} active · {passiveCount}/{MAX_PASSIVES} passive
                  </span>
                </div>
                <div className="space-y-1.5">
                  {hero.abilities.map((a, i) => {
                    const def = getAbility(a.id);
                    const isMain = i === 0 && !def.passive;
                    return (
                      <div
                        key={`${a.id}-${i}`}
                        className={`rounded-md border p-2 ${
                          isMain ? 'border-amber-400/40 bg-amber-500/[0.06]' : 'border-white/10 bg-black/25'
                        }`}
                      >
                        <div className="flex items-center gap-1.5">
                          <Tooltip
                            content={<AbilityTooltipContent abilityId={a.id} level={a.level} classId={hero.classId} />}
                            width="w-72"
                            className="flex min-w-0 flex-1 items-center gap-1.5"
                          >
                            <span className="text-violet-200">
                              <AbilityIcon icon={def.icon} size={16} />
                            </span>
                            <span className="truncate text-xs font-medium text-slate-100">{def.name}</span>
                            {!def.passive && <ApPips cost={def.apCost} />}
                          </Tooltip>
                          <button
                            type="button"
                            disabled={disabled}
                            onClick={() => onEdit({ kind: 'forget', index: i })}
                            className="rounded px-1 text-xs text-rose-300 hover:bg-rose-500/20 disabled:opacity-30"
                            title="Remove ability"
                          >
                            ✕
                          </button>
                        </div>
                        <div className="mt-1.5 flex items-center justify-between gap-1">
                          <div className="flex flex-wrap items-center gap-1">
                            {isMain && (
                              <span
                                className="rounded border border-amber-300/40 bg-amber-400/15 px-1 py-px text-[9px] font-semibold uppercase tracking-wider text-amber-200"
                                title="Slot 1: Basic & Guard reaction attack"
                              >
                                Main
                              </span>
                            )}
                            {def.passive && (
                              <span className="rounded border border-emerald-400/30 bg-emerald-500/10 px-1 py-px text-[9px] uppercase tracking-wider text-emerald-300">
                                Passive
                              </span>
                            )}
                            {def.subclass && (
                              <span className="rounded border border-white/10 bg-white/5 px-1 py-px text-[9px] text-slate-300">
                                {SUBCLASS_LABEL[def.subclass]}
                              </span>
                            )}
                            {def.owner !== hero.classId && (
                              <span className="text-[9px] uppercase text-slate-500">{OWNER_LABEL[def.owner]}</span>
                            )}
                          </div>
                          <div className="flex items-center gap-0.5">
                            {Array.from({ length: def.maxLevel ?? MAX_ABILITY_LEVEL }, (_, n) => {
                              const lv = n + 1;
                              return (
                                <button
                                  key={lv}
                                  type="button"
                                  disabled={disabled}
                                  onClick={() => onEdit({ kind: 'level', index: i, level: lv })}
                                  className={`rounded px-1.5 py-0.5 text-[10px] font-semibold transition-colors disabled:opacity-30 ${
                                    a.level === lv
                                      ? 'bg-amber-400 text-slate-950'
                                      : 'bg-white/5 text-slate-400 hover:bg-white/15 hover:text-slate-200'
                                  }`}
                                >
                                  L{lv}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                  {hero.abilities.length === 0 && <p className="text-xs text-slate-500">No abilities equipped.</p>}
                </div>
                <p className="mt-auto text-[10px] leading-snug text-slate-500">
                  Slot 1 is the hero&apos;s basic &amp; Guard reaction attack. Abilities tagged <b className="text-amber-200">Replaces Main</b> can swap straight into slot 1.
                </p>
              </>
            ) : (
              <>
                <div className="xl:hidden">
                  <StatGrid stats={stats} />
                </div>
                <div className="flex items-center justify-between">
                  <span className="panel-title">Equipment Slots ({hero.items.length}/{EQUIP_SLOTS.length})</span>
                  {slotFilter !== 'all' && (
                    <button
                      type="button"
                      onClick={() => setSlotFilter('all')}
                      className="text-[10px] text-sky-300 hover:underline"
                    >
                      Show all
                    </button>
                  )}
                </div>
                <p className="text-[10px] leading-snug text-slate-500">
                  Click any slot to filter items that fit it and equip directly into that slot.
                </p>
                <div className="grid grid-cols-2 gap-2">
                  {EQUIP_SLOTS.map((slot) => {
                    const equipped = itemInSlot(hero, slot);
                    const def = equipped ? getItem(equipped.defId) : null;
                    const selected = slotFilter === slot;
                    const card = (
                      <div
                        role="button"
                        tabIndex={0}
                        onClick={() => setSlotFilter(selected ? 'all' : slot)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            setSlotFilter(selected ? 'all' : slot);
                          }
                        }}
                        className={`relative flex cursor-pointer items-center gap-2 rounded-lg border p-2 text-left transition-all ${
                          selected
                            ? 'border-sky-300 bg-sky-400/15 ring-1 ring-sky-300/60'
                            : equipped
                              ? 'border-white/15 bg-black/35 hover:border-white/30'
                              : 'border-dashed border-white/10 bg-black/20 text-slate-500 hover:border-white/25'
                        }`}
                      >
                        <div
                          className={`relative flex h-9 w-9 shrink-0 items-center justify-center rounded-md border ${
                            def
                              ? def.boss
                                ? 'border-rose-400/50 bg-rose-500/10 text-rose-200'
                                : def.rare
                                  ? 'border-fuchsia-400/50 bg-fuchsia-500/10 text-fuchsia-200'
                                  : def.passives
                                    ? 'border-emerald-400/40 bg-emerald-500/10 text-amber-200'
                                    : 'border-white/15 bg-black/40 text-amber-200'
                              : 'border-white/10 bg-black/20 text-slate-600'
                          }`}
                        >
                          <AbilityIcon icon={def ? def.icon : SLOT_INFO[slot].icon} size={18} />
                          {def && <SlotBadge defId={def.id} size={8} />}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="text-[9px] font-semibold uppercase tracking-wider text-slate-500">{SLOT_INFO[slot].name}</div>
                          <div className={`truncate text-[11px] font-medium ${def ? 'text-slate-100' : 'text-slate-600'}`}>
                            {def ? def.name : 'Empty'}
                          </div>
                        </div>
                        {equipped && (
                          <button
                            type="button"
                            disabled={disabled}
                            onClick={(e) => {
                              e.stopPropagation();
                              onEdit({ kind: 'unequip', uid: equipped.uid });
                            }}
                            className="rounded px-1 text-[11px] text-rose-300 hover:bg-rose-500/20 disabled:opacity-30"
                            title={`Unequip ${def?.name ?? ''}`}
                          >
                            ✕
                          </button>
                        )}
                      </div>
                    );
                    if (!equipped) return <div key={slot}>{card}</div>;
                    return (
                      <Tooltip key={slot} content={<ItemTooltipContent item={equipped} classId={hero.classId} />} width="w-64">
                        {card}
                      </Tooltip>
                    );
                  })}
                </div>

                {/* Backpack / Consumables */}
                <div className="mt-1 border-t border-white/10 pt-2.5">
                  <div className="mb-1.5 flex items-center justify-between">
                    <span className="panel-title">Backpack ({packItems.length}/{pack.length})</span>
                    <button
                      type="button"
                      onClick={() => setSlotFilter(slotFilter === 'consumable' ? 'all' : 'consumable')}
                      className={`text-[10px] ${slotFilter === 'consumable' ? 'font-semibold text-amber-300' : 'text-slate-400 hover:text-slate-200'}`}
                    >
                      {slotFilter === 'consumable' ? 'Showing consumables' : 'Filter consumables'}
                    </button>
                  </div>
                  {packItems.length === 0 ? (
                    <p className="text-[11px] text-slate-500">No consumables in backpack.</p>
                  ) : (
                    <div className="space-y-1">
                      {packItems.map((it) => {
                        const def = getItem(it.defId);
                        return (
                          <div key={it.uid} className="flex items-center gap-1.5 rounded-md border border-white/10 bg-black/25 px-2 py-1">
                            <Tooltip content={<ItemTooltipContent item={it} classId={hero.classId} />} width="w-64" className="flex min-w-0 flex-1 items-center gap-1.5">
                              <span className="text-amber-200">
                                <AbilityIcon icon={def.icon} size={14} />
                              </span>
                              <span className="truncate text-[11px] text-slate-200">{def.name}</span>
                            </Tooltip>
                            <button
                              type="button"
                              disabled={disabled}
                              onClick={() => onEdit({ kind: 'unequip', uid: it.uid })}
                              className="rounded px-1 text-[11px] text-rose-300 hover:bg-rose-500/20 disabled:opacity-30"
                              title="Remove from backpack"
                            >
                              ✕
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </>
            )}
          </aside>

          {/* Right Pane: Filters + Card Grid */}
          <div className="flex min-w-0 flex-1 flex-col">
            {tab === 'abilities' ? (
              <>
                {/* Ability Filter Bar */}
                <div className="space-y-2 border-b border-white/10 bg-slate-900/40 px-4 py-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <div className="relative min-w-[200px] flex-1">
                      <input
                        type="text"
                        value={abilitySearch}
                        onChange={(e) => setAbilitySearch(e.target.value)}
                        placeholder="Search abilities by name, effect, status, or subclass…"
                        className="w-full rounded-md border border-white/15 bg-black/40 px-2.5 py-1.5 text-xs text-slate-100 placeholder:text-slate-500 focus:border-violet-400 focus:outline-none"
                      />
                      {abilitySearch && (
                        <button
                          type="button"
                          onClick={() => setAbilitySearch('')}
                          className="absolute right-2 top-1/2 -translate-y-1/2 text-xs text-slate-400 hover:text-slate-200"
                        >
                          ✕
                        </button>
                      )}
                    </div>

                    <div className="flex items-center gap-1 rounded-md border border-white/10 bg-black/30 px-2 py-1 text-[11px]">
                      <span className="text-slate-500">Add as:</span>
                      {Array.from({ length: MAX_ABILITY_LEVEL }, (_, n) => {
                        const lv = n + 1;
                        return (
                          <button
                            key={lv}
                            type="button"
                            onClick={() => setAddLevel(lv)}
                            className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                              addLevel === lv ? 'bg-amber-400 text-slate-950' : 'text-slate-400 hover:text-slate-200'
                            }`}
                          >
                            L{lv}
                          </button>
                        );
                      })}
                    </div>

                    <span className="text-[11px] text-slate-400">{filteredAbilities.length} shown</span>
                    {hasActiveAbilityFilters && (
                      <button
                        type="button"
                        onClick={() => {
                          setAbilitySearch('');
                          setOwnerFilter(hero.classId);
                          setSubclassFilter('all');
                          setKindFilter('all');
                          setRarityFilter('all');
                        }}
                        className="text-[11px] text-sky-300 hover:underline"
                      >
                        Reset
                      </button>
                    )}
                  </div>

                  {/* Source / Owner */}
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="w-16 shrink-0 text-[10px] font-semibold uppercase tracking-wider text-slate-500">Source</span>
                    <Pill active={ownerFilter === hero.classId} onClick={() => handleOwnerChange(hero.classId)} accentColor={cls.color}>
                      {OWNER_LABEL[hero.classId]}
                    </Pill>
                    <Pill active={ownerFilter === 'universal'} onClick={() => handleOwnerChange('universal')}>
                      Universal
                    </Pill>
                    {BROWSE_OWNERS.filter((o) => o !== hero.classId && o !== 'universal').map((o) => (
                      <Pill
                        key={o}
                        active={ownerFilter === o}
                        onClick={() => handleOwnerChange(o)}
                        accentColor={o in HERO_CLASSES ? HERO_CLASSES[o as HeroClassId].color : undefined}
                      >
                        {OWNER_LABEL[o]}
                      </Pill>
                    ))}
                    <Pill active={ownerFilter === 'all'} onClick={() => handleOwnerChange('all')}>
                      All
                    </Pill>
                  </div>

                  {/* Subclass (shown when a hero class or 'all' is selected) */}
                  {subclassOptions.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="w-16 shrink-0 text-[10px] font-semibold uppercase tracking-wider text-slate-500">Subclass</span>
                      <Pill active={subclassFilter === 'all'} onClick={() => setSubclassFilter('all')}>
                        All
                      </Pill>
                      {subclassOptions.map((sc) => (
                        <Pill key={sc.id} active={subclassFilter === sc.id} onClick={() => setSubclassFilter(sc.id)}>
                          {sc.label}
                        </Pill>
                      ))}
                      <Pill active={subclassFilter === 'core'} onClick={() => setSubclassFilter('core')}>
                        Core / Untagged
                      </Pill>
                    </div>
                  )}

                  {/* Type & Rarity */}
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="w-16 shrink-0 text-[10px] font-semibold uppercase tracking-wider text-slate-500">Type</span>
                      {(
                        [
                          { id: 'all', label: 'All' },
                          { id: 'active', label: 'Active' },
                          { id: 'passive', label: 'Passive' },
                          { id: 'replaces', label: 'Replaces Main Attack' },
                        ] as const
                      ).map((k) => (
                        <Pill key={k.id} active={kindFilter === k.id} onClick={() => setKindFilter(k.id)}>
                          {k.label}
                        </Pill>
                      ))}
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">Rarity</span>
                      {(
                        [
                          { id: 'all', label: 'All' },
                          { id: 'starter', label: 'Starter' },
                          { id: 'common', label: 'Common' },
                          { id: 'rare', label: 'Rare' },
                          { id: 'legendary', label: 'Legendary' },
                        ] as const
                      ).map((r) => (
                        <Pill key={r.id} active={rarityFilter === r.id} onClick={() => setRarityFilter(r.id)}>
                          {r.label}
                        </Pill>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Ability Cards Grid (Post-Battle OfferCard Style) */}
                <div className="scroll-thin flex-1 overflow-y-auto p-4">
                  {filteredAbilities.length === 0 ? (
                    <div className="flex h-40 items-center justify-center text-sm text-slate-500">No abilities match these filters.</div>
                  ) : (
                    <div className="grid grid-cols-1 gap-3.5 lg:grid-cols-2 2xl:grid-cols-3">
                      {filteredAbilities.map((def) => {
                        const ownedIdx = ownedIndexById.get(def.id);
                        const ownedAbility = ownedIdx !== undefined ? hero.abilities[ownedIdx] : undefined;
                        const isOwned = ownedIdx !== undefined;
                        const isMainSlot = ownedIdx === 0 && !def.passive;
                        const legendary = def.rarity === 'legendary';
                        const rare = def.rarity === 'rare' || legendary;
                        const replacesNames = def.replaces?.map((id) => getAbility(id).name) ?? [];
                        const canAdd = !isOwned && hasRoomFor(hero.abilities, def.id);
                        const canReplaceMain = !def.passive && !!def.replaces?.length && !isMainSlot && hero.abilities.length > 0;
                        const displayLevel = ownedAbility ? ownedAbility.level : Math.min(addLevel, def.maxLevel ?? MAX_ABILITY_LEVEL);

                        return (
                          <div
                            key={def.id}
                            className={`relative flex flex-col justify-between rounded-lg border p-3 text-left transition-all ${
                              isOwned
                                ? 'border-amber-300 bg-amber-400/10 shadow-[0_0_24px_-6px_rgba(251,191,36,0.65)]'
                                : legendary
                                  ? 'border-amber-300/60 bg-amber-400/[0.07] shadow-[0_0_18px_-8px_rgba(251,191,36,0.9)] hover:border-amber-200'
                                  : rare
                                    ? 'border-fuchsia-400/40 bg-fuchsia-500/[0.05] hover:border-fuchsia-300'
                                    : 'border-white/10 bg-white/[0.03] hover:border-violet-400/60 hover:bg-white/[0.06]'
                            }`}
                          >
                            {rare && <div className="anim-shimmer pointer-events-none absolute inset-0 rounded-lg" />}
                            {isOwned && (
                              <div className="pointer-events-none absolute -top-2.5 right-3 rounded-full border border-amber-300 bg-slate-950 px-2 py-px font-display text-[9px] leading-tight tracking-widest text-amber-300 shadow-[0_0_10px_-2px_rgba(251,191,36,0.7)]">
                                {isMainSlot ? 'MAIN ATTACK' : 'EQUIPPED'}
                              </div>
                            )}

                            <div className="space-y-2">
                              {/* Metadata tag row: Subclass, Replaces Main, Cross-class owner */}
                              {(def.subclass || replacesNames.length > 0 || def.owner !== hero.classId) && (
                                <div className="flex flex-wrap items-center gap-1.5">
                                  {def.subclass && (
                                    <span className="rounded border border-violet-300/35 bg-violet-500/15 px-1.5 py-px text-[9px] font-semibold uppercase tracking-wider text-violet-200">
                                      {SUBCLASS_LABEL[def.subclass]}
                                    </span>
                                  )}
                                  {replacesNames.length > 0 && (
                                    <span
                                      className="rounded border border-amber-300/45 bg-amber-400/15 px-1.5 py-px text-[9px] font-semibold uppercase tracking-wider text-amber-200"
                                      title={`Can replace ${replacesNames.join(' / ')} as your basic & Guard reaction attack`}
                                    >
                                      Replaces {replacesNames.join(' / ')}
                                    </span>
                                  )}
                                  {def.owner !== hero.classId && (
                                    <span className="rounded border border-white/15 bg-black/40 px-1.5 py-px text-[9px] uppercase tracking-wider text-slate-400">
                                      {OWNER_LABEL[def.owner]}
                                    </span>
                                  )}
                                </div>
                              )}

                              {/* Exact post-battle ability card body */}
                              <AbilityTooltipContent abilityId={def.id} level={displayLevel} classId={hero.classId} />
                            </div>

                            {/* Action Bar */}
                            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-2.5">
                              {isOwned && ownedAbility ? (
                                <>
                                  <div className="flex items-center gap-1">
                                    <span className="mr-0.5 text-[10px] text-slate-400">Level:</span>
                                    {Array.from({ length: def.maxLevel ?? MAX_ABILITY_LEVEL }, (_, n) => {
                                      const lv = n + 1;
                                      return (
                                        <button
                                          key={lv}
                                          type="button"
                                          disabled={disabled}
                                          onClick={() => onEdit({ kind: 'level', index: ownedIdx, level: lv })}
                                          className={`rounded px-2 py-0.5 text-[10px] font-semibold transition-colors disabled:opacity-30 ${
                                            ownedAbility.level === lv
                                              ? 'bg-amber-400 text-slate-950'
                                              : 'bg-white/10 text-slate-300 hover:bg-white/20'
                                          }`}
                                        >
                                          L{lv}
                                        </button>
                                      );
                                    })}
                                  </div>
                                  <div className="flex items-center gap-1.5">
                                    {canReplaceMain && (
                                      <button
                                        type="button"
                                        disabled={disabled}
                                        onClick={() => onEdit({ kind: 'learn', abilityId: def.id, level: ownedAbility.level, replaceIndex: 0 })}
                                        title={`Replace ${primaryDef?.name ?? 'slot 1'} with ${def.name} as your basic & Guard attack`}
                                        className="rounded border border-amber-300/50 bg-amber-400/15 px-2 py-1 text-[11px] font-semibold text-amber-200 hover:bg-amber-400/30 disabled:opacity-30"
                                      >
                                        Set as Main
                                      </button>
                                    )}
                                    <button
                                      type="button"
                                      disabled={disabled}
                                      onClick={() => onEdit({ kind: 'forget', index: ownedIdx })}
                                      className="rounded border border-rose-400/40 bg-rose-500/15 px-2.5 py-1 text-[11px] font-semibold text-rose-200 hover:bg-rose-500/30 disabled:opacity-30"
                                    >
                                      Remove
                                    </button>
                                  </div>
                                </>
                              ) : (
                                <div className="flex w-full items-center justify-end gap-2">
                                  {canReplaceMain && (
                                    <button
                                      type="button"
                                      disabled={disabled}
                                      onClick={() => onEdit({ kind: 'learn', abilityId: def.id, level: displayLevel, replaceIndex: 0 })}
                                      title={`Replace ${primaryDef?.name ?? 'slot 1'} in slot 1 as your basic & Guard attack`}
                                      className="rounded border border-amber-300/50 bg-amber-400/15 px-2.5 py-1 text-[11px] font-semibold text-amber-200 hover:bg-amber-400/30 disabled:opacity-30"
                                    >
                                      Replace {primaryDef?.name ?? 'Main'}
                                    </button>
                                  )}
                                  {canAdd ? (
                                    <button
                                      type="button"
                                      disabled={disabled}
                                      onClick={() => onEdit({ kind: 'learn', abilityId: def.id, level: displayLevel })}
                                      className="rounded border border-violet-400/60 bg-violet-500/30 px-3 py-1 text-[11px] font-semibold text-white hover:bg-violet-500/50 disabled:opacity-30"
                                    >
                                      + Add{displayLevel > 1 ? ` (L${displayLevel})` : ''}
                                    </button>
                                  ) : (
                                    <span className="text-[11px] text-slate-500">
                                      {isPassiveAbility(def.id) ? `Passives full (${MAX_PASSIVES}/${MAX_PASSIVES})` : `Actives full (${MAX_ABILITIES}/${MAX_ABILITIES})`}
                                    </span>
                                  )}
                                </div>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </>
            ) : (
              <>
                {/* Item Filter Bar */}
                <div className="space-y-2 border-b border-white/10 bg-slate-900/40 px-4 py-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <div className="relative min-w-[200px] flex-1">
                      <input
                        type="text"
                        value={itemSearch}
                        onChange={(e) => setItemSearch(e.target.value)}
                        placeholder="Search items by name, stat, passive, or flavor…"
                        className="w-full rounded-md border border-white/15 bg-black/40 px-2.5 py-1.5 text-xs text-slate-100 placeholder:text-slate-500 focus:border-violet-400 focus:outline-none"
                      />
                      {itemSearch && (
                        <button
                          type="button"
                          onClick={() => setItemSearch('')}
                          className="absolute right-2 top-1/2 -translate-y-1/2 text-xs text-slate-400 hover:text-slate-200"
                        >
                          ✕
                        </button>
                      )}
                    </div>

                    <Pill active={onlyPassives} onClick={() => setOnlyPassives(!onlyPassives)}>
                      ✦ Has Passive
                    </Pill>

                    <span className="text-[11px] text-slate-400">{filteredItems.length} shown</span>
                    {hasActiveItemFilters && (
                      <button
                        type="button"
                        onClick={() => {
                          setItemSearch('');
                          setSlotFilter('all');
                          setTierFilter('all');
                          setOnlyPassives(false);
                        }}
                        className="text-[11px] text-sky-300 hover:underline"
                      >
                        Reset
                      </button>
                    )}
                  </div>

                  {/* Slot filter */}
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="w-12 shrink-0 text-[10px] font-semibold uppercase tracking-wider text-slate-500">Slot</span>
                    <Pill active={slotFilter === 'all'} onClick={() => setSlotFilter('all')}>
                      All
                    </Pill>
                    {EQUIP_SLOTS.map((sl) => (
                      <Pill key={sl} active={slotFilter === sl} onClick={() => setSlotFilter(sl)}>
                        {SLOT_INFO[sl].name}
                      </Pill>
                    ))}
                    <Pill active={slotFilter === 'consumable'} onClick={() => setSlotFilter('consumable')}>
                      Consumable
                    </Pill>
                  </div>

                  {/* Tier / Group filter */}
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="w-12 shrink-0 text-[10px] font-semibold uppercase tracking-wider text-slate-500">Tier</span>
                    {(
                      [
                        { id: 'all', label: 'All' },
                        { id: 'starter', label: 'Starter' },
                        { id: 'treasure', label: 'Treasure' },
                        { id: 'rare', label: 'Rare' },
                        { id: 'boss', label: 'Boss Relic' },
                        { id: 'consumable', label: 'Consumable' },
                      ] as const
                    ).map((t) => (
                      <Pill key={t.id} active={tierFilter === t.id} onClick={() => setTierFilter(t.id)}>
                        {t.label}
                      </Pill>
                    ))}
                  </div>
                </div>

                {/* Item Cards Grid */}
                <div className="scroll-thin flex-1 overflow-y-auto p-4">
                  {filteredItems.length === 0 ? (
                    <div className="flex h-40 items-center justify-center text-sm text-slate-500">No items match these filters.</div>
                  ) : (
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
                      {filteredItems.map((def) => {
                        const validSlots = slotsFor(def.id);
                        const isConsumable = validSlots.length === 0;
                        const wornInstances = hero.items.filter((it) => it.defId === def.id);
                        const packInstances = packItems.filter((it) => it.defId === def.id);
                        const isEquipped = wornInstances.length > 0 || packInstances.length > 0;
                        const blockText = blockLabel(def.block);
                        const targetedSlot =
                          slotFilter !== 'all' && slotFilter !== 'consumable' && validSlots.includes(slotFilter) ? slotFilter : null;

                        return (
                          <div
                            key={def.id}
                            className={`relative flex flex-col justify-between rounded-lg border p-3 text-left transition-all ${itemCardBorder(def, isEquipped)}`}
                          >
                            {isEquipped && (
                              <div className="pointer-events-none absolute -top-2 right-2.5 rounded-full border border-amber-300 bg-slate-950 px-2 py-px font-display text-[9px] leading-tight tracking-widest text-amber-300">
                                {isConsumable
                                  ? `IN PACK ×${packInstances.length}`
                                  : wornInstances.map((w) => (w.slot ? SLOT_INFO[w.slot].name : '')).join(' · ')}
                              </div>
                            )}

                            <div className="space-y-1.5">
                              <div className="flex items-start gap-2">
                                <div className="rounded-md border border-white/15 bg-black/40 p-1.5 text-amber-200">
                                  <AbilityIcon icon={def.icon} size={20} />
                                </div>
                                <div className="min-w-0 flex-1">
                                  <div className="flex flex-wrap items-center gap-1.5">
                                    <span className="font-display text-sm text-amber-100">{def.name}</span>
                                    <RarityTag defId={def.id} />
                                  </div>
                                  <div className="mt-0.5">
                                    <SlotTag defId={def.id} />
                                  </div>
                                </div>
                              </div>

                              {def.consumableAbility ? (
                                <p className="text-[10px] font-semibold text-amber-300">✦ Tactical Consumable (1 AP · 1 Prep for Archer)</p>
                              ) : (
                                <ModList mods={def.stats} />
                              )}
                              {blockText && <p className="text-[10px] font-semibold text-sky-300">{blockText}</p>}
                              <PassiveList passives={def.passives} classId={hero.classId} />
                              <p className="text-[11px] italic leading-snug text-slate-400">{def.flavor}</p>
                            </div>

                            {/* Item Action Bar */}
                            <div className="mt-3 flex flex-wrap items-center justify-end gap-1.5 border-t border-white/10 pt-2">
                              {isConsumable ? (
                                <>
                                  {packInstances.length > 0 && (
                                    <button
                                      type="button"
                                      disabled={disabled}
                                      onClick={() => onEdit({ kind: 'unequip', uid: packInstances[packInstances.length - 1].uid })}
                                      className="rounded border border-rose-400/40 bg-rose-500/15 px-2 py-1 text-[11px] font-semibold text-rose-200 hover:bg-rose-500/30 disabled:opacity-30"
                                    >
                                      − Remove
                                    </button>
                                  )}
                                  <button
                                    type="button"
                                    disabled={disabled || packItems.length >= pack.length}
                                    onClick={() => onEdit({ kind: 'equip', defId: def.id })}
                                    className="rounded border border-violet-400/60 bg-violet-500/30 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-violet-500/50 disabled:opacity-30"
                                  >
                                    + Backpack
                                  </button>
                                </>
                              ) : targetedSlot ? (
                                (() => {
                                  const inSlot = itemInSlot(hero, targetedSlot);
                                  if (inSlot?.defId === def.id) {
                                    return (
                                      <button
                                        type="button"
                                        disabled={disabled}
                                        onClick={() => onEdit({ kind: 'unequip', uid: inSlot.uid })}
                                        className="rounded border border-rose-400/40 bg-rose-500/15 px-2.5 py-1 text-[11px] font-semibold text-rose-200 hover:bg-rose-500/30 disabled:opacity-30"
                                      >
                                        Unequip ({SLOT_INFO[targetedSlot].name})
                                      </button>
                                    );
                                  }
                                  return (
                                    <button
                                      type="button"
                                      disabled={disabled}
                                      onClick={() => onEdit({ kind: 'equip', defId: def.id, slot: targetedSlot })}
                                      className="rounded border border-violet-400/60 bg-violet-500/30 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-violet-500/50 disabled:opacity-30"
                                    >
                                      {inSlot ? `Replace ${getItem(inSlot.defId).name}` : `Equip (${SLOT_INFO[targetedSlot].name})`}
                                    </button>
                                  );
                                })()
                              ) : validSlots.length === 1 ? (
                                (() => {
                                  const sl = validSlots[0];
                                  const inSlot = itemInSlot(hero, sl);
                                  if (inSlot?.defId === def.id) {
                                    return (
                                      <button
                                        type="button"
                                        disabled={disabled}
                                        onClick={() => onEdit({ kind: 'unequip', uid: inSlot.uid })}
                                        className="rounded border border-rose-400/40 bg-rose-500/15 px-2.5 py-1 text-[11px] font-semibold text-rose-200 hover:bg-rose-500/30 disabled:opacity-30"
                                      >
                                        Unequip
                                      </button>
                                    );
                                  }
                                  return (
                                    <button
                                      type="button"
                                      disabled={disabled}
                                      onClick={() => onEdit({ kind: 'equip', defId: def.id, slot: sl })}
                                      className="rounded border border-violet-400/60 bg-violet-500/30 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-violet-500/50 disabled:opacity-30"
                                    >
                                      {inSlot ? `Replace ${getItem(inSlot.defId).name}` : 'Equip'}
                                    </button>
                                  );
                                })()
                              ) : (
                                validSlots.map((sl) => {
                                  const inSlot = itemInSlot(hero, sl);
                                  if (inSlot?.defId === def.id) {
                                    return (
                                      <button
                                        key={sl}
                                        type="button"
                                        disabled={disabled}
                                        onClick={() => onEdit({ kind: 'unequip', uid: inSlot.uid })}
                                        className="rounded border border-rose-400/40 bg-rose-500/15 px-2 py-1 text-[11px] font-semibold text-rose-200 hover:bg-rose-500/30 disabled:opacity-30"
                                      >
                                        Unequip {SLOT_INFO[sl].name}
                                      </button>
                                    );
                                  }
                                  return (
                                    <button
                                      key={sl}
                                      type="button"
                                      disabled={disabled}
                                      onClick={() => onEdit({ kind: 'equip', defId: def.id, slot: sl })}
                                      title={inSlot ? `Replaces ${getItem(inSlot.defId).name}` : `Equip in ${SLOT_INFO[sl].name}`}
                                      className="rounded border border-violet-400/60 bg-violet-500/30 px-2 py-1 text-[11px] font-semibold text-white hover:bg-violet-500/50 disabled:opacity-30"
                                    >
                                      {SLOT_INFO[sl].name}
                                    </button>
                                  );
                                })
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
