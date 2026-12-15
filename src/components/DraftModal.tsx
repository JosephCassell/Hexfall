import { useState } from 'react';
import { getAbility } from '../engine/data/abilities';
import { MAX_ABILITIES, MAX_PASSIVES, POST_ROOM_HEAL_PCT } from '../engine/data/constants';
import { isBossRoom } from '../engine/data/rooms';
import { kitCount, isPassiveAbility } from '../engine/kit';
import { getHeroClass } from '../engine/data/heroes';
import { canReplaceWith, canUpgrade, isChoiceComplete, isKitFull, LOCKED_SLOT, promotablePrimaryIndices, promotableTargetIndex, type DraftChoice } from '../engine/run';
import type { HeroRunState } from '../engine/types';
import { useGame } from '../store/gameStore';
import { useTips } from '../store/tips';
import { AbilityIcon } from './art/AbilityIcon';
import { AbilityTooltipContent, ApPips, LevelStars } from './ui/AbilityTooltip';
import { PartyGear } from './PartyGear';
import { HpBar } from './ui/Bars';
import { Portrait } from './ui/Portrait';
import { Tooltip } from './ui/Tooltip';

function OfferCard({
  abilityId,
  level = 1,
  classId,
  chosen,
  onPick,
}: {
  abilityId: string;
  level?: number;
  classId?: string;
  chosen: boolean;
  onPick: () => void;
}) {
  const def = getAbility(abilityId);
  const legendary = def.rarity === 'legendary';
  const rare = def.rarity === 'rare' || legendary;
  return (
    <button
      type="button"
      onClick={onPick}
      className={`relative w-full rounded-lg border p-2.5 text-left transition-all ${
        chosen
          ? 'border-amber-300 bg-amber-400/10 shadow-[0_0_24px_-6px_rgba(251,191,36,0.8)]'
          : legendary
            ? 'border-amber-300/60 bg-amber-400/[0.07] shadow-[0_0_18px_-8px_rgba(251,191,36,0.9)] hover:border-amber-200'
            : rare
            ? 'border-fuchsia-400/40 bg-fuchsia-500/[0.05] hover:border-fuchsia-300'
            : level > 1
              ? 'border-emerald-400/45 bg-emerald-500/[0.05] hover:border-emerald-300'
              : 'border-white/10 bg-white/[0.03] hover:border-violet-400/60 hover:bg-white/[0.06]'
      }`}
    >
      {rare && <div className="anim-shimmer pointer-events-none absolute inset-0 rounded-lg" />}
      {level > 1 && !chosen && (
        <div className="pointer-events-none absolute -top-2 right-2 rounded-full border border-emerald-300/70 bg-slate-950 px-2 py-px font-display text-[9px] leading-tight tracking-wider text-emerald-300">
          LV {level}
        </div>
      )}
      <AbilityTooltipContent abilityId={abilityId} level={level} classId={classId} />
      {chosen && (
        <div className="pointer-events-none absolute -top-2.5 left-1/2 -translate-x-1/2 rounded-full border border-amber-300 bg-slate-950 px-2 py-px font-display text-[10px] leading-tight tracking-widest text-amber-300 shadow-[0_0_10px_-2px_rgba(251,191,36,0.7)]">
          CHOSEN
        </div>
      )}
    </button>
  );
}

