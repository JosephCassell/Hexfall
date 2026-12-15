import { useState } from 'react';
import { canLevelUp, getAbility, maxLevelOf } from '../engine/data/abilities';
import { getItem } from '../engine/data/items';
import { cooldownLabel, describeAbilityCard } from '../engine/describe';
import {
  applyBoon,
  bloodShrineCostLabel,
  boonLabel,
  CAMPFIRE_INFO,
  canEquip,
  claimBloodAbility,
  corruptItem,
  drinkSpring,
  ENCOUNTER_INFO,
  equipItem,
  isStarterAbility,
  itemName,
  canSellItem,
  itemSellPrice,
  payBloodShrineCost,
  train,
  trainingCostLabel,
  type CampfireChoice,
  type TrainingChoice,
} from '../engine/encounters';
import { canReplaceWith, isKitFull, LOCKED_SLOT } from '../engine/run';
import type { Boon, Corruption, Encounter, HeroRunState, ItemInstance, MerchantOffer, TrainingCost, VaultCollected } from '../engine/types';
import { AbilityTooltipContent, ApPips, HpCostBadge, LevelStars } from './ui/AbilityTooltip';
import { RichTermText } from './ui/GameTerms';
import { Tooltip } from './ui/Tooltip';
import { useGame } from '../store/gameStore';
import { useTips } from '../store/tips';
import { freeSlotFor, SLOT_INFO } from '../engine/inventory';
import { AbilityIcon } from './art/AbilityIcon';
import { HeroSheet } from './HeroSheet';
import { PartyGear } from './PartyGear';
import { ItemChip, ModList, PassiveList, RarityTag, SlotTag } from './ui/ItemChip';

const ACCENT: Record<Encounter['kind'], string> = {
  spring: 'text-sky-200 [text-shadow:0_0_24px_rgba(56,189,248,0.5)]',
  treasure: 'text-amber-100 [text-shadow:0_0_24px_rgba(251,191,36,0.5)]',
  shrine: 'text-emerald-100 [text-shadow:0_0_24px_rgba(52,211,153,0.5)]',
  altar: 'text-fuchsia-200 [text-shadow:0_0_24px_rgba(217,70,239,0.6)]',
  bloodShrine: 'text-rose-200 [text-shadow:0_0_24px_rgba(244,63,94,0.6)]',
  training: 'text-orange-100 [text-shadow:0_0_24px_rgba(251,146,60,0.5)]',
  campfire: 'text-amber-200 [text-shadow:0_0_24px_rgba(245,158,11,0.6)]',
  merchant: 'text-emerald-200 [text-shadow:0_0_24px_rgba(52,211,153,0.6)]',
  recruit: 'text-cyan-200 [text-shadow:0_0_24px_rgba(34,211,238,0.6)]',
  vault: 'text-emerald-200 [text-shadow:0_0_24px_rgba(52,211,153,0.6)]',
};

function Card({ selected, onClick, children }: { selected: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`panel flex w-52 flex-col items-center gap-2 p-4 text-center transition-all ${
        selected ? 'border-amber-300 bg-amber-400/10 shadow-[0_0_24px_-6px_rgba(251,191,36,0.8)]' : 'hover:border-violet-400/60 hover:bg-white/[0.04]'
      }`}
    >
      {children}
    </button>
  );
}

function Hint({ children }: { children: React.ReactNode }) {
  return <p className="mt-6 text-center text-[11px] text-slate-500">{children}</p>;
}

function Spring({ healPct }: { healPct: number }) {
  const party = useGame((s) => s.party);
  const drink = useGame((s) => s.drinkSpring);
  const after = drinkSpring(party, healPct);
  return (
    <>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        {party.map((h, i) => (
          <HeroSheet key={h.id} hero={h} preview={after[i]} />
        ))}
      </div>
      <button type="button" onClick={drink} className="btn-arcane mt-6 px-10 py-3 text-white">
        Drink (+{Math.round(healPct * 100)}% HP to every living hero)
      </button>
    </>
  );
}

/** Pick a hero for something they'll receive. */
function useHeroPick() {
  const [heroId, setHeroId] = useState<string | null>(null);
  return { heroId, pick: (id: string) => setHeroId(id) };
}

/** Where a received item will go: worn in a free slot, the backpack, or nowhere (no room). */
function ReceiveNote({ hero, item }: { hero: HeroRunState; item: ItemInstance }) {
  const slot = freeSlotFor(hero, item.defId);
  if (slot) return <p className="text-[10px] text-emerald-300/80">Worn in the {SLOT_INFO[slot].name.toLowerCase()} slot.</p>;
  if (canEquip(hero, item)) return <p className="text-[10px] text-sky-300/80">Slot taken: goes into the backpack.</p>;
  return <p className="text-[10px] text-rose-300/80">No free slot and the backpack is full.</p>;
}

