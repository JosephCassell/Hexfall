import { useState } from 'react';
import { getAbility } from '../engine/data/abilities';
import { MAX_ABILITY_LEVEL } from '../engine/data/constants';
import { getItem } from '../engine/data/items';
import {
  applyBoon,
  boonLabel,
  CAMPFIRE_INFO,
  canEquip,
  corruptItem,
  drinkSpring,
  ENCOUNTER_INFO,
  equipItem,
  isStarterAbility,
  itemName,
  makePact,
  pactCostLabel,
  payPactCost,
  train,
  trainingCostLabel,
  upgradeRoom,
  type CampfireChoice,
  type TrainingChoice,
} from '../engine/encounters';
import type { BloodPact, Boon, Corruption, Encounter, HeroRunState, ItemInstance, TrainingCost } from '../engine/types';
import { AbilityTooltipContent, LevelStars } from './ui/AbilityTooltip';
import { Tooltip } from './ui/Tooltip';
import { useGame } from '../store/gameStore';
import { AbilityIcon } from './art/AbilityIcon';
import { HeroSheet } from './HeroSheet';
import { ItemChip, ModList, PassiveList, RarityTag } from './ui/ItemChip';

const ACCENT: Record<Encounter['kind'], string> = {
  spring: 'text-sky-200 [text-shadow:0_0_24px_rgba(56,189,248,0.5)]',
  treasure: 'text-amber-100 [text-shadow:0_0_24px_rgba(251,191,36,0.5)]',
  shrine: 'text-emerald-100 [text-shadow:0_0_24px_rgba(52,211,153,0.5)]',
  altar: 'text-fuchsia-200 [text-shadow:0_0_24px_rgba(217,70,239,0.6)]',
  bloodShrine: 'text-rose-200 [text-shadow:0_0_24px_rgba(244,63,94,0.6)]',
  training: 'text-orange-100 [text-shadow:0_0_24px_rgba(251,146,60,0.5)]',
  campfire: 'text-amber-200 [text-shadow:0_0_24px_rgba(245,158,11,0.6)]',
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
        Drink (+{Math.round(healPct * 100)}% HP to everyone)
      </button>
    </>
  );
}

/** Pick a hero (and, if their pack is full, an item to drop) for something they'll receive. */
function useHeroPick() {
  const [heroId, setHeroId] = useState<string | null>(null);
  const [replace, setReplace] = useState<number | undefined>(undefined);
  return {
    heroId,
    replace,
    pick: (id: string) => {
      setHeroId(id);
      setReplace(undefined);
    },
    setReplace,
  };
}

function ReplaceList({ hero, replace, onReplace }: { hero: HeroRunState; replace?: number; onReplace: (i: number) => void }) {
  return (
    <div className="space-y-1">
      {hero.items.map((it, i) => (
        <div key={it.uid} className="flex items-center gap-1">
          <ItemChip item={it} />
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onReplace(i);
            }}
            className={`ml-auto rounded px-1.5 py-0.5 text-[10px] font-semibold ${replace === i ? 'bg-rose-500 text-white' : 'bg-rose-500/15 text-rose-300 hover:bg-rose-500/30'}`}
          >
            Drop
          </button>
        </div>
      ))}
    </div>
  );
}