/** Boss victories: raise one legendary technique the hero already knew, on top of the draft pick. */
function LegendaryUpgrade({ hero, options }: { hero: HeroRunState; options: string[] }) {
  const chosen = useGame((s) => s.legendaryChoices[hero.id]);
  const setChosen = useGame((s) => s.setLegendaryChoice);
  return (
    <div className="rounded-lg border border-amber-300/50 bg-amber-400/[0.06] p-2.5 shadow-[0_0_18px_-8px_rgba(251,191,36,0.9)]">
      <div className="panel-title mb-1.5 text-amber-200">Legendary upgrade</div>
      <div className="space-y-1">
        {options.map((id) => {
          const a = hero.abilities.find((x) => x.id === id);
          if (!a) return null;
          const def = getAbility(id);
          const on = chosen === id;
          return (
            <div
              key={id}
              className={`flex items-center gap-2 rounded-md border px-2 py-1 ${on ? 'border-amber-300/70 bg-amber-400/15' : 'border-white/5 bg-black/20'}`}
            >
              <Tooltip
                content={<AbilityTooltipContent abilityId={id} level={a.level} compareLevel={a.level + 1} classId={hero.classId} />}
                width="w-72"
                className="flex min-w-0 flex-1 items-center gap-2"
              >
                <span className="text-amber-200">
                  <AbilityIcon icon={def.icon} size={16} />
                </span>
                <span className="truncate text-[11px] text-slate-200">{def.name}</span>
                <span className="text-[9px]">
                  <LevelStars level={a.level} />
                </span>
              </Tooltip>
              <button
                type="button"
                onClick={() => setChosen(hero.id, on ? undefined : id)}
                className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${on ? 'bg-amber-400 text-slate-900' : 'bg-amber-400/15 text-amber-200 hover:bg-amber-400/30'}`}
              >
                Lv {a.level + 1}
              </button>
            </div>
          );
        })}
      </div>
      <p className="mt-1.5 text-[10px] leading-snug text-slate-500">
        A free bonus for felling the boss — legendary techniques only grow this way. Hover to compare.
      </p>
    </div>
  );
}

function HeroDraft({
  hero,
  options,
  optionLevels,
  legendaryUpgrades,
  allowUpgrades = false,
  maxAbilities,
}: {
  hero: HeroRunState;
  options: string[];
  optionLevels?: Record<string, number>;
  legendaryUpgrades?: string[];
  allowUpgrades?: boolean;
  maxAbilities: number;
}) {
  const choice = useGame((s) => s.draftChoices[hero.id]);
  const legendaryChoice = useGame((s) => s.legendaryChoices[hero.id]);
  const setChoice = useGame((s) => s.setDraftChoice);
  const cls = getHeroClass(hero.classId);
  const set = (c: DraftChoice | undefined) => setChoice(hero.id, c);
  const learning = choice?.kind === 'learn' ? choice : null;
  // Full for the kind being learned (actives and passives have separate caps); without a pick, the actives.
  const full = isKitFull(hero, learning?.abilityId, maxAbilities);
  const complete = isChoiceComplete(hero, choice, maxAbilities);
  const promotable = promotablePrimaryIndices(hero);
  const canPromote = full && !!learning && !isPassiveAbility(learning.abilityId) && promotable.length > 0;
  const promoteTargetIndex = learning?.promoteIndex !== undefined ? promotableTargetIndex(hero, learning.promoteIndex) : -1;
  const replaceTarget = learning ? hero.abilities.find((a) => getAbility(learning.abilityId).replaces?.includes(a.id)) : undefined;

  return (
    <div className="panel anim-fade-up flex w-[340px] flex-col gap-3 p-4" style={{ borderColor: complete ? `${cls.color}88` : undefined }}>
      <div className="flex items-center gap-3">
        <Portrait defId={hero.classId} size={52} />
        <div className="flex-1">
          <div className="font-display text-base text-slate-100">{hero.name}</div>
          <div className="text-[10px] uppercase tracking-widest" style={{ color: cls.color }}>
            {cls.name}
          </div>
          <HpBar hp={hero.hp} maxHp={hero.maxHp} className="mt-1" />
        </div>
      </div>

      <div>
        <div className="panel-title mb-1.5">
          Current kit ({kitCount(hero.abilities, false)}/{maxAbilities} abilities · {kitCount(hero.abilities, true)}/{MAX_PASSIVES} passives)
        </div>
        <div className="space-y-1">
          {hero.abilities.map((a, i) => {
            const def = getAbility(a.id);
            const upgradeChosen = choice?.kind === 'upgrade' && choice.abilityIndex === i;
            const replaceChosen = learning?.replaceIndex === i;
            const promoteChosen = learning?.promoteIndex === i;
            const primaryReplacedByPromote = i === promoteTargetIndex;
            const replacesThis = !!learning && !!getAbility(learning.abilityId).replaces?.includes(a.id);
            const canDirectReplace = !!learning && a.id !== legendaryChoice && (full || i === LOCKED_SLOT || replacesThis) && canReplaceWith(hero, i, learning.abilityId);
            const canPromoteSlot = canPromote && promotable.includes(i) && a.id !== legendaryChoice;
            return (
              <div
                key={`${a.id}-${i}`}
                className={`flex items-center gap-2 rounded-md border px-2 py-1 ${
                  replaceChosen || primaryReplacedByPromote
                    ? 'border-rose-400/60 bg-rose-500/10'
                    : promoteChosen
                      ? 'border-amber-400/60 bg-amber-500/10'
                      : upgradeChosen
                        ? 'border-emerald-400/60 bg-emerald-500/10'
                        : 'border-white/5 bg-black/20'
                }`}
              >
                <Tooltip
                  content={<AbilityTooltipContent abilityId={a.id} level={a.level} compareLevel={allowUpgrades && canUpgrade(hero, i) ? a.level + 1 : undefined} classId={hero.classId} />}
                  width="w-72"
                  className="flex min-w-0 flex-1 items-center gap-2"
                >
                  <span className="text-violet-200">
                    <AbilityIcon icon={def.icon} size={16} />
                  </span>
                  <span className="truncate text-[11px] text-slate-200">{def.name}</span>
                  <span className="text-[9px]">
                    <LevelStars level={a.level} />
                  </span>
                  {!def.passive && <ApPips cost={def.apCost} />}
                </Tooltip>
                {full && learning && i === LOCKED_SLOT && !canDirectReplace && !primaryReplacedByPromote && (
                  <span title="A hero's first ability is their signature: it can never be replaced." className="text-[10px] text-slate-500">
                    Locked
                  </span>
                )}
                {canDirectReplace && (
                  <button
                    type="button"
                    onClick={() => set({ ...learning, promoteIndex: undefined, replaceIndex: replaceChosen && !full ? undefined : i })}
                    title={i === LOCKED_SLOT || replacesThis ? `Replace ${def.name} as your basic & Guard attack` : undefined}
                    className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${replaceChosen ? 'bg-rose-500 text-white' : 'bg-rose-500/15 text-rose-300 hover:bg-rose-500/30'}`}
                  >
                    {replaceChosen ? 'Replacing' : 'Replace'}
                  </button>
                )}
                {canPromoteSlot && (() => {
                  const targetIdx = promotableTargetIndex(hero, i);
                  const targetName = targetIdx >= 0 ? getAbility(hero.abilities[targetIdx].id).name : '';
                  return (
                    <button
                      type="button"
                      onClick={() => set({ ...learning, replaceIndex: undefined, promoteIndex: promoteChosen ? undefined : i })}
                      title={`Move ${def.name} into slot ${targetIdx + 1} (replacing ${targetName} and freeing this slot for the new ability)`}
                      className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${promoteChosen ? 'bg-amber-400 text-slate-950' : 'bg-amber-400/15 text-amber-300 hover:bg-amber-400/30'}`}
                    >
                      {promoteChosen ? `→ Slot ${targetIdx + 1}` : `Replace ${targetName}`}
                    </button>
                  );
                })()}
                {!learning && allowUpgrades && canUpgrade(hero, i) && (
                  <button
                    type="button"
                    onClick={() => set(upgradeChosen ? undefined : { kind: 'upgrade', abilityIndex: i })}
                    className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${upgradeChosen ? 'bg-emerald-500 text-white' : 'bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/30'}`}
                  >
                    Lv {a.level + 1}
                  </button>
                )}
              </div>
            );
          })}
        </div>
        <p className="mt-1.5 text-[10px] leading-snug text-slate-500">
          {learning && !full && replaceTarget
            ? `Learning ${getAbility(learning.abilityId).name}: adding to a new slot, or click Replace on ${getAbility(replaceTarget.id).name} to make it your basic & Guard attack.`
            : allowUpgrades
              ? full
                ? 'Kit full: upgrade an ability (hover to compare), or pick a new one below and choose which to replace.'
                : 'Upgrade an ability you know (hover to compare), or learn a new one below.'
              : full
                ? 'Kit full: pick a new ability below and choose which to replace. Upgrades are only offered after a boss.'
                : 'Learn a new ability below. Upgrades are only offered after a boss.'}
        </p>
      </div>

      {legendaryUpgrades && legendaryUpgrades.length > 0 && <LegendaryUpgrade hero={hero} options={legendaryUpgrades} />}

      <div>
        <div className="panel-title mb-1.5">New abilities</div>
        <div className="space-y-3 pt-1.5">
          {options.map((id) => {
            const lvl = optionLevels?.[id] ?? 1;
            return (
              <OfferCard
                key={id}
                abilityId={id}
                level={lvl}
                classId={hero.classId}
                chosen={learning?.abilityId === id}
                onPick={() => set(learning?.abilityId === id ? undefined : { kind: 'learn', abilityId: id, ...(lvl > 1 ? { level: lvl } : {}) })}
              />
            );
          })}
          {options.length === 0 && <p className="text-[11px] text-slate-500">This hero has learned everything on offer.</p>}
        </div>
      </div>

      <button
        type="button"
        onClick={() => set(choice?.kind === 'skip' ? undefined : { kind: 'skip' })}
        className={`text-[11px] ${choice?.kind === 'skip' ? 'text-amber-300' : 'text-slate-500 hover:text-slate-300'}`}
      >
        {choice?.kind === 'skip' ? '✓ Skipping this draft' : 'Skip this draft'}
      </button>
    </div>
  );
}

