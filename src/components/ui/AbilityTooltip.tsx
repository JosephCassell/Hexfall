import { STAT_INFO } from '../../engine/data/items';
import { abilityForClass, getAbility, universalCostNote } from '../../engine/data/abilities';
import { MAX_ABILITY_LEVEL } from '../../engine/data/constants';
import { getStance } from '../../engine/data/stances';
import { cooldownLabel, DAMAGE_TYPE_INFO, describeAbility, ELEMENT_INFO } from '../../engine/describe';
import { abilityDamageType } from '../../engine/formulas';
import type { StanceId } from '../../engine/types';
import { AbilityIcon } from '../art/AbilityIcon';

export function ApPips({ cost, className = '' }: { cost: number; className?: string }) {
  if (cost <= 0) return null;
  return (
    <span className={`inline-flex gap-0.5 ${className}`}>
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
      title={variable ? 'Infuse any Zeal on cast' : `${cost} Zeal`}
    >
      {cost > 0 ? (
        Array.from({ length: cost }, (_, i) => (
          <span key={i} className="text-[10px] leading-none text-yellow-300 drop-shadow-[0_0_5px_rgba(253,224,71,0.9)]">
            ✦
          </span>
        ))
      ) : (
        <span className="rounded bg-yellow-400/20 px-1 py-0.5 text-[8px] font-bold leading-none text-yellow-200">+✦</span>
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

export function StanceBadge({ stance, compact = false }: { stance?: StanceId; compact?: boolean }) {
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
    <span className="inline-flex gap-0.5">
      {Array.from({ length: MAX_ABILITY_LEVEL }, (_, i) => (
        <span key={i} className={i < level ? 'text-amber-300' : 'text-slate-600'}>
          ◆
        </span>
      ))}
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
}: {
  abilityId: string;
  level?: number;
  compareLevel?: number;
  /** The hero who'd cast it: universal techniques show that class's cost. */
  classId?: string;
}) {
  const def = abilityForClass(getAbility(abilityId), classId);
  const d = describeAbility(abilityId, level);
  const next = compareLevel !== undefined ? describeAbility(abilityId, compareLevel) : null;
  const stanceEffect = def.effects.find((e): e is { type: 'stance'; stance: StanceId } => e.type === 'stance');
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
              <StanceBadge stance={stanceEffect?.stance} />
              <ManaPips cost={def.manaCost} />
              <MalicePips cost={def.maliceCost ?? 0} />
              <ZealPips cost={def.zealCost ?? 0} variable={def.variableZeal} />
              <PrepBadge cost={def.prepCost ?? 0} />
              {!def.passive && <ApPips cost={d.apCost} />}
            </span>
          </div>
          <div className="flex items-center gap-2 text-[10px] uppercase tracking-wider">
            <span className={RARITY_STYLE[def.rarity]}>{def.owner === 'universal' ? 'Universal · Rare' : def.passive ? `${def.rarity} · passive` : def.rarity}</span>
            <LevelStars level={level} />
          </div>
        </div>
      </div>
      {!def.passive && (
      <div className="grid grid-cols-2 gap-x-3 gap-y-0.5 rounded-md bg-white/[0.03] px-2 py-1.5 text-[11px]">
        <span className="text-slate-500">Range</span>
        <span className="text-right text-slate-200">
          {d.range}
          {d.los ? ' · LoS' : ''}
        </span>
        <span className="text-slate-500">Target</span>
        <span className="text-right text-slate-200">{d.target}</span>
        <span className="text-slate-500">Area</span>
        <span className="text-right text-slate-200">{d.area}</span>
        {def.manaCost > 0 && (
          <>
            <span className="text-slate-500">Mana</span>
            <span className="text-right text-sky-300">{def.spendsAllMana ? `All (min ${def.manaCost})` : def.manaCost}</span>
          </>
        )}
        {(def.maliceCost ?? 0) > 0 && (
          <>
            <span className="text-slate-500">Malice</span>
            <span className="text-right text-rose-300">{def.spendsAllMalice ? `All (min ${def.maliceCost})` : def.maliceCost}</span>
          </>
        )}
        {((def.zealCost ?? 0) > 0 || def.variableZeal) && (
          <>
            <span className="text-slate-500">Zeal</span>
            <span className="text-right text-yellow-300">
              {def.spendsAllZeal ? `All (min ${def.zealCost ?? 1})` : def.variableZeal ? '0–All (infuse)' : def.zealCost}
            </span>
          </>
        )}
        {(def.prepCost ?? 0) > 0 && (
          <>
            <span className="text-slate-500">Prep</span>
            <span className="text-right text-emerald-300">{def.prepCost}</span>
          </>
        )}
        {def.requiresStance && (
          <>
            <span className="text-slate-500">Only in</span>
            <span className="text-right font-semibold" style={{ color: getStance(def.requiresStance).color }}>
              {getStance(def.requiresStance).name} stance
            </span>
          </>
        )}
        {stanceEffect && (
          <>
            <span className="text-slate-500">Stance</span>
            <span className="text-right font-semibold" style={{ color: getStance(stanceEffect.stance).color }}>
              {getStance(stanceEffect.stance).name}
            </span>
          </>
        )}
        <span className="text-slate-500">Cooldown</span>
        <span className="text-right text-slate-200">{cooldownLabel(d.cooldown)}</span>
        {def.effects.some((e) => e.type === 'damage') && (
          <>
            <span className="text-slate-500">Damage</span>
            <span className="text-right font-semibold" style={{ color: DAMAGE_TYPE_INFO[abilityDamageType(def)].color }}>
              {DAMAGE_TYPE_INFO[abilityDamageType(def)].name}
            </span>
            {def.elements?.length ? (
              <>
                <span className="text-slate-500">Element</span>
                <span className="text-right font-semibold">
                  {def.elements.map((el, i) => (
                    <span key={el} style={{ color: ELEMENT_INFO[el].color }} title={ELEMENT_INFO[el].text}>
                      {i > 0 && <span className="text-slate-500"> + </span>}
                      {ELEMENT_INFO[el].name}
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
            <span className="text-right font-semibold" style={{ color: STAT_INFO[def.scaling].color }}>
              {STAT_INFO[def.scaling].name}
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
              {e}
              {next && next.effects[i] !== e && <span className="ml-1 text-emerald-300">→ {next.effects[i]}</span>}
            </span>
          </li>
        ))}
        {def.owner === 'universal' && (
          <li className="flex gap-1.5 leading-snug text-sky-200/90">
            <span className="text-violet-400">›</span>
            <span>{universalCostNote(classId)}</span>
          </li>
        )}
      </ul>
      {d.flavor && <p className="border-t border-white/5 pt-1.5 italic text-slate-500">{d.flavor}</p>}
    </div>
  );
}