function Treasure({ items, picks = 1 }: { items: ItemInstance[]; picks?: number }) {
  const party = useGame((s) => s.party);
  const take = useGame((s) => s.takeTreasure);
  const [itemIndex, setItemIndex] = useState<number | null>(null);
  const hp = useHeroPick();
  const item = itemIndex !== null ? items[itemIndex] : null;
  const hero = party.find((h) => h.id === hp.heroId) ?? null;
  const ready = item && hero && canEquip(hero, item);

  return (
    <>
      {picks > 1 && (
        <div className="mt-4 rounded-full border border-amber-300/40 bg-amber-400/10 px-3 py-1 text-xs font-semibold text-amber-200">
          {picks} picks remaining
        </div>
      )}
      <div className="mt-6 flex flex-wrap justify-center gap-4">
        {items.map((it, i) => {
          const def = getItem(it.defId);
          return (
            <Card key={it.uid} selected={itemIndex === i} onClick={() => setItemIndex(i)}>
              <span className="text-amber-200">
                <AbilityIcon icon={def.icon} size={36} />
              </span>
              <div className="font-display text-base text-amber-100">{itemName(it)}</div>
              <RarityTag defId={it.defId} />
              <SlotTag defId={it.defId} />
              <ModList mods={it.stats} className="justify-center" />
              <PassiveList passives={def.passives} classId={def.kind === 'bow' ? 'archer' : def.kind === 'dagger' ? 'rogue' : undefined} />
              <p className="text-[11px] italic leading-snug text-slate-400">{def.flavor}</p>
            </Card>
          );
        })}
      </div>
      <Hint>{item ? 'Now choose who carries it.' : `Choose ${picks > 1 ? `an item (${picks} remaining)` : 'one item to take'}.`}</Hint>
      <div className="mt-3 flex flex-wrap justify-center gap-3">
        {party.map((h) => {
          const chosen = h.id === hp.heroId;
          const preview = chosen && item ? equipItem(h, item) : undefined;
          return (
            <HeroSheet
              key={h.id}
              hero={h}
              active={chosen}
              preview={preview !== h ? preview : undefined}
              onClick={item ? () => hp.pick(h.id) : undefined}
            >
              {chosen && item && <ReceiveNote hero={h} item={item} />}
            </HeroSheet>
          );
        })}
      </div>
      <button
        type="button"
        disabled={!ready}
        onClick={() => {
          if (itemIndex !== null && hero) {
            take(itemIndex, hero.id);
            setItemIndex(null);
          }
        }}
        className="btn-arcane mt-6 px-10 py-3 text-white"
      >
        {item && hero ? `Give ${itemName(item)} to ${hero.name}` : 'Take item'}
      </button>
    </>
  );
}

function Shrine({ boons }: { boons: Boon[] }) {
  const party = useGame((s) => s.party);
  const takeBoon = useGame((s) => s.takeBoon);
  const [boonIndex, setBoonIndex] = useState<number | null>(null);
  const [heroId, setHeroId] = useState<string | null>(null);
  const boon = boonIndex !== null ? boons[boonIndex] : null;
  const hero = party.find((h) => h.id === heroId) ?? null;

  return (
    <>
      <div className="mt-6 flex flex-wrap justify-center gap-4">
        {boons.map((b, i) => (
          <Card key={i} selected={boonIndex === i} onClick={() => setBoonIndex(i)}>
            <span className="text-emerald-200">
              <AbilityIcon icon="star" size={30} />
            </span>
            <div className="font-display text-lg text-emerald-100">{boonLabel(b)}</div>
            <p className="text-[11px] text-slate-400">Permanent, for one hero.</p>
          </Card>
        ))}
      </div>
      <Hint>{boon ? 'Who receives the blessing?' : 'Choose one gift.'}</Hint>
      <div className="mt-3 flex flex-wrap justify-center gap-3">
        {party.map((h) => (
          <HeroSheet
            key={h.id}
            hero={h}
            active={h.id === heroId}
            preview={boon && h.id === heroId ? applyBoon(h, boon) : undefined}
            onClick={boon ? () => setHeroId(h.id) : undefined}
          />
        ))}
      </div>
      <button
        type="button"
        disabled={!boon || !hero}
        onClick={() => boonIndex !== null && hero && takeBoon(boonIndex, hero.id)}
        className="btn-arcane mt-6 px-10 py-3 text-white"
      >
        {boon && hero ? `Bless ${hero.name}: ${boonLabel(boon)}` : 'Receive gift'}
      </button>
    </>
  );
}