export function DraftModal() {
  useTips(['draft']);
  const party = useGame((s) => s.party);
  const offers = useGame((s) => s.draftOffers);
  const choices = useGame((s) => s.draftChoices);
  const room = useGame((s) => s.room);
  const confirm = useGame((s) => s.confirmDraft);
  const maxAbilities = useGame((s) => s.runModifiers.maxAbilities ?? MAX_ABILITIES);
  const healMult = useGame((s) => s.runModifiers.postRoomHealMult ?? 1);
  const healPct = Math.round(POST_ROOM_HEAL_PCT * healMult * 100);
  const ready = offers.every((o) => {
    const hero = party.find((h) => h.id === o.heroId);
    return hero && isChoiceComplete(hero, choices[o.heroId], maxAbilities);
  });
  // Revived by their Ember of Return this fight, or still dead (no Ember left: a campfire or merchant must raise them).
  const recovering = party.filter((h) => h.fellLastRoom || !h.alive);
  const bossDown = useGame((s) => !!s.combat?.units.some((u) => u.boss));
  const [tab, setTab] = useState<'draft' | 'gear'>('draft');

  return (
    <div className="scroll-thin flex h-full flex-col items-center overflow-y-auto overflow-x-hidden px-6 py-6">
      <div className="text-center">
        <div className="text-[11px] uppercase tracking-[0.45em] text-amber-300/80">{bossDown ? `Room ${room} · Boss defeated` : `Room ${room} cleared`}</div>
        <h2 className="mt-1 font-display text-4xl tracking-[0.25em] text-amber-100 [text-shadow:0_0_24px_rgba(251,191,36,0.5)]">
          {bossDown ? (room <= 10 ? 'Act I Complete' : 'Act II Complete') : 'Spoils of Battle'}
        </h2>
        <p className="mt-2 text-sm text-slate-400">
          {bossDown
            ? 'Survivors are restored to full health and fallen heroes revive at 50% HP. Each hero chooses one of three legendary techniques, may upgrade an ability — and a boss relic awaits.'
            : `Survivors recover ${healPct}% HP. Each surviving hero may learn one new technique.`}
          {isBossRoom(room + 1) ? <span className="ml-1 font-semibold text-rose-300">A boss awaits in the next room.</span> : null}
        </p>
      </div>

      <div className="mt-4 flex overflow-hidden rounded-md border border-white/10">
        {(['draft', 'gear'] as const).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTab(t)}
            className={`px-5 py-1.5 text-[12px] font-semibold tracking-wider ${tab === t ? 'bg-violet-500/80 text-white' : 'bg-black/30 text-slate-400 hover:text-slate-200'}`}
          >
            {t === 'draft' ? 'Techniques' : 'Gear'}
          </button>
        ))}
      </div>

      {tab === 'gear' && (
        <div className="mt-4 w-full">
          <PartyGear />
        </div>
      )}

      <div className={`mt-6 flex-wrap items-start justify-center gap-4 ${tab === 'draft' ? 'flex' : 'hidden'}`}>
        {offers.map((o) => {
          const hero = party.find((h) => h.id === o.heroId);
          return hero ? (
            <HeroDraft
              key={o.heroId}
              hero={hero}
              options={o.options}
              optionLevels={o.optionLevels}
              legendaryUpgrades={o.legendaryUpgrades}
              allowUpgrades={o.allowUpgrades}
              maxAbilities={maxAbilities}
            />
          ) : null;
        })}
        {recovering.map((h) => (
          <div key={h.id} className="panel flex w-[240px] flex-col items-center gap-2 p-4 text-center opacity-80">
            <Portrait defId={h.classId} size={52} dim />
            <div className="font-display text-sm text-slate-300">{h.name}</div>
            <p className="text-[11px] text-slate-500">
              {h.alive
                ? `Fell in battle. Their Ember of Return flares and burns out: revived at ${h.hp} HP, but too weak to learn anything this time.`
                : 'Fallen, with no Ember of Return left. Dead until a campfire rest or the merchant’s healer revives them.'}
            </p>
          </div>
        ))}
      </div>

      <button type="button" disabled={!ready} onClick={confirm} className="btn-arcane mt-6 px-10 py-3 text-white">
        Onward
      </button>
      {!ready && <p className="mt-2 text-[11px] text-slate-500">Make a choice for every hero (or skip).</p>}
    </div>
  );
}