function Treasure({ items }: { items: ItemInstance[] }) {
  const party = useGame((s) => s.party);
  const take = useGame((s) => s.takeTreasure);
  const [itemIndex, setItemIndex] = useState<number | null>(null);
  const hp = useHeroPick();
  const item = itemIndex !== null ? items[itemIndex] : null;
  const hero = party.find((h) => h.id === hp.heroId) ?? null;
  const full = hero ? !canEquip(hero) : false;
  const ready = item && hero && (!full || hp.replace !== undefined);

  return (
    <>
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
              <ModList mods={it.stats} className="justify-center" />
              <PassiveList passives={def.passives} />
              <p className="text-[11px] italic leading-snug text-slate-400">{def.flavor}</p>
            </Card>
          );
        })}
      </div>
      <Hint>{item ? 'Now choose who carries it.' : 'Choose one item to take.'}</Hint>
      <div className="mt-3 flex flex-wrap justify-center gap-3">
        {party.map((h) => {
          const chosen = h.id === hp.heroId;
          const preview = chosen && item ? equipItem(h, item, canEquip(h) ? undefined : hp.replace) : undefined;
          return (
            <HeroSheet
              key={h.id}
              hero={h}
              active={chosen}
              preview={preview !== h ? preview : undefined}
              onClick={item ? () => hp.pick(h.id) : undefined}
              items={chosen && item && !canEquip(h) ? <ReplaceList hero={h} replace={hp.replace} onReplace={hp.setReplace} /> : undefined}
            >
              {chosen && item && !canEquip(h) && <p className="text-[10px] text-rose-300/80">Pack full: choose an item to drop.</p>}
            </HeroSheet>
          );
        })}
      </div>
      <button
        type="button"
        disabled={!ready}
        onClick={() => itemIndex !== null && hero && take(itemIndex, hero.id, full ? hp.replace : undefined)}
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
                        <ItemChip item={it} compact />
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

