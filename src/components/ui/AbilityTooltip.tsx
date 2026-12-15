import { abilityForClass, getAbility, universalCostNote } from '../../engine/data/abilities';
import { getStance } from '../../engine/data/stances';
import { cooldownLabel, DAMAGE_TYPE_INFO, describeAbilityCard, ELEMENT_INFO } from '../../engine/describe';
import { abilityDamageType } from '../../engine/formulas';
import type { StanceId } from '../../engine/types';
import { AbilityIcon } from '../art/AbilityIcon';
import { RichTermText, Term, TermBadge, type TermId } from './GameTerms';

export function ApPips({ cost, className = '' }: { cost: number; className?: string }) {
  if (cost <= 0) return null;
  return (
    <span className={`inline-flex gap-0.5 ${className}`} title={`${cost} AP`}>
      {Array.from({ length: cost }, (_, i) => (
        <span key={i} className="h-2 w-2 rotate-45 rounded-[1px] bg-amber-300 shadow-[0_0_6px_rgba(252,211,77,0.8)]" />
      ))}
    </span>
  );
}

export function ManaPips({ cost, className = '' }: { cost: number; className?: string }) {
  if (cost <= 0) return null;
  return (
    <span className={`inline-flex gap-0.5 ${className}`} title={`${cost} mana`}>
      {Array.from({ length: cost }, (_, i) => (
        <span key={i} className="h-2 w-2 rounded-full bg-sky-400 shadow-[0_0_6px_rgba(56,189,248,0.9)]" />
      ))}
    </span>
  );
}

export function MalicePips({ cost, className = '' }: { cost: number; className?: string }) {
  if (cost <= 0) return null;
  return (
    <span className={`inline-flex gap-0.5 ${className}`} title={`${cost} Malice`}>
      {Array.from({ length: cost }, (_, i) => (
        <span key={i} className="h-2 w-2 rotate-45 rounded-[2px] bg-rose-400 shadow-[0_0_6px_rgba(251,113,133,0.9)]" />
      ))}
    </span>
  );
}

export function ZealPips({ cost, variable = false, className = '' }: { cost: number; variable?: boolean; className?: string }) {
  if (cost <= 0 && !variable) return null;
  return (
    <span
      className={`inline-flex items-center gap-0.5 ${className}`}
      title={variable ? (cost > 0 ? `${cost}+ Zeal (infuse)` : 'Infuse any Zeal on cast') : `${cost} Zeal`}
    >
      {cost > 0 ? (
        <>
          {Array.from({ length: cost }, (_, i) => (
            <span key={i} className="text-[10px] leading-none text-purple-400 drop-shadow-[0_0_5px_rgba(192,132,252,0.9)]">
              ✦
            </span>
          ))}
          {variable && <span className="text-[9px] font-bold leading-none text-purple-300">+</span>}
        </>
      ) : (
        <span className="rounded bg-purple-500/20 px-1 py-0.5 text-[8px] font-bold leading-none text-purple-300">+✦</span>
      )}
    </span>
  );
}

export function PrepBadge({ cost }: { cost: number }) {
  if (cost <= 0) return null;
  return (
    <span
      className="rounded bg-emerald-500/20 px-1 py-0.5 text-[8px] font-bold uppercase tracking-wider text-emerald-300"
      title={`Costs ${cost} Prep`}
    >
      {cost > 1 ? `${cost} Prep` : 'Prep'}
    </span>
  );
}

export function HpCostBadge({ cost }: { cost: number }) {
  if (cost <= 0) return null;
  return (
    <span
      className="rounded border border-rose-400/40 bg-rose-500/20 px-1 py-0.5 text-[8px] font-bold leading-none tracking-wider text-rose-200"
      title={`Costs ${cost} HP`}
    >
      -{cost} HP
    </span>
  );
}

export function StanceBadge({ stance, variable = false, compact = false }: { stance?: StanceId; variable?: boolean; compact?: boolean }) {
  if (variable) {
    return (
      <span
        className="rounded border border-sky-400/50 bg-sky-500/15 px-1 py-0.5 text-[8px] font-bold uppercase leading-none tracking-wider text-sky-200"
        title="Choose any other stance to shift into on cast"
      >
        {compact ? '⇄ST' : '→Choice'}
      </span>
    );
  }
  if (!stance) return null;
  const st = getStance(stance);
  return (
    <span
      className="rounded border px-1 py-0.5 text-[8px] font-bold uppercase leading-none tracking-wider"
      style={{ borderColor: `${st.color}88`, backgroundColor: `${st.color}22`, color: st.color }}
      title={`Shifts into ${st.name} (${st.summary})`}
    >
      {compact ? st.short : `→${st.name}`}
    </span>
  );
}

