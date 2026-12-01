import { useState } from 'react';
import { BLESSINGS, stripStartingGear, type BlessingResolutionPick } from '../engine/blessings';
import { getAbility } from '../engine/data/abilities';
import { getHeroClass } from '../engine/data/heroes';
import { getItem } from '../engine/data/items';
import { canReceive, freeSlotFor, giveItem, SLOT_INFO } from '../engine/inventory';
import type { BlessingChoiceOffer, BlessingState, HeroRunState, ItemInstance } from '../engine/types';
import { useGame } from '../store/gameStore';
import { useTips } from '../store/tips';
import { AbilityIcon } from './art/AbilityIcon';
import { HeroSheet } from './HeroSheet';
import { PartyGear } from './PartyGear';
import { AbilityTooltipContent } from './ui/AbilityTooltip';
import { ModList, PassiveList, RarityTag, SlotTag } from './ui/ItemChip';
import { Portrait } from './ui/Portrait';

function RelicCard({
  item,
  selected,
  onClick,
  badge,
}: {
  item: ItemInstance;
  selected?: boolean;
  onClick?: () => void;
  badge?: string;
}) {
  const def = getItem(item.defId);
  return (
    <button
      type="button"
      onClick={onClick}
      className={`panel relative flex w-56 flex-col items-center gap-2 p-4 text-center transition-all ${
        selected
          ? 'border-amber-300 bg-amber-400/10 shadow-[0_0_24px_-6px_rgba(251,191,36,0.8)]'
          : onClick
            ? 'hover:border-violet-400/60 hover:bg-white/[0.04]'
            : 'border-amber-300/35 bg-amber-400/[0.04]'
      }`}
    >
      {badge && (
        <span className="rounded-full border border-amber-300/50 bg-amber-400/15 px-2 py-0.5 text-[10px] font-semibold text-amber-200">
          {badge}
        </span>
      )}
      <span className="text-amber-200">
        <AbilityIcon icon={def.icon} size={34} />
      </span>
      <div className="font-display text-base text-amber-100">{def.name}</div>
      <RarityTag defId={item.defId} />
      <SlotTag defId={item.defId} />
      <ModList mods={item.stats} className="justify-center" />
      <PassiveList passives={def.passives} classId={def.kind === 'bow' ? 'archer' : def.kind === 'dagger' ? 'rogue' : undefined} />
      <p className="text-[11px] italic leading-snug text-slate-400">{def.flavor}</p>
    </button>
  );
}

function ReceiveNote({ hero, item }: { hero: HeroRunState; item: ItemInstance }) {
  const slot = freeSlotFor(hero, item.defId);
  if (slot) return <p className="text-[10px] text-emerald-300/80">Worn in the {SLOT_INFO[slot].name.toLowerCase()} slot.</p>;
  if (canReceive(hero, item.defId)) return <p className="text-[10px] text-sky-300/80">Slot taken: goes into the backpack.</p>;
  return <p className="text-[10px] text-rose-300/80">Backpack is full.</p>;
}