function BloodShrine({ pacts }: { pacts: BloodPact[] }) {
  const party = useGame((s) => s.party);
  const pactWith = useGame((s) => s.makePact);
  const [pactIndex, setPactIndex] = useState<number | null>(null);
  const hp = useHeroPick();
  const [upgrades, setUpgrades] = useState<number[]>([]);
  const pact = pactIndex !== null ? pacts[pactIndex] : null;
  const hero = party.find((h) => h.id === hp.heroId) ?? null;
  const choice = { upgrades, replaceIndex: hero && !canEquip(hero) ? hp.replace : undefined };
  const preview = pact && hero ? makePact(hero, pact, choice) : null;
  // Show the price on the hero card even before the upgrades are picked.
  const shown = preview ?? (pact && hero ? payPactCost(hero, pact.cost) : null);
  const max = pact?.reward.kind === 'upgrades' ? Math.min(pact.reward.count, hero ? upgradeRoom(hero) : 0) : 0;

  const choosePact = (i: number) => {
    setPactIndex(i);
    setUpgrades([]);
  };
  const chooseHero = (id: string) => {
    hp.pick(id);
    setUpgrades([]);
  };
  const addUpgrade = (h: HeroRunState, i: number) => {
    const pending = upgrades.filter((x) => x === i).length;
    if (h.abilities[i].level + pending >= MAX_ABILITY_LEVEL || upgrades.length >= max) {
      setUpgrades(upgrades.filter((x) => x !== i));
      return;
    }
    setUpgrades([...upgrades, i]);
  };

  return (
    <>
      <div className="mt-6 flex flex-wrap justify-center gap-4">
        {pacts.map((p, i) => (
          <Card key={i} selected={pactIndex === i} onClick={() => choosePact(i)}>
            <span className="text-rose-300">
              <AbilityIcon icon={p.reward.kind === 'item' ? getItem(p.reward.item.defId).icon : 'star'} size={34} />
            </span>
            <div className="font-display text-base text-rose-100">
              {p.reward.kind === 'item' ? itemName(p.reward.item) : `+${p.reward.count} ability upgrades`}
            </div>
            {p.reward.kind === 'item' && <ModList mods={p.reward.item.stats} className="justify-center" />}
            {p.reward.kind === 'item' && <PassiveList passives={getItem(p.reward.item.defId).passives} />}
            <p className="text-[11px] text-slate-400">
              {p.reward.kind === 'item' ? 'A rare relic.' : 'Spread over one hero’s techniques as you like.'}
            </p>
            <div className="mt-1 rounded border border-rose-500/30 bg-rose-950/40 px-2 py-1 text-[11px] font-semibold text-rose-300">
              Price: {pactCostLabel(p.cost)}
            </div>
          </Card>
        ))}
      </div>
      <Hint>{pact ? 'Who makes the pact? They alone pay the price.' : 'Choose a pact.'}</Hint>
      <div className="mt-3 flex flex-wrap justify-center gap-3">
        {party.map((h) => {
          const chosen = h.id === hp.heroId;
          const full = !canEquip(h);
          let items;
          if (chosen && pact?.reward.kind === 'item' && full) items = <ReplaceList hero={h} replace={hp.replace} onReplace={hp.setReplace} />;
          return (
            <HeroSheet
              key={h.id}
              hero={h}
              active={chosen}
              preview={chosen && shown ? shown : undefined}
              onClick={pact ? () => chooseHero(h.id) : undefined}
              items={items}
            >
              {chosen && pact?.reward.kind === 'item' && full && <p className="text-[10px] text-rose-300/80">Pack full: choose an item to drop.</p>}
              {chosen && pact?.reward.kind === 'upgrades' && (
                <div className="space-y-1">
                  <div className="panel-title">
                    Upgrades ({upgrades.length}/{max})
                  </div>
                  {h.abilities.map((a, i) => {
                    const pending = upgrades.filter((x) => x === i).length;
                    return (
                      <AbilityRow
                        key={a.id}
                        id={a.id}
                        level={a.level}
                        compareLevel={pending > 0 ? a.level + pending : undefined}
                        action={pending > 0 ? `+${pending}` : a.level >= MAX_ABILITY_LEVEL ? 'Max' : '+1'}
                        selected={pending > 0}
                        disabled={a.level >= MAX_ABILITY_LEVEL}
                        onAction={() => addUpgrade(h, i)}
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
        disabled={!preview || pactIndex === null || !hero}
        onClick={() => pactIndex !== null && hero && pactWith(pactIndex, hero.id, choice)}
        className="btn-arcane mt-6 px-10 py-3 text-white"
      >
        {pact && hero ? `${hero.name} makes the pact` : 'Make a pact'}
      </button>
    </>
  );
}

function Training({ rares, taxPct }: { rares: Record<string, string>; taxPct: number }) {
  const party = useGame((s) => s.party);
  const trainHero = useGame((s) => s.trainHero);
  const [heroId, setHeroId] = useState<string | null>(null);
  const [choice, setChoice] = useState<TrainingChoice | null>(null);
  const [cost, setCost] = useState<TrainingCost>('noHeal');
  const hero = party.find((h) => h.id === heroId) ?? null;
  const preview = hero && choice ? train(hero, choice, rares[hero.id], cost, taxPct) : null;
  const same = (a: TrainingChoice | null, b: TrainingChoice) => !!a && a.kind === b.kind && a.index === b.index;
  const toggle = (c: TrainingChoice) => setChoice(same(choice, c) ? null : c);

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
      <Hint>One hero trains: upgrade a technique, or trade a starter technique for a rare one.</Hint>
      <div className="mt-3 flex flex-wrap justify-center gap-3">
        {party.map((h) => {
          const chosen = h.id === heroId;
          const rare = rares[h.id];
          return (
            <HeroSheet
              key={h.id}
              hero={h}
              active={chosen}
              preview={chosen && preview ? preview : undefined}
              onClick={() => {
                if (!chosen) setChoice(null);
                setHeroId(h.id);
              }}
            >
              <div className="space-y-1">
                <div className="panel-title">Techniques</div>
                {h.abilities.map((a, i) => (
                  <div key={a.id} className="space-y-0.5">
                    <AbilityRow
                      id={a.id}
                      level={a.level}
                      compareLevel={chosen && same(choice, { kind: 'upgrade', index: i }) ? a.level + 1 : undefined}
                      action={a.level >= MAX_ABILITY_LEVEL ? 'Max' : 'Upgrade'}
                      disabled={a.level >= MAX_ABILITY_LEVEL}
                      selected={chosen && same(choice, { kind: 'upgrade', index: i })}
                      onAction={() => {
                        setHeroId(h.id);
                        toggle({ kind: 'upgrade', index: i });
                      }}
                    />
                    {rare && isStarterAbility(a.id) && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setHeroId(h.id);
                          toggle({ kind: 'swap', index: i });
                        }}
                        className={`w-full rounded px-1.5 py-0.5 text-left text-[10px] font-semibold ${
                          chosen && same(choice, { kind: 'swap', index: i })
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
            </HeroSheet>
          );
        })}
      </div>
      <button
        type="button"
        disabled={!preview || !hero || !choice}
        onClick={() => hero && choice && trainHero(hero.id, choice, cost)}
        className="btn-arcane mt-6 px-10 py-3 text-white"
      >
        {hero && choice ? `${hero.name} trains (${trainingCostLabel(cost, taxPct).toLowerCase()})` : 'Train'}
      </button>
    </>
  );
}

function Campfire({ restPct, sharpen }: { restPct: number; sharpen: number }) {
  const party = useGame((s) => s.party);
  const choose = useGame((s) => s.campfire);
  const [pick, setPick] = useState<CampfireChoice | null>(null);
  const icons: Record<CampfireChoice, 'heal' | 'sword' | 'eye'> = { rest: 'heal', sharpen: 'sword', scout: 'eye' };
  const after = pick === 'rest' ? drinkSpring(party, restPct) : null;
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
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        {party.map((h, i) => (
          <HeroSheet key={h.id} hero={h} preview={after ? after[i] : undefined} />
        ))}
      </div>
      <button type="button" disabled={!pick} onClick={() => pick && choose(pick)} className="btn-arcane mt-6 px-10 py-3 text-white">
        {pick ? CAMPFIRE_INFO[pick].title : 'Choose one'}
      </button>
    </>
  );
}

export function EncounterScreen() {
  const encounter = useGame((s) => s.encounter);
  const result = useGame((s) => s.encounterResult);
  const party = useGame((s) => s.party);
  const room = useGame((s) => s.room);
  const leave = useGame((s) => s.leaveEncounter);
  if (!encounter) return null;
  const bonus = encounter.kind === 'treasure' && !!encounter.bonus;
  const bossHoard = encounter.kind === 'treasure' && !!encounter.boss;
  const info = bossHoard
    ? { title: 'Boss Relic', text: 'The Colossus crumbles, and in the rubble of its body lie relics of terrible power. Take one.' }
    : bonus
      ? { title: 'Spoils of Battle', text: 'Your victory leaves something worth carrying. One of these is a rare relic.' }
      : ENCOUNTER_INFO[encounter.kind];

  return (
    <div className="scroll-thin flex h-full flex-col items-center overflow-y-auto overflow-x-hidden px-6 py-6">
      <div className="text-center">
        <div className="text-[11px] uppercase tracking-[0.45em] text-slate-400">
          Room {room} · {bossHoard ? 'Act I complete' : bonus ? 'Bonus treasure' : 'Encounter'}
        </div>
        <h2 className={`mt-1 font-display text-4xl tracking-[0.2em] ${ACCENT[encounter.kind]}`}>{info.title}</h2>
        <p className="mx-auto mt-2 max-w-lg text-sm italic text-slate-400">{info.text}</p>
      </div>

      {result ? (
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
          {encounter.kind === 'treasure' && <Treasure items={encounter.items} />}
          {encounter.kind === 'shrine' && <Shrine boons={encounter.boons} />}
          {encounter.kind === 'altar' && <Altar offers={encounter.offers} />}
          {encounter.kind === 'bloodShrine' && <BloodShrine pacts={encounter.pacts} />}
          {encounter.kind === 'training' && <Training rares={encounter.rares} taxPct={encounter.taxPct} />}
          {encounter.kind === 'campfire' && <Campfire restPct={encounter.restPct} sharpen={encounter.sharpen} />}
          <button type="button" onClick={leave} className="mt-3 text-[11px] text-slate-500 hover:text-slate-300">
            Walk away
          </button>
        </>
      )}
    </div>
  );
}
