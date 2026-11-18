import { getAbility } from '../engine/data/abilities';
import { MAX_ABILITIES } from '../engine/data/constants';
import { getHeroClass } from '../engine/data/heroes';
import { canUpgrade, isChoiceComplete, isKitFull, type DraftChoice } from '../engine/run';
import type { HeroRunState } from '../engine/types';
import { useGame } from '../store/gameStore';
import { AbilityIcon } from './art/AbilityIcon';
import { AbilityTooltipContent, ApPips, LevelStars } from './ui/AbilityTooltip';
import { HpBar } from './ui/Bars';
import { Portrait } from './ui/Portrait';
import { Tooltip } from './ui/Tooltip';

function OfferCard({ abilityId, chosen, onPick }: { abilityId: string; chosen: boolean; onPick: () => void }) {
  const def = getAbility(abilityId);
  const rare = def.rarity === 'rare';
  return (
    <button
      type="button"
      onClick={onPick}
      className={`relative w-full rounded-lg border p-2.5 text-left transition-all ${
        chosen
          ? 'border-amber-300 bg-amber-400/10 shadow-[0_0_24px_-6px_rgba(251,191,36,0.8)]'
          : rare
            ? 'border-fuchsia-400/40 bg-fuchsia-500/[0.05] hover:border-fuchsia-300'
            : 'border-white/10 bg-white/[0.03] hover:border-violet-400/60 hover:bg-white/[0.06]'
      }`}
    >
      {rare && <div className="anim-shimmer pointer-events-none absolute inset-0 rounded-lg" />}
      <AbilityTooltipContent abilityId={abilityId} />
      {chosen && <div className="absolute right-2 top-2 font-display text-[10px] tracking-widest text-amber-300">CHOSEN</div>}
    </button>
  );
}

function HeroDraft({ hero, options }: { hero: HeroRunState; options: string[] }) {
  const choice = useGame((s) => s.draftChoices[hero.id]);
  const setChoice = useGame((s) => s.setDraftChoice);
  const cls = getHeroClass(hero.classId);
  const full = isKitFull(hero);
  const set = (c: DraftChoice | undefined) => setChoice(hero.id, c);
  const learning = choice?.kind === 'learn' ? choice : null;
  const complete = isChoiceComplete(hero, choice);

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
          Current kit ({hero.abilities.length}/{MAX_ABILITIES})
        </div>
        <div className="space-y-1">
          {hero.abilities.map((a, i) => {
            const def = getAbility(a.id);
            const upgradeChosen = choice?.kind === 'upgrade' && choice.abilityIndex === i;
            const replaceChosen = learning?.replaceIndex === i;
            return (
              <div
                key={`${a.id}-${i}`}
                className={`flex items-center gap-2 rounded-md border px-2 py-1 ${
                  replaceChosen ? 'border-rose-400/60 bg-rose-500/10' : upgradeChosen ? 'border-emerald-400/60 bg-emerald-500/10' : 'border-white/5 bg-black/20'
                }`}
              >
                <Tooltip
                  content={<AbilityTooltipContent abilityId={a.id} level={a.level} compareLevel={canUpgrade(hero, i) ? a.level + 1 : undefined} />}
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
                  <ApPips cost={def.apCost} />
                </Tooltip>
                {full && learning && (
                  <button
                    type="button"
                    onClick={() => set({ ...learning, replaceIndex: i })}
                    className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${replaceChosen ? 'bg-rose-500 text-white' : 'bg-rose-500/15 text-rose-300 hover:bg-rose-500/30'}`}
                  >
                    Replace
                  </button>
                )}
                {full && !learning && canUpgrade(hero, i) && (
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
        {full && (
          <p className="mt-1.5 text-[10px] leading-snug text-slate-500">
            Kit full: upgrade an ability (hover to compare), or pick a new one below and choose which to replace.
          </p>
        )}
      </div>

      <div>
        <div className="panel-title mb-1.5">New abilities</div>
        <div className="space-y-2">
          {options.map((id) => (
            <OfferCard
              key={id}
              abilityId={id}
              chosen={learning?.abilityId === id}
              onPick={() => set(learning?.abilityId === id ? undefined : { kind: 'learn', abilityId: id })}
            />
          ))}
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
  const party = useGame((s) => s.party);
  const offers = useGame((s) => s.draftOffers);
  const choices = useGame((s) => s.draftChoices);
  const room = useGame((s) => s.room);
  const confirm = useGame((s) => s.confirmDraft);
  const ready = offers.every((o) => {
    const hero = party.find((h) => h.id === o.heroId);
    return hero && isChoiceComplete(hero, choices[o.heroId]);
  });
  const recovering = party.filter((h) => h.fellLastRoom);
  const bossDown = useGame((s) => !!s.combat?.units.some((u) => u.boss));

  return (
    <div className="scroll-thin flex h-full flex-col items-center overflow-y-auto overflow-x-hidden px-6 py-6">
      <div className="text-center">
        <div className="text-[11px] uppercase tracking-[0.45em] text-amber-300/80">{bossDown ? `Room ${room} · Boss defeated` : `Room ${room} cleared`}</div>
        <h2 className="mt-1 font-display text-4xl tracking-[0.25em] text-amber-100 [text-shadow:0_0_24px_rgba(251,191,36,0.5)]">
          {bossDown ? 'Act I Complete' : 'Spoils of Battle'}
        </h2>
        <p className="mt-2 text-sm text-slate-400">
          {bossDown
            ? 'The whole party is restored to full health. Each hero may learn a rare technique — and a boss relic awaits.'
            : 'Survivors recover 20% HP. Each surviving hero may learn one new technique.'}
          {room + 1 === 5 || room + 1 === 10 ? <span className="ml-1 font-semibold text-rose-300">A boss awaits in the next room.</span> : null}
        </p>
      </div>

      <div className="mt-6 flex flex-wrap items-start justify-center gap-4">
        {offers.map((o) => {
          const hero = party.find((h) => h.id === o.heroId);
          return hero ? <HeroDraft key={o.heroId} hero={hero} options={o.options} /> : null;
        })}
        {recovering.map((h) => (
          <div key={h.id} className="panel flex w-[240px] flex-col items-center gap-2 p-4 text-center opacity-80">
            <Portrait defId={h.classId} size={52} dim />
            <div className="font-display text-sm text-slate-300">{h.name}</div>
            <p className="text-[11px] text-slate-500">Fell in battle. Revived at {h.hp} HP, but too weak to learn anything this time.</p>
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