export function LevelStars({ level }: { level: number }) {
  return (
    <span className={`font-semibold normal-case tracking-wider ${level > 1 ? 'text-amber-300' : 'text-slate-400'}`}>
      Lv {level}
    </span>
  );
}

const RARITY_STYLE = {
  starter: 'text-slate-400',
  common: 'text-sky-300',
  rare: 'text-fuchsia-300',
  legendary: 'text-amber-300',
} as const;

export function AbilityTooltipContent({
  abilityId,
  level = 1,
  compareLevel,
  classId,
  spell,
}: {
  abilityId: string;
  level?: number;
  compareLevel?: number;
  /** Live spell costs include the current caster's focus passives. */
  spell?: { allAp: boolean; ap: number; mana: number } | null;
  /** The hero who'd cast it: universal techniques show that class's cost. */
  classId?: string;
}) {
  const def = abilityForClass(getAbility(abilityId), classId);
  const d = describeAbilityCard(abilityId, level);
  const next = compareLevel !== undefined ? describeAbilityCard(abilityId, compareLevel) : null;
  const stanceEffect = def.effects.find((e): e is { type: 'stance'; stance: StanceId } => e.type === 'stance');
  const dmgType = abilityDamageType(def);
  const tags = spell && !spell.allAp ? d.tags.filter(tag => tag !== 'spellFocus') : d.tags;
  return (
    <div className="space-y-2 text-xs text-slate-300">
      <div className="flex items-start gap-2">
        <div className="rounded-md border border-violet-400/40 bg-violet-950/60 p-1 text-violet-200">
          <AbilityIcon icon={def.icon} size={22} />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2">
            <span className="font-display text-sm tracking-wide text-slate-100">{d.name}</span>
            <span className="flex items-center gap-1.5">
              <StanceBadge stance={def.variableStance ? undefined : stanceEffect?.stance} variable={def.variableStance} />
              {spell && def.spendsAllMana ? (
                <span className="whitespace-nowrap text-[9px] text-sky-200">All Mana</span>
              ) : <ManaPips cost={def.manaCost} />}
              <MalicePips cost={def.maliceCost ?? 0} />
              <ZealPips cost={def.zealCost ?? 0} variable={def.variableZeal} />
              <PrepBadge cost={def.prepCost ?? 0} />
              <HpCostBadge cost={def.hpCost ?? 0} />
              {spell?.allAp ? (
                <span className="whitespace-nowrap text-[9px] text-amber-200">All AP</span>
              ) : !def.passive && <ApPips cost={d.apCost} />}
            </span>
          </div>
          <div className="flex items-center gap-2 text-[10px] uppercase tracking-wider">
            <span className={RARITY_STYLE[def.rarity]}>
              {def.owner === 'universal' ? (
                <>
                  <Term id="universal">Universal</Term> · Rare
                </>
              ) : def.owner === 'blood' ? (
                <span className="text-rose-300">Blood · Rare</span>
              ) : def.passive ? (
                `${def.rarity} · passive`
              ) : (
                def.rarity
              )}
            </span>
            <LevelStars level={level} />
          </div>
        </div>
      </div>
      {!def.passive && (
        <div className="grid grid-cols-2 gap-x-3 gap-y-0.5 rounded-md bg-white/[0.03] px-2 py-1.5 text-[11px]">
          <span className="text-slate-500">Range</span>
          <span className="text-right text-slate-200">
            {d.range}
            {d.los && (
              <>
                {' · '}
                <Term id="los">LoS</Term>
              </>
            )}
          </span>
          <span className="text-slate-500">Target</span>
          <span className="text-right text-slate-200">{d.target}</span>
          <span className="text-slate-500">Area</span>
          <span className="text-right text-slate-200">{d.area}</span>
          {def.manaCost > 0 && (
            <>
              <span className="text-slate-500">
                <Term id="mana">Mana</Term>
              </span>
              <span className="text-right text-sky-300">{def.spendsAllMana ? `All (min ${def.manaCost})` : def.manaCost}</span>
            </>
          )}
          {(def.maliceCost ?? 0) > 0 && (
            <>
              <span className="text-slate-500">
                <Term id="malice">Malice</Term>
              </span>
              <span className="text-right text-rose-300">{def.spendsAllMalice ? `All (min ${def.maliceCost})` : def.maliceCost}</span>
            </>
          )}
          {((def.zealCost ?? 0) > 0 || def.variableZeal) && (
            <>
              <span className="text-slate-500">
                <Term id="zeal">Zeal</Term>
              </span>
              <span className="text-right text-purple-300">
                {def.spendsAllZeal ? `All (min ${def.zealCost ?? 1})` : def.variableZeal ? `${def.zealCost ?? 0}–All (infuse)` : def.zealCost}
              </span>
            </>
          )}
          {(def.prepCost ?? 0) > 0 && (
            <>
              <span className="text-slate-500">
                <Term id="prep">Prep</Term>
              </span>
              <span className="text-right text-emerald-300">{def.prepCost}</span>
            </>
          )}
          {(def.hpCost ?? 0) > 0 && (
            <>
              <span className="text-slate-500">HP Cost</span>
              <span className="text-right font-semibold text-rose-300">{def.hpCost} HP</span>
            </>
          )}
          {def.requiresStance && (
            <>
              <span className="text-slate-500">Only in</span>
              <span className="text-right">
                <Term id={def.requiresStance}>{getStance(def.requiresStance).name}</Term> stance
              </span>
            </>
          )}
          {(stanceEffect || def.variableStance) && (
            <>
              <span className="text-slate-500">Stance</span>
              <span className="text-right text-sky-200">
                {def.variableStance ? (
                  'Choice (any other)'
                ) : (
                  <Term id={stanceEffect!.stance}>{getStance(stanceEffect!.stance).name}</Term>
                )}
              </span>
            </>
          )}
          <span className="text-slate-500">Cooldown</span>
          <span className="text-right text-slate-200">{cooldownLabel(d.cooldown)}</span>
          {def.effects.some((e) => e.type === 'damage') && (
            <>
              <span className="text-slate-500">Damage</span>
              <span className="text-right">
                <Term id={dmgType}>{DAMAGE_TYPE_INFO[dmgType].name}</Term>
              </span>
              {def.elements?.length ? (
                <>
                  <span className="text-slate-500">Element</span>
                  <span className="text-right">
                    {def.elements.map((el, i) => (
                      <span key={el}>
                        {i > 0 && <span className="text-slate-500"> + </span>}
                        <Term id={el}>{ELEMENT_INFO[el].name}</Term>
                      </span>
                    ))}
                  </span>
                </>
              ) : null}
            </>
          )}
          {def.scaling && def.owner !== 'enemy' && def.effects.some((e) => e.type === 'damage') && (
            <>
              <span className="text-slate-500">Scales with</span>
              <span className="text-right">
                <Term id={def.scaling as TermId} />
              </span>
            </>
          )}
        </div>
      )}
      <ul className="space-y-1">
        {d.effects.map((e, i) => (
          <li key={i} className="flex gap-1.5 leading-snug">
            <span className="text-violet-400">›</span>
            <span>
              <RichTermText text={e} />
              {next && next.effects[i] !== e && (
                <span className="ml-1 text-emerald-300">
                  → <RichTermText text={next.effects[i]} />
                </span>
              )}
            </span>
          </li>
        ))}
        {def.owner === 'universal' && (
          <li className="flex gap-1.5 leading-snug">
            <span className="text-violet-400">›</span>
            <span>
              <Term id="universal">Universal</Term>: {universalCostNote(classId)}
            </span>
          </li>
        )}
        {def.owner === 'blood' && (
          <li className="flex gap-1.5 leading-snug">
            <span className="text-rose-400">›</span>
            <span className="text-rose-200/90">Blood Rite: Costs HP instead of class resource; scales with the caster&apos;s primary stat.</span>
          </li>
        )}
      </ul>
      {tags.length > 0 && (
        <div className="flex flex-wrap gap-1 pt-0.5">
          {tags.map((tag) => (
            <TermBadge key={tag} id={tag} />
          ))}
        </div>
      )}
      {d.flavor && <p className="border-t border-white/5 pt-1.5 italic text-slate-500">{d.flavor}</p>}
    </div>
  );
}