function PickForesight({
  offer,
  party,
  onConfirm,
  onBack,
}: {
  offer: BlessingChoiceOffer;
  party: HeroRunState[];
  onConfirm: (p: BlessingResolutionPick) => void;
  onBack: () => void;
}) {
  const [picked, setPicked] = useState<{ heroId: string; abilityId: string } | null>(null);
  const pickedHero = picked ? party.find((h) => h.id === picked.heroId) : null;

  return (
    <>
      <p className="mt-2 text-sm text-slate-400">Choose one hero to learn 1 of their 3 offered techniques.</p>
      <div className="mt-6 flex flex-wrap items-start justify-center gap-4">
        {party.map((h) => {
          const cls = getHeroClass(h.classId);
          const options = offer.abilityOffers?.[h.id] ?? [];
          const heroPicked = picked?.heroId === h.id;
          return (
            <div
              key={h.id}
              className="panel anim-fade-up flex w-[330px] flex-col gap-3 p-4"
              style={{ borderColor: heroPicked ? `${cls.color}88` : undefined }}
            >
              <div className="flex items-center gap-3">
                <Portrait defId={h.classId} size={44} />
                <div>
                  <div className="font-display text-base text-slate-100">{h.name}</div>
                  <div className="text-[10px] uppercase tracking-widest" style={{ color: cls.color }}>
                    {cls.name}
                  </div>
                </div>
              </div>
              <div className="space-y-2.5">
                {options.map((id) => {
                  const chosen = heroPicked && picked?.abilityId === id;
                  const def = getAbility(id);
                  const rare = def.rarity === 'rare';
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setPicked(chosen ? null : { heroId: h.id, abilityId: id })}
                      className={`relative w-full rounded-lg border p-2.5 text-left transition-all ${
                        chosen
                          ? 'border-amber-300 bg-amber-400/10 shadow-[0_0_24px_-6px_rgba(251,191,36,0.8)]'
                          : rare
                            ? 'border-fuchsia-400/40 bg-fuchsia-500/[0.05] hover:border-fuchsia-300'
                            : 'border-white/10 bg-white/[0.03] hover:border-violet-400/60 hover:bg-white/[0.06]'
                      }`}
                    >
                      <AbilityTooltipContent abilityId={id} />
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
      <div className="mt-6 flex items-center gap-4">
        <button type="button" onClick={onBack} className="rounded-md border border-white/10 px-5 py-2.5 text-xs text-slate-300 hover:bg-white/5">
          Back
        </button>
        <button
          type="button"
          disabled={!picked || !pickedHero}
          onClick={() => picked && onConfirm({ kind: 'foresight', heroId: picked.heroId, abilityId: picked.abilityId })}
          className="btn-arcane px-10 py-3 text-white"
        >
          {picked && pickedHero ? `${pickedHero.name} learns ${getAbility(picked.abilityId).name}` : 'Choose a technique'}
        </button>
      </div>
    </>
  );
}

function PickPerHeroAbility({
  offer,
  party,
  costWarning,
  onConfirm,
  onBack,
}: {
  offer: BlessingChoiceOffer;
  party: HeroRunState[];
  costWarning: string;
  onConfirm: (p: BlessingResolutionPick) => void;
  onBack: () => void;
}) {
  const [picks, setPicks] = useState<Record<string, string>>({});
  const ready = party.every((h) => !!picks[h.id]);

  return (
    <>
      <div className="mt-3 rounded-lg border border-rose-400/40 bg-rose-500/10 px-4 py-2 text-xs font-semibold text-rose-200">
        {costWarning}
      </div>
      <div className="mt-6 flex flex-wrap items-start justify-center gap-4">
        {party.map((h) => {
          const cls = getHeroClass(h.classId);
          const options = offer.abilityOffers?.[h.id] ?? [];
          const chosenId = picks[h.id];
          return (
            <div
              key={h.id}
              className="panel anim-fade-up flex w-[330px] flex-col gap-3 p-4"
              style={{ borderColor: chosenId ? `${cls.color}88` : undefined }}
            >
              <div className="flex items-center gap-3">
                <Portrait defId={h.classId} size={44} />
                <div>
                  <div className="font-display text-base text-slate-100">{h.name}</div>
                  <div className="text-[10px] uppercase tracking-widest" style={{ color: cls.color }}>
                    {cls.name}
                  </div>
                </div>
              </div>
              <div className="space-y-2.5">
                {options.map((id) => {
                  const chosen = chosenId === id;
                  const def = getAbility(id);
                  const legendary = def.rarity === 'legendary';
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setPicks((prev) => ({ ...prev, [h.id]: id }))}
                      className={`relative w-full rounded-lg border p-2.5 text-left transition-all ${
                        chosen
                          ? 'border-amber-300 bg-amber-400/10 shadow-[0_0_24px_-6px_rgba(251,191,36,0.8)]'
                          : legendary
                            ? 'border-amber-300/50 bg-amber-400/[0.06] hover:border-amber-200'
                            : 'border-fuchsia-400/40 bg-fuchsia-500/[0.05] hover:border-fuchsia-300'
                      }`}
                    >
                      <AbilityTooltipContent abilityId={id} />
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
      <div className="mt-6 flex items-center gap-4">
        <button type="button" onClick={onBack} className="rounded-md border border-white/10 px-5 py-2.5 text-xs text-slate-300 hover:bg-white/5">
          Back
        </button>
        <button
          type="button"
          disabled={!ready}
          onClick={() => ready && onConfirm({ kind: 'perHeroAbility', picks })}
          className="btn-arcane px-10 py-3 text-white"
        >
          {ready ? 'Seal Pact' : 'Pick 1 ability per hero'}
        </button>
      </div>
    </>
  );
}

function PickSingleRelic({
  offer,
  party,
  onConfirm,
  onBack,
}: {
  offer: BlessingChoiceOffer;
  party: HeroRunState[];
  onConfirm: (p: BlessingResolutionPick) => void;
  onBack: () => void;
}) {
  const relics = offer.relicOffers ?? [];
  const stripped = stripStartingGear(party);
  const [itemUid, setItemUid] = useState<string | null>(null);
  const [heroId, setHeroId] = useState<string | null>(null);
  const chosenRelic = relics.find((r) => r.uid === itemUid) ?? null;
  const chosenHero = stripped.find((h) => h.id === heroId) ?? null;

  return (
    <>
      <div className="mt-3 rounded-lg border border-rose-400/40 bg-rose-500/10 px-4 py-2 text-xs font-semibold text-rose-200">
        All starting weapons, shields, and gear will be removed from every hero.
      </div>
      <div className="mt-6 flex flex-wrap justify-center gap-4">
        {relics.map((it) => (
          <RelicCard key={it.uid} item={it} selected={itemUid === it.uid} onClick={() => setItemUid(it.uid)} />
        ))}
      </div>
      <p className="mt-5 text-[11px] text-slate-400">
        {chosenRelic ? 'Choose which hero receives the relic.' : 'Select one Boss Relic above.'}
      </p>
      <div className="mt-3 flex flex-wrap justify-center gap-3">
        {stripped.map((h) => {
          const isTarget = h.id === heroId;
          const preview = isTarget && chosenRelic ? giveItem(h, chosenRelic) : undefined;
          return (
            <HeroSheet
              key={h.id}
              hero={h}
              active={isTarget}
              preview={preview}
              onClick={chosenRelic ? () => setHeroId(h.id) : undefined}
            >
              {isTarget && chosenRelic && <ReceiveNote hero={h} item={chosenRelic} />}
            </HeroSheet>
          );
        })}
      </div>
      <div className="mt-6 flex items-center gap-4">
        <button type="button" onClick={onBack} className="rounded-md border border-white/10 px-5 py-2.5 text-xs text-slate-300 hover:bg-white/5">
          Back
        </button>
        <button
          type="button"
          disabled={!chosenRelic || !chosenHero}
          onClick={() => chosenRelic && chosenHero && onConfirm({ kind: 'singleRelic', itemUid: chosenRelic.uid, heroId: chosenHero.id })}
          className="btn-arcane px-10 py-3 text-white"
        >
          {chosenRelic && chosenHero ? `Give ${getItem(chosenRelic.defId).name} to ${chosenHero.name}` : 'Claim Boss Relic'}
        </button>
      </div>
    </>
  );
}

function PickMultiRelic({
  offer,
  party,
  onConfirm,
  onBack,
}: {
  offer: BlessingChoiceOffer;
  party: HeroRunState[];
  onConfirm: (p: BlessingResolutionPick) => void;
  onBack: () => void;
}) {
  const relics = offer.relicOffers ?? [];
  const [heroByUid, setHeroByUid] = useState<Record<string, string>>({});
  const ready = relics.length > 0 && relics.every((r) => !!heroByUid[r.uid]);

  const previewParty = party.map((h) => {
    let next = h;
    for (const r of relics) {
      if (heroByUid[r.uid] === h.id) next = giveItem(next, r);
    }
    return next;
  });

  return (
    <>
      <div className="mt-3 rounded-lg border border-rose-400/40 bg-rose-500/10 px-4 py-2 text-xs font-semibold text-rose-200">
        Every hero begins Rooms 1–6 Weakened (3 turns) and Burn 2 (2 turns).
      </div>
      <div className="mt-6 flex flex-wrap justify-center gap-6">
        {relics.map((it, idx) => {
          const assigned = heroByUid[it.uid];
          return (
            <div key={it.uid} className="flex flex-col items-center gap-3">
              <RelicCard item={it} badge={`Relic ${idx + 1} of ${relics.length}`} />
              <div className="flex flex-wrap justify-center gap-1.5">
                {party.map((h) => {
                  const active = assigned === h.id;
                  const cls = getHeroClass(h.classId);
                  return (
                    <button
                      key={h.id}
                      type="button"
                      onClick={() => setHeroByUid((prev) => ({ ...prev, [it.uid]: h.id }))}
                      className={`rounded-md border px-3 py-1 text-xs font-semibold transition ${
                        active ? 'border-amber-300 bg-amber-400/20 text-amber-100' : 'border-white/10 bg-white/[0.03] text-slate-300 hover:border-white/25'
                      }`}
                      style={active ? { boxShadow: `0 0 12px -4px ${cls.color}` } : undefined}
                    >
                      {h.name}
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        {party.map((h, i) => (
          <HeroSheet key={h.id} hero={h} preview={previewParty[i] !== h ? previewParty[i] : undefined} />
        ))}
      </div>
      <div className="mt-6 flex items-center gap-4">
        <button type="button" onClick={onBack} className="rounded-md border border-white/10 px-5 py-2.5 text-xs text-slate-300 hover:bg-white/5">
          Back
        </button>
        <button
          type="button"
          disabled={!ready}
          onClick={() => ready && onConfirm({ kind: 'multiRelic', heroByUid })}
          className="btn-arcane px-10 py-3 text-white"
        >
          {ready ? 'Claim Both Relics' : 'Assign both relics to heroes'}
        </button>
      </div>
    </>
  );
}

function ChooseStep({ blessingState, party }: { blessingState: BlessingState; party: HeroRunState[] }) {
  const pickBlessing = useGame((s) => s.pickBlessing);
  const declineBlessing = useGame((s) => s.declineBlessing);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [selected, setSelected] = useState<BlessingChoiceOffer['id'] | null>(null);

  return (
    <>
      <div className="mt-6 flex flex-wrap justify-center gap-4">
        {blessingState.choices.map((offer) => {
          const def = BLESSINGS[offer.id];
          const isPact = def.tier === 'pact';
          const isSelected = selected === offer.id;
          return (
            <button
              key={offer.id}
              type="button"
              onMouseEnter={() => setHoveredId(offer.id)}
              onMouseLeave={() => setHoveredId(null)}
              onClick={() => setSelected(offer.id)}
              className={`panel anim-fade-up flex w-72 flex-col items-center gap-3 p-5 text-center transition-all ${
                isSelected
                  ? isPact
                    ? 'border-amber-300 bg-amber-400/10 shadow-[0_0_28px_-6px_rgba(251,191,36,0.75)] -translate-y-1'
                    : 'border-emerald-300 bg-emerald-400/10 shadow-[0_0_28px_-6px_rgba(52,211,153,0.75)] -translate-y-1'
                  : isPact
                    ? 'border-amber-400/30 hover:border-amber-300/70 hover:bg-white/[0.04]'
                    : 'border-emerald-400/30 hover:border-emerald-300/70 hover:bg-white/[0.04]'
              }`}
            >
              <span
                className={`rounded-full border px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-widest ${
                  isPact ? 'border-amber-400/40 bg-amber-500/15 text-amber-200' : 'border-emerald-400/40 bg-emerald-500/15 text-emerald-200'
                }`}
              >
                {isPact ? 'Pact · Risk & Reward' : 'Blessing'}
              </span>
              <span className={isPact ? 'text-amber-200' : 'text-emerald-200'}>
                <AbilityIcon icon={def.icon} size={36} />
              </span>
              <div className="font-display text-xl tracking-wide text-slate-100">{def.name}</div>
              <p className="text-xs leading-relaxed text-emerald-200/90">{def.gain}</p>
              {def.cost && (
                <div className="mt-auto w-full rounded-md border border-rose-500/30 bg-rose-950/35 px-2.5 py-2 text-[11px] leading-snug text-rose-200">
                  <span className="font-semibold uppercase tracking-wider text-rose-300">Cost: </span>
                  {def.cost}
                </div>
              )}
              {def.interactive && (
                <span className="text-[10px] text-slate-400">
                  {hoveredId === offer.id || isSelected ? 'Lets you choose on the next step' : 'Includes a choice'}
                </span>
              )}
            </button>
          );
        })}
      </div>

      <div className="mt-6 flex flex-wrap justify-center gap-3">
        {party.map((h) => (
          <HeroSheet key={h.id} hero={h} />
        ))}
      </div>

      <div className="mt-6 flex flex-col items-center gap-2.5">
        <button
          type="button"
          disabled={!selected}
          onClick={() => selected && pickBlessing(selected)}
          className="btn-arcane px-10 py-3 text-white"
        >
          {selected ? `Accept ${BLESSINGS[selected].name}` : 'Choose a Blessing'}
        </button>
        <button type="button" onClick={declineBlessing} className="text-xs text-slate-500 hover:text-slate-300">
          Decline all blessings &amp; enter Room 1
        </button>
      </div>
    </>
  );
}

export function BlessingScreen() {
  useTips(['blessing']);
  const blessingState = useGame((s) => s.blessingState);
  const party = useGame((s) => s.party);
  const gold = useGame((s) => s.gold);
  const runModifiers = useGame((s) => s.runModifiers);
  const cancelBlessingPick = useGame((s) => s.cancelBlessingPick);
  const confirmBlessingPick = useGame((s) => s.confirmBlessingPick);
  const finishBlessing = useGame((s) => s.finishBlessing);
  const [manageGear, setManageGear] = useState(false);

  if (!blessingState) return null;
  const activeOffer = blessingState.selectedId
    ? blessingState.choices.find((c) => c.id === blessingState.selectedId) ?? null
    : null;
  const activeDef = activeOffer ? BLESSINGS[activeOffer.id] : null;

  return (
    <div className="scroll-thin flex h-full flex-col items-center overflow-y-auto overflow-x-hidden px-6 py-6">
      <div className="text-center">
        <div className="text-[11px] uppercase tracking-[0.45em] text-violet-300/80">Before the First Gate</div>
        <h2 className="mt-1 font-display text-4xl tracking-[0.22em] text-violet-100 [text-shadow:0_0_24px_rgba(167,139,250,0.5)]">
          {blessingState.step === 'choose'
            ? 'Blessings of the Descent'
            : activeDef
              ? activeDef.name
              : 'Blessing Bestowed'}
        </h2>
        {blessingState.step === 'choose' && (
          <p className="mx-auto mt-2 max-w-xl text-sm text-slate-400">
            An altar at the threshold offers three fates before you descend into Room 1. Claim one — or walk past untouched.
          </p>
        )}
      </div>

      {blessingState.step === 'choose' && <ChooseStep blessingState={blessingState} party={party} />}

      {blessingState.step === 'pick' && activeOffer && (
        <>
          {activeOffer.id === 'foresight' && (
            <PickForesight offer={activeOffer} party={party} onConfirm={confirmBlessingPick} onBack={cancelBlessingPick} />
          )}
          {activeOffer.id === 'burn_the_bridges' && (
            <PickPerHeroAbility
              offer={activeOffer}
              party={party}
              costWarning="All Embers of Return will be removed from your party."
              onConfirm={confirmBlessingPick}
              onBack={cancelBlessingPick}
            />
          )}
          {activeOffer.id === 'cramped_pack' && (
            <PickPerHeroAbility
              offer={activeOffer}
              party={party}
              costWarning="Max active abilities will be reduced from 5 to 4 for the entire run."
              onConfirm={confirmBlessingPick}
              onBack={cancelBlessingPick}
            />
          )}
          {activeOffer.id === 'relic_of_the_fallen' && (
            <PickSingleRelic offer={activeOffer} party={party} onConfirm={confirmBlessingPick} onBack={cancelBlessingPick} />
          )}
          {activeOffer.id === 'cursed_arsenal' && (
            <PickMultiRelic offer={activeOffer} party={party} onConfirm={confirmBlessingPick} onBack={cancelBlessingPick} />
          )}
        </>
      )}

      {blessingState.step === 'summary' && (
        <>
          <p className="anim-fade-up panel mt-6 max-w-2xl px-5 py-3 text-center text-sm text-slate-200">
            {blessingState.summaryText}
          </p>
          <div className="mt-5 flex items-center gap-3">
            <span className="panel-title">Your party</span>
            <span className="rounded border border-amber-400/30 bg-amber-500/10 px-2 py-0.5 text-[11px] font-semibold text-amber-200">
              {gold}g
            </span>
            <button
              type="button"
              onClick={() => setManageGear(!manageGear)}
              className="rounded border border-amber-400/40 px-2 py-0.5 text-[11px] font-semibold text-amber-200 hover:bg-amber-500/15"
            >
              {manageGear ? 'Done' : 'Manage gear'}
            </button>
          </div>
          {manageGear ? (
            <div className="mt-3 w-full">
              <PartyGear />
            </div>
          ) : (
            <div className="mt-3 flex flex-wrap justify-center gap-3">
              {party.map((h) => (
                <HeroSheet key={h.id} hero={h} />
              ))}
            </div>
          )}
          <button type="button" onClick={finishBlessing} className="btn-arcane mt-6 px-10 py-3 text-white">
            {runModifiers.trialByFire ? 'Enter Elite Room 1' : 'Enter Room 1'}
          </button>
        </>
      )}
    </div>
  );
}