function Altar({ offers }: { offers: Record<string, Corruption> }) {
  const party = useGame((s) => s.party);
  const corrupt = useGame((s) => s.corruptAt);
  const [pick, setPick] = useState<{ heroId: string; uid: string } | null>(null);
  const hero = pick ? party.find((h) => h.id === pick.heroId) : undefined;
  const item = hero?.items.find((it) => it.uid === pick?.uid);

  return (
    <>
      <Hint>Lay one item on the altar. Each shows what the altar will do to it.</Hint>
      <div className="mt-3 flex flex-wrap justify-center gap-3">
        {party.map((h) => {
          const chosen = pick?.heroId === h.id;
          const c = chosen && pick ? offers[pick.uid] : undefined;
          return (
            <HeroSheet
              key={h.id}
              hero={h}
              active={chosen}
              preview={c && pick ? corruptItem(h, pick.uid, c) : undefined}
              items={
                <div className="space-y-1">
                  {h.items.map((it) => {
                    const offer = offers[it.uid];
                    const selected = pick?.uid === it.uid;
                    return (
                      <div
                        key={it.uid}
                        className={`flex items-center gap-1.5 rounded-md border p-1 ${selected ? 'border-fuchsia-400/70 bg-fuchsia-500/10' : 'border-white/5'}`}
                      >
                        <ItemChip item={it} compact classId={h.classId} />
                        <div className="min-w-0 flex-1 text-[10px] leading-tight">
                          <div className="truncate text-slate-200">{itemName(it)}</div>
                          {offer && (
                            <span>
                              <span className="font-semibold text-emerald-300">{boonLabel(offer.gain)}</span>
                              <span className="text-slate-500"> · </span>
                              <span className="font-semibold text-rose-300">{boonLabel(offer.loss)}</span>
                            </span>
                          )}
                        </div>
                        {offer && (
                          <button
                            type="button"
                            onClick={() => setPick(selected ? null : { heroId: h.id, uid: it.uid })}
                            className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                              selected ? 'bg-fuchsia-500 text-white' : 'bg-fuchsia-500/15 text-fuchsia-300 hover:bg-fuchsia-500/30'
                            }`}
                          >
                            {selected ? 'Chosen' : 'Choose'}
                          </button>
                        )}
                      </div>
                    );
                  })}
                  {h.items.length === 0 && <span className="text-[10px] text-slate-500">Nothing to offer</span>}
                </div>
              }
            />
          );
        })}
      </div>
      <button
        type="button"
        disabled={!pick || !item}
        onClick={() => pick && corrupt(pick.heroId, pick.uid)}
        className="btn-arcane mt-6 px-10 py-3 text-white"
      >
        {item ? `Corrupt ${itemName(item)}` : 'Corrupt an item'}
      </button>
    </>
  );
}

/** One of a hero's abilities with its level, a tooltip, and an optional action button. */
function AbilityRow({
  id,
  level,
  compareLevel,
  action,
  selected,
  onAction,
  disabled,
}: {
  id: string;
  level: number;
  compareLevel?: number;
  action?: string;
  selected?: boolean;
  onAction?: () => void;
  disabled?: boolean;
}) {
  const def = getAbility(id);
  return (
    <div className={`flex items-center gap-1.5 rounded-md border p-1 ${selected ? 'border-amber-300/70 bg-amber-400/10' : 'border-white/5'}`}>
      <Tooltip content={<AbilityTooltipContent abilityId={id} level={level} compareLevel={compareLevel} />}>
        <span className="flex items-center gap-1.5 text-slate-200">
          <AbilityIcon icon={def.icon} size={18} />
          <span className="text-[11px]">{def.name}</span>
          <LevelStars level={compareLevel ?? level} />
        </span>
      </Tooltip>
      {action && (
        <button
          type="button"
          disabled={disabled}
          onClick={(e) => {
            e.stopPropagation();
            onAction?.();
          }}
          className={`ml-auto rounded px-1.5 py-0.5 text-[10px] font-semibold disabled:opacity-30 ${
            selected ? 'bg-amber-500 text-white' : 'bg-amber-500/15 text-amber-200 hover:bg-amber-500/30'
          }`}
        >
          {action}
        </button>
      )}
    </div>
  );
}

function BloodShrine({
  abilities,
  hpPct,
  maxHpLoss,
}: {
  abilities: string[];
  hpPct: number;
  maxHpLoss: number;
}) {
  const party = useGame((s) => s.party);
  const claim = useGame((s) => s.claimBloodAbility);
  const [abilityId, setAbilityId] = useState<string | null>(null);
  const [heroId, setHeroId] = useState<string | null>(null);
  const [replaceIndex, setReplaceIndex] = useState<number | undefined>(undefined);

  const selectedAbility = abilityId ? getAbility(abilityId) : null;
  const hero = party.find((h) => h.id === heroId && h.alive) ?? null;
  const needsReplace = !!(hero && abilityId && isKitFull(hero, abilityId));
  const result = hero && abilityId ? claimBloodAbility(hero, abilityId, hpPct, maxHpLoss, replaceIndex) : null;

  const pickAbility = (id: string) => {
    setAbilityId(id);
    setReplaceIndex(undefined);
  };
  const pickHero = (id: string) => {
    setHeroId(id);
    setReplaceIndex(undefined);
  };

  return (
    <>
      <div className="mt-4 rounded-full border border-rose-400/40 bg-rose-950/40 px-4 py-1 text-xs font-semibold text-rose-200">
        Price: {bloodShrineCostLabel(hpPct, maxHpLoss)}
      </div>
      <div className="mt-5 flex flex-wrap justify-center gap-4">
        {abilities.map((id) => {
          const def = getAbility(id);
          const d = describeAbilityCard(id, 1);
          const selected = abilityId === id;
          return (
            <Tooltip key={id} content={<AbilityTooltipContent abilityId={id} classId={hero?.classId} />}>
              <button
                type="button"
                onClick={() => pickAbility(id)}
                className={`panel flex w-64 flex-col gap-2 p-4 text-left transition-all ${
                  selected
                    ? 'border-rose-400 bg-rose-500/15 shadow-[0_0_24px_-6px_rgba(244,63,94,0.8)]'
                    : 'hover:border-rose-400/60 hover:bg-white/[0.04]'
                }`}
              >
                <div className="flex items-start gap-2.5">
                  <div className="rounded-md border border-rose-400/40 bg-rose-950/60 p-1.5 text-rose-200">
                    <AbilityIcon icon={def.icon} size={26} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-1.5">
                      <span className="font-display text-sm text-rose-100">{d.name}</span>
                      <span className="flex shrink-0 items-center gap-1">
                        <HpCostBadge cost={def.hpCost ?? 0} />
                        <ApPips cost={d.apCost} />
                      </span>
                    </div>
                    <div className="text-[10px] uppercase tracking-wider text-rose-300">
                      Blood · Rare · {cooldownLabel(d.cooldown)}
                    </div>
                  </div>
                </div>
                <div className="flex flex-wrap gap-x-2 text-[10px] text-slate-400">
                  <span>Range {d.range}</span>
                  <span>·</span>
                  <span>{d.area}</span>
                </div>
                <ul className="space-y-1 text-[11px] text-slate-300">
                  {d.effects.map((e, i) => (
                    <li key={i} className="flex gap-1.5 leading-snug">
                      <span className="text-rose-400">›</span>
                      <span>
                        <RichTermText text={e} />
                      </span>
                    </li>
                  ))}
                </ul>
                {d.flavor && <p className="mt-auto border-t border-white/5 pt-1.5 text-[10px] italic text-slate-500">{d.flavor}</p>}
              </button>
            </Tooltip>
          );
        })}
      </div>
      <Hint>
        {!selectedAbility
          ? 'Choose one of the 3 Blood abilities offered by the shrine.'
          : !hero
            ? `Choose which hero will sacrifice HP & max HP to learn ${selectedAbility.name}.`
            : hero.abilities.some((a) => a.id === selectedAbility.id)
              ? `${hero.name} already knows ${selectedAbility.name}. Pick another hero or ability.`
              : needsReplace && replaceIndex === undefined
                ? `${hero.name}'s active slots are full — choose an ability on ${hero.name} to replace.`
                : `${hero.name} is ready to claim ${selectedAbility.name}.`}
      </Hint>
      <div className="mt-3 flex flex-wrap justify-center gap-3">
        {party.map((h) => {
          if (!h.alive) return null;
          const chosen = h.id === hero?.id;
          const alreadyKnows = !!(abilityId && h.abilities.some((a) => a.id === abilityId));
          const preview = chosen && abilityId && !alreadyKnows ? result ?? payBloodShrineCost(h, hpPct, maxHpLoss) : undefined;
          return (
            <HeroSheet
              key={h.id}
              hero={h}
              active={chosen && !alreadyKnows}
              preview={preview}
              onClick={abilityId && !alreadyKnows ? () => pickHero(h.id) : undefined}
            >
              {alreadyKnows && (
                <div className="text-center text-[10px] font-semibold text-rose-300/80">Already known</div>
              )}
              {chosen && !alreadyKnows && abilityId && isKitFull(h, abilityId) && (
                <div className="space-y-1 border-t border-white/10 pt-2">
                  <div className="panel-title">Replace an active ability</div>
                  {h.abilities.map((a, i) => {
                    const locked = i === LOCKED_SLOT;
                    const eligible = !locked && canReplaceWith(h, i, abilityId);
                    if (!locked && !eligible) return null;
                    return (
                      <AbilityRow
                        key={a.id}
                        id={a.id}
                        level={a.level}
                        action={locked ? 'Primary' : replaceIndex === i ? 'Replacing' : 'Replace'}
                        selected={replaceIndex === i}
                        disabled={!eligible}
                        onAction={() => eligible && setReplaceIndex(replaceIndex === i ? undefined : i)}
                      />
                    );
                  })}
                </div>
              )}
            </HeroSheet>
          );
        })}
      </div>
      <button
        type="button"
        disabled={!result}
        onClick={() => hero && abilityId && claim(hero.id, abilityId, replaceIndex)}
        className="btn-arcane mt-6 px-10 py-3 text-white"
      >
        {selectedAbility && hero ? `Seal Pact: ${selectedAbility.name} → ${hero.name}` : 'Claim Blood ability'}
      </button>
    </>
  );
}

function Training({
  rares,
  itemBuffs,
  taxPct,
  claimed = [],
  onLeave,
}: {
  rares: Record<string, string>;
  itemBuffs: Record<string, Boon>;
  taxPct: number;
  claimed?: string[];
  onLeave: () => void;
}) {
  const party = useGame((s) => s.party);
  const trainHero = useGame((s) => s.trainHero);
  const [choicesByHero, setChoicesByHero] = useState<Record<string, TrainingChoice | undefined>>({});
  const [cost, setCost] = useState<TrainingCost>('noHeal');
  const same = (a: TrainingChoice | undefined, b: TrainingChoice) => {
    if (!a || a.kind !== b.kind) return false;
    if (a.kind === 'item' && b.kind === 'item') return a.uid === b.uid;
    if (a.kind !== 'item' && b.kind !== 'item') return a.index === b.index;
    return false;
  };
  const toggle = (heroId: string, c: TrainingChoice) =>
    setChoicesByHero((prev) => ({ ...prev, [heroId]: same(prev[heroId], c) ? undefined : c }));

  return (
    <>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        {(['noHeal', 'tax'] as TrainingCost[]).map((c) => (
          <Card key={c} selected={cost === c} onClick={() => setCost(c)}>
            <div className="font-display text-sm text-orange-100">{c === 'tax' ? 'Drill to exhaustion' : 'Drill through the night'}</div>
            <p className="text-[11px] font-semibold text-rose-300">{trainingCostLabel(c, taxPct)}</p>
          </Card>
        ))}
      </div>
      <Hint>Each hero can train once: upgrade any technique (including legendaries), swap a starter for a rare, or temper an item’s highest stat.</Hint>
      <div className="mt-3 flex flex-wrap justify-center gap-3">
        {party.map((h) => {
          if (!h.alive) return null;
          const isClaimed = claimed.includes(h.id);
          const choice = choicesByHero[h.id];
          const buff = choice?.kind === 'item' ? itemBuffs[choice.uid] : undefined;
          const preview = !isClaimed && choice ? train(h, choice, rares[h.id], cost, taxPct, buff) : null;
          const rare = rares[h.id];
          return (
            <HeroSheet key={h.id} hero={h} active={!isClaimed && !!preview} preview={preview ?? undefined}>
              {isClaimed ? (
                <div className="rounded border border-emerald-400/30 bg-emerald-500/10 px-2 py-1.5 text-center text-[11px] font-semibold text-emerald-300">
                  Trained ✓
                </div>
              ) : (
                <>
                  <div className="space-y-1">
                    <div className="panel-title">Techniques</div>
                    {h.abilities.map((a, i) => (
                      <div key={a.id} className="space-y-0.5">
                        <AbilityRow
                          id={a.id}
                          level={a.level}
                          compareLevel={same(choice, { kind: 'upgrade', index: i }) ? a.level + 1 : undefined}
                          action={a.level >= maxLevelOf(a.id) ? 'Max' : 'Upgrade'}
                          disabled={a.level >= maxLevelOf(a.id)}
                          selected={same(choice, { kind: 'upgrade', index: i })}
                          onAction={() => toggle(h.id, { kind: 'upgrade', index: i })}
                        />
                        {rare && isStarterAbility(a.id) && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              toggle(h.id, { kind: 'swap', index: i });
                            }}
                            className={`w-full rounded px-1.5 py-0.5 text-left text-[10px] font-semibold ${
                              same(choice, { kind: 'swap', index: i })
                                ? 'bg-violet-500 text-white'
                                : 'bg-violet-500/10 text-violet-200 hover:bg-violet-500/25'
                            }`}
                          >
                            ⇄ Swap for rare: {getAbility(rare).name}
                          </button>
                        )}
                      </div>
                    ))}
                    {rare && (
                      <Tooltip content={<AbilityTooltipContent abilityId={rare} />}>
                        <span className="text-[10px] text-violet-300/80 underline decoration-dotted">Rare on offer: {getAbility(rare).name}</span>
                      </Tooltip>
                    )}
                  </div>

                  <div className="mt-2 space-y-1 border-t border-white/10 pt-2">
                    <div className="panel-title">Temper Gear</div>
                    {h.items.map((it) => {
                      const itBuff = itemBuffs[it.uid];
                      const selected = same(choice, { kind: 'item', uid: it.uid });
                      return (
                        <div
                          key={it.uid}
                          className={`flex items-center gap-1.5 rounded-md border p-1 ${selected ? 'border-amber-300/70 bg-amber-400/10' : 'border-white/5'}`}
                        >
                          <ItemChip item={it} compact classId={h.classId} />
                          <div className="min-w-0 flex-1 text-[10px] leading-tight">
                            <div className="truncate text-slate-200">{itemName(it)}</div>
                            <div className="font-semibold text-emerald-300">{itBuff ? boonLabel(itBuff) : 'No positive stats'}</div>
                          </div>
                          {itBuff && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                toggle(h.id, { kind: 'item', uid: it.uid });
                              }}
                              className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                                selected ? 'bg-amber-500 text-white' : 'bg-amber-500/15 text-amber-200 hover:bg-amber-500/30'
                              }`}
                            >
                              {selected ? 'Chosen' : 'Hone'}
                            </button>
                          )}
                        </div>
                      );
                    })}
                    {h.items.length === 0 && <span className="text-[10px] text-slate-500">No worn gear</span>}
                  </div>

                  <button
                    type="button"
                    disabled={!preview || !choice}
                    onClick={() => choice && trainHero(h.id, choice, cost)}
                    className="mt-2 w-full rounded border border-orange-400/50 bg-orange-500/20 px-2 py-1.5 text-[11px] font-semibold text-orange-100 transition hover:bg-orange-500/35 disabled:opacity-35"
                  >
                    {choice ? `Train (${cost === 'tax' ? `-${Math.round(taxPct * 100)}% max HP` : 'no next-fight heal'})` : 'Choose training'}
                  </button>
                </>
              )}
            </HeroSheet>
          );
        })}
      </div>
      <button type="button" onClick={onLeave} className="btn-arcane mt-6 px-10 py-3 text-white">
        Leave Training Grounds
      </button>
    </>
  );
}

function Merchant({
  stock,
  rerollCost,
  healCost,
  healPct,
  healed,
  onLeave,
}: {
  stock: MerchantOffer[];
  rerollCost: number;
  healCost: number;
  healPct: number;
  healed?: boolean;
  onLeave: () => void;
}) {
  const party = useGame((s) => s.party);
  const gold = useGame((s) => s.gold);
  const buy = useGame((s) => s.buyMerchantItem);
  const sell = useGame((s) => s.sellMerchantItem);
  const reroll = useGame((s) => s.rerollMerchant);
  const heal = useGame((s) => s.healMerchant);

  const [tab, setTab] = useState<'buy' | 'sell' | 'gear'>('buy');
  const [offerIndex, setOfferIndex] = useState<number | null>(null);
  const hp = useHeroPick();
  const offer = offerIndex !== null ? stock[offerIndex] : null;
  const hero = party.find((h) => h.id === hp.heroId) ?? null;
  const canBuy = !!offer && !offer.sold && !!hero && gold >= offer.price && canEquip(hero, offer.item);

  return (
    <>
      <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
        <div className="panel flex items-center gap-2 px-4 py-2">
          <span className="text-xs uppercase tracking-wider text-slate-400">Gold</span>
          <span className="font-display text-xl text-amber-200">{gold}g</span>
        </div>
        <button
          type="button"
          disabled={!!healed || gold < healCost}
          onClick={heal}
          className="panel px-4 py-2 text-xs font-semibold text-emerald-200 transition hover:border-emerald-400/60 disabled:opacity-40"
        >
          {healed ? 'Party Healed ✓' : `Heal Party (+${Math.round(healPct * 100)}% HP, revives the fallen) · ${healCost}g`}
        </button>
        <button
          type="button"
          disabled={gold < rerollCost}
          onClick={() => {
            setOfferIndex(null);
            reroll();
          }}
          className="panel px-4 py-2 text-xs font-semibold text-amber-200 transition hover:border-amber-400/60 disabled:opacity-40"
        >
          Reroll Stock · {rerollCost}g
        </button>
      </div>

      <div className="mt-4 flex gap-2">
        <button
          type="button"
          onClick={() => setTab('buy')}
          className={`rounded-md border px-4 py-1.5 text-xs font-semibold transition ${
            tab === 'buy' ? 'border-emerald-400/60 bg-emerald-500/20 text-emerald-100' : 'border-white/10 text-slate-400 hover:text-slate-200'
          }`}
        >
          Buy Goods ({stock.filter((o) => !o.sold).length})
        </button>
        <button
          type="button"
          onClick={() => setTab('sell')}
          className={`rounded-md border px-4 py-1.5 text-xs font-semibold transition ${
            tab === 'sell' ? 'border-amber-400/60 bg-amber-500/20 text-amber-100' : 'border-white/10 text-slate-400 hover:text-slate-200'
          }`}
        >
          Sell Gear (50%)
        </button>
        <button
          type="button"
          onClick={() => setTab('gear')}
          className={`rounded-md border px-4 py-1.5 text-xs font-semibold transition ${
            tab === 'gear' ? 'border-amber-400/60 bg-amber-500/20 text-amber-100' : 'border-white/10 text-slate-400 hover:text-slate-200'
          }`}
        >
          Manage gear
        </button>
      </div>

      {tab === 'gear' ? (
        <div className="mt-4 w-full">
          <PartyGear />
        </div>
      ) : tab === 'buy' ? (
        <>
          <div className="mt-4 flex max-w-5xl flex-wrap justify-center gap-3">
            {stock.map((o, i) => {
              const def = getItem(o.item.defId);
              const selected = offerIndex === i && !o.sold;
              const affordable = gold >= o.price;
              return (
                <button
                  key={o.item.uid}
                  type="button"
                  disabled={!!o.sold}
                  onClick={() => setOfferIndex(selected ? null : i)}
                  className={`panel flex w-48 flex-col items-center gap-1.5 p-3 text-center transition-all disabled:opacity-30 ${
                    selected
                      ? 'border-emerald-300 bg-emerald-400/10 shadow-[0_0_24px_-6px_rgba(52,211,153,0.7)]'
                      : o.tier === 'legendary'
                        ? 'border-rose-400/40 hover:border-rose-300'
                        : o.tier === 'rare'
                          ? 'border-fuchsia-400/35 hover:border-fuchsia-300'
                          : o.tier === 'consumable'
                            ? 'border-amber-400/35 hover:border-amber-300'
                            : 'hover:border-amber-300/50'
                  }`}
                >
                  <div className="flex w-full items-center justify-between text-[10px]">
                    <span
                      className={`rounded px-1.5 py-0.5 font-semibold uppercase tracking-wider ${
                        o.tier === 'legendary'
                          ? 'bg-rose-500/20 text-rose-200'
                          : o.tier === 'rare'
                            ? 'bg-fuchsia-500/20 text-fuchsia-200'
                            : o.tier === 'consumable'
                              ? 'bg-amber-500/20 text-amber-200'
                              : 'bg-white/10 text-slate-300'
                      }`}
                    >
                      {o.tier === 'legendary' ? 'Legendary' : o.tier === 'rare' ? 'Rare' : o.tier === 'consumable' ? 'Consumable' : 'Regular'}
                    </span>
                    <span className={`font-display text-sm ${affordable ? 'text-amber-200' : 'text-rose-400'}`}>{o.sold ? 'Sold' : `${o.price}g`}</span>
                  </div>
                  <span className="mt-1 text-amber-200">
                    <AbilityIcon icon={def.icon} size={28} />
                  </span>
                  <div className="font-display text-sm text-amber-100">{itemName(o.item)}</div>
                  <SlotTag defId={o.item.defId} />
                  {def.consumableAbility ? (
                    <p className="line-clamp-3 text-[10px] leading-snug text-slate-300">{def.flavor}</p>
                  ) : (
                    <ModList mods={o.item.stats} className="justify-center" />
                  )}
                  <PassiveList passives={def.passives} classId={def.kind === 'bow' ? 'archer' : def.kind === 'dagger' ? 'rogue' : undefined} />
                </button>
              );
            })}
          </div>
          <Hint>{offer && !offer.sold ? 'Pick a hero to receive this item.' : 'Select an item to buy.'}</Hint>
          <div className="mt-2 flex flex-wrap justify-center gap-3">
            {party.map((h) => {
              const chosen = h.id === hp.heroId;
              const preview = chosen && offer && !offer.sold ? equipItem(h, offer.item) : undefined;
              return (
                <HeroSheet
                  key={h.id}
                  hero={h}
                  active={chosen}
                  preview={preview && preview !== h ? preview : undefined}
                  onClick={offer && !offer.sold ? () => hp.pick(h.id) : undefined}
                >
                  {chosen && offer && !offer.sold && <ReceiveNote hero={h} item={offer.item} />}
                </HeroSheet>
              );
            })}
          </div>
          <button
            type="button"
            disabled={!canBuy}
            onClick={() => {
              if (offerIndex !== null && hero) {
                buy(offerIndex, hero.id);
                setOfferIndex(null);
              }
            }}
            className="btn-arcane mt-5 px-10 py-3 text-white"
          >
            {offer && hero ? `Buy ${itemName(offer.item)} (${offer.price}g)` : 'Buy selected item'}
          </button>
        </>
      ) : (
        <div className="mt-4 flex flex-wrap justify-center gap-3">
          {party.map((h) => {
            const backpackItems = h.backpack.map((it, idx) => ({ it, idx })).filter((x): x is { it: ItemInstance; idx: number } => !!x.it);
            return (
              <HeroSheet
                key={h.id}
                hero={h}
                items={
                  <div className="space-y-2">
                    <div className="space-y-1">
                      <div className="panel-title">Worn</div>
                      {h.items.map((it) => {
                        const price = itemSellPrice(it.defId);
                        return (
                          <div key={it.uid} className="flex items-center gap-1.5 rounded-md border border-white/5 p-1">
                            <ItemChip item={it} compact classId={h.classId} />
                            <span className="min-w-0 flex-1 truncate text-[10px] text-slate-200">{itemName(it)}</span>
                            <button
                              type="button"
                              onClick={() => sell(h.id, { kind: 'worn', uid: it.uid })}
                              className="rounded bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-amber-200 hover:bg-amber-500/30"
                            >
                              Sell +{price}g
                            </button>
                          </div>
                        );
                      })}
                      {h.items.length === 0 && <span className="text-[10px] text-slate-500">None</span>}
                    </div>
                    {backpackItems.length > 0 && (
                      <div className="space-y-1 border-t border-white/10 pt-1.5">
                        <div className="panel-title">Backpack</div>
                        {backpackItems.map(({ it, idx }) => {
                          const price = itemSellPrice(it.defId);
                          return (
                            <div key={it.uid} className="flex items-center gap-1.5 rounded-md border border-white/5 p-1">
                              <ItemChip item={it} compact classId={h.classId} />
                              <span className="min-w-0 flex-1 truncate text-[10px] text-slate-200">{itemName(it)}</span>
                              {canSellItem(it.defId) ? (
                                <button
                                  type="button"
                                  onClick={() => sell(h.id, { kind: 'backpack', index: idx })}
                                  className="rounded bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-amber-200 hover:bg-amber-500/30"
                                >
                                  Sell +{price}g
                                </button>
                              ) : (
                                <span className="px-1.5 text-[10px] text-slate-500">Not for sale</span>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                }
              />
            );
          })}
        </div>
      )}

      <button type="button" onClick={onLeave} className="btn-arcane mt-6 px-10 py-3 text-white">
        Leave Merchant
      </button>
    </>
  );
}

function Campfire({ restPct, sharpen }: { restPct: number; sharpen: number }) {
  const party = useGame((s) => s.party);
  const choose = useGame((s) => s.campfire);
  const [pick, setPick] = useState<CampfireChoice | null>(null);
  const [trainPicks, setTrainPicks] = useState<Record<string, number>>(() => {
    const init: Record<string, number> = {};
    for (const h of party) {
      const idx = h.abilities.findIndex((a) => canLevelUp(a));
      if (idx !== -1) init[h.id] = idx;
    }
    return init;
  });
  const icons: Record<CampfireChoice, 'heal' | 'sword' | 'star'> = { rest: 'heal', sharpen: 'sword', train: 'star' };
  const after = pick === 'rest' ? drinkSpring(party, restPct, true) : null;
  return (
    <>
      <div className="mt-6 flex flex-wrap justify-center gap-4">
        {(Object.keys(CAMPFIRE_INFO) as CampfireChoice[]).map((c) => (
          <Card key={c} selected={pick === c} onClick={() => setPick(c)}>
            <span className="text-amber-200">
              <AbilityIcon icon={icons[c]} size={32} />
            </span>
            <div className="font-display text-lg text-amber-100">{CAMPFIRE_INFO[c].title}</div>
            <p className="text-[11px] leading-snug text-slate-400">{CAMPFIRE_INFO[c].text(restPct, sharpen)}</p>
          </Card>
        ))}
      </div>
      {pick === 'train' ? (
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          {party.map((h) => {
            const selectedIdx = trainPicks[h.id];
            const anyUpgradable = h.abilities.some((a) => canLevelUp(a));
            return (
              <div key={h.id} className="panel flex w-56 flex-col gap-2 p-3">
                <div className="font-display text-sm text-amber-100">{h.name}</div>
                {anyUpgradable ? (
                  <div className="flex flex-col gap-1">
                    {h.abilities.map((a, idx) => {
                      const upgradable = canLevelUp(a);
                      const def = getAbility(a.id);
                      const active = selectedIdx === idx;
                      return (
                        <Tooltip
                          key={a.id}
                          content={<AbilityTooltipContent abilityId={a.id} level={a.level} compareLevel={upgradable ? a.level + 1 : undefined} classId={h.classId} />}
                          width="w-72"
                          className="block w-full"
                        >
                          <button
                            type="button"
                            disabled={!upgradable}
                            onClick={() => setTrainPicks((prev) => ({ ...prev, [h.id]: idx }))}
                            className={`flex w-full items-center justify-between rounded border px-2 py-1 text-left text-[11px] transition ${
                              active
                                ? 'border-amber-400/70 bg-amber-500/15 text-amber-100'
                                : upgradable
                                  ? 'border-white/10 bg-white/[0.03] text-slate-200 hover:border-white/25'
                                  : 'cursor-not-allowed border-white/5 bg-white/[0.01] text-slate-500 opacity-50'
                            }`}
                          >
                            <span className="flex items-center gap-1.5 truncate">
                              <AbilityIcon icon={def.icon} size={14} />
                              <span className="truncate">{def.name}</span>
                            </span>
                            <span className="shrink-0 text-[10px] text-amber-300">
                              {upgradable ? `Lv ${a.level}→${a.level + 1}` : 'Max'}
                            </span>
                          </button>
                        </Tooltip>
                      );
                    })}
                  </div>
                ) : (
                  <p className="text-[11px] text-slate-400">All abilities maxed</p>
                )}
              </div>
            );
          })}
        </div>
      ) : (
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          {party.map((h, i) => (
            <HeroSheet key={h.id} hero={h} preview={after ? after[i] : undefined} />
          ))}
        </div>
      )}
      <button
        type="button"
        disabled={!pick}
        onClick={() => pick && choose(pick, pick === 'train' ? trainPicks : undefined)}
        className="btn-arcane mt-6 px-10 py-3 text-white"
      >
        {pick ? CAMPFIRE_INFO[pick].title : 'Choose one'}
      </button>
    </>
  );
}

function VaultSummary({
  party,
  escapedIds,
  lostIds,
  cursedIds,
  collected,
  gold,
  onContinue,
}: {
  party: HeroRunState[];
  escapedIds: string[];
  lostIds: string[];
  cursedIds: string[];
  collected: VaultCollected[];
  gold: number;
  onContinue: () => void;
}) {
  const nameOf = (id: string) => party.find((h) => h.id === id)?.name ?? 'Hero';
  return (
    <>
      <div className="panel anim-fade-up mt-6 max-w-xl space-y-1.5 px-5 py-3 text-center text-sm text-slate-200">
        {lostIds.length === 0 ? (
          <p className="text-emerald-200">Every hero escaped before the chamber caved in ({escapedIds.map(nameOf).join(', ')}).</p>
        ) : (
          <p className="text-rose-200">
            <b>Trapped in the collapse:</b> {lostIds.map(nameOf).join(', ')} — dead for the next combat.
          </p>
        )}
        {gold > 0 && (
          <p className="text-amber-200">
            <b>+{gold} gold</b> gathered in the vault.
          </p>
        )}
        {cursedIds.length > 0 && (
          <p className="text-xs text-fuchsia-300">
            <b>Cursed (Weaken &amp; Vulnerable next fight):</b> {cursedIds.map(nameOf).join(', ')}
          </p>
        )}
      </div>

      {collected.length > 0 ? (
        <div className="mt-6 flex flex-wrap justify-center gap-4">
          {collected.map((c) => {
            const def = getItem(c.item.defId);
            return (
              <div key={c.item.uid} className="panel flex w-52 flex-col items-center gap-2 p-4 text-center">
                <span className="text-amber-200">
                  <AbilityIcon icon={def.icon} size={32} />
                </span>
                <div className="font-display text-base text-amber-100">{itemName(c.item)}</div>
                <RarityTag defId={c.item.defId} />
                <SlotTag defId={c.item.defId} />
                <ModList mods={c.item.stats} className="justify-center" />
                <PassiveList passives={def.passives} classId={party.find((h) => h.id === c.heroId)?.classId} />
                <span className={`text-[10px] font-semibold ${c.smashed ? 'text-rose-300' : 'text-emerald-300'}`}>
                  {c.smashed ? `Forced open · looted by ${nameOf(c.heroId)}` : `Looted by ${nameOf(c.heroId)}`}
                </span>
              </div>
            );
          })}
        </div>
      ) : (
        <p className="mt-6 text-xs text-slate-500">No treasure chests were looted.</p>
      )}

      <div className="mt-6 flex flex-wrap justify-center gap-3">
        {party.map((h) => (
          <HeroSheet key={h.id} hero={h} />
        ))}
      </div>
      <button type="button" onClick={onContinue} className="btn-arcane mt-6 px-10 py-3 text-white">
        Continue
      </button>
    </>
  );
}

function Recruit({ candidates }: { candidates: HeroRunState[] }) {
  const recruitHero = useGame((s) => s.recruitHero);
  const [selected, setSelected] = useState<number | null>(null);
  const chosen = selected !== null ? candidates[selected] ?? null : null;

  return (
    <>
      <div className="mt-6 flex flex-wrap justify-center gap-4">
        {candidates.map((c, i) => (
          <HeroSheet key={`${c.classId}-${i}`} hero={c} active={selected === i} onClick={() => setSelected(i)}>
            <div>
              <div className="panel-title mb-1">Techniques ({c.abilities.length})</div>
              <div className="flex flex-wrap gap-1">
                {c.abilities.map((a) => {
                  const def = getAbility(a.id);
                  return (
                    <Tooltip key={a.id} content={<AbilityTooltipContent abilityId={a.id} level={a.level} classId={c.classId} />}>
                      <span className="inline-flex items-center gap-1 rounded border border-white/10 bg-white/[0.04] px-1.5 py-0.5 text-[10px] text-slate-200">
                        <AbilityIcon icon={def.icon} size={11} />
                        <span>{def.name}</span>
                        <LevelStars level={a.level} />
                      </span>
                    </Tooltip>
                  );
                })}
              </div>
            </div>
          </HeroSheet>
        ))}
      </div>
      <Hint>{chosen ? `${chosen.name} is ready to join your party.` : 'Inspect their stats, gear and techniques, then choose one to recruit.'}</Hint>
      <button type="button" disabled={!chosen} onClick={() => selected !== null && recruitHero(selected)} className="btn-arcane mt-4 px-10 py-3 text-white">
        {chosen ? `Recruit ${chosen.name}` : 'Recruit hero'}
      </button>
    </>
  );
}

export function EncounterScreen() {
  useTips(['encounter']);
  const encounter = useGame((s) => s.encounter);
  const result = useGame((s) => s.encounterResult);
  const party = useGame((s) => s.party);
  const room = useGame((s) => s.room);
  const leave = useGame((s) => s.leaveEncounter);
  if (!encounter) return null;
  const bonus = encounter.kind === 'treasure' && !!encounter.bonus;
  const bossHoard = encounter.kind === 'treasure' && !!encounter.boss;
  const actLabel = room >= 20 ? 'Act II' : 'Act I';
  const relicPicks = encounter.kind === 'treasure' ? (encounter.picks ?? 1) : 1;
  const info = bossHoard
    ? {
        title: relicPicks > 1 ? 'Boss Relics' : 'Boss Relic',
        text: `The guardian of ${actLabel} falls, leaving behind relics of terrible power. ${relicPicks > 1 ? `Take ${relicPicks}.` : 'Take one.'}`,
      }
    : bonus
      ? { title: 'Spoils of Battle', text: 'Your victory leaves something worth carrying. Choose one of these rare relics.' }
      : ENCOUNTER_INFO[encounter.kind];

  return (
    <div className="scroll-thin flex h-full flex-col items-center overflow-y-auto overflow-x-hidden px-6 py-6">
      <div className="text-center">
        <div className="text-[11px] uppercase tracking-[0.45em] text-slate-400">
          Room {room} · {bossHoard || encounter.kind === 'recruit' ? `${actLabel} complete` : bonus ? 'Bonus treasure' : encounter.kind === 'vault' ? 'Vault' : 'Encounter'}
        </div>
        <h2 className={`mt-1 font-display text-4xl tracking-[0.2em] ${ACCENT[encounter.kind]}`}>{info.title}</h2>
        <p className="mx-auto mt-2 max-w-lg text-sm italic text-slate-400">{info.text}</p>
      </div>

      {encounter.kind === 'vault' ? (
        <VaultSummary
          party={party}
          escapedIds={encounter.escapedIds}
          lostIds={encounter.lostIds}
          cursedIds={encounter.cursedIds}
          collected={encounter.collected}
          gold={encounter.gold ?? 0}
          onContinue={leave}
        />
      ) : result ? (
        <>
          <p className="anim-fade-up panel mt-6 max-w-lg px-5 py-3 text-center text-sm text-slate-200">{result}</p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            {party.map((h) => (
              <HeroSheet key={h.id} hero={h} />
            ))}
          </div>
          <button type="button" onClick={leave} className="btn-arcane mt-6 px-10 py-3 text-white">
            Continue
          </button>
        </>
      ) : (
        <>
          {encounter.kind === 'spring' && <Spring healPct={encounter.healPct} />}
          {encounter.kind === 'treasure' && <Treasure items={encounter.items} picks={encounter.picks} />}
          {encounter.kind === 'shrine' && <Shrine boons={encounter.boons} />}
          {encounter.kind === 'altar' && <Altar offers={encounter.offers} />}
          {encounter.kind === 'bloodShrine' && (
            <BloodShrine abilities={encounter.abilities} hpPct={encounter.hpPct} maxHpLoss={encounter.maxHpLoss} />
          )}
          {encounter.kind === 'training' && (
            <Training
              rares={encounter.rares}
              itemBuffs={encounter.itemBuffs}
              taxPct={encounter.taxPct}
              claimed={encounter.claimed}
              onLeave={leave}
            />
          )}
          {encounter.kind === 'campfire' && <Campfire restPct={encounter.restPct} sharpen={encounter.sharpen} />}
          {encounter.kind === 'recruit' && <Recruit candidates={encounter.candidates} />}
          {encounter.kind === 'merchant' && (
            <Merchant
              stock={encounter.stock}
              rerollCost={encounter.rerollCost}
              healCost={encounter.healCost}
              healPct={encounter.healPct}
              healed={encounter.healed}
              onLeave={leave}
            />
          )}
          {encounter.kind !== 'training' && encounter.kind !== 'merchant' && (
            <button type="button" onClick={leave} className="mt-3 text-[11px] text-slate-500 hover:text-slate-300">
              Walk away
            </button>
          )}
        </>
      )}
    </div>
  );
}
