import { STAT_INFO } from '../../engine/data/items';
import { getAbility } from '../../engine/data/abilities';
import { MAX_ABILITY_LEVEL } from '../../engine/data/constants';
import { cooldownLabel, describeAbility } from '../../engine/describe';
import { AbilityIcon } from '../art/AbilityIcon';

export function ApPips({ cost, className = '' }: { cost: number; className?: string }) {
  if (cost === 0) return <span className={`text-[10px] font-semibold text-emerald-300 ${className}`}>FREE</span>;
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
} as const;

export function AbilityTooltipContent({ abilityId, level = 1, compareLevel }: { abilityId: string; level?: number; compareLevel?: number }) {
  const def = getAbility(abilityId);
  const d = describeAbility(abilityId, level);
  const next = compareLevel !== undefined ? describeAbility(abilityId, compareLevel) : null;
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
              <ManaPips cost={def.manaCost} />
              <ApPips cost={d.apCost} />
            </span>
          </div>
          <div className="flex items-center gap-2 text-[10px] uppercase tracking-wider">
            <span className={RARITY_STYLE[def.rarity]}>{def.owner === 'universal' ? 'Universal · Rare' : def.rarity}</span>
            <LevelStars level={level} />
          </div>
        </div>
      </div>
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
            <span className="text-right text-sky-300">{def.manaCost}</span>
          </>
        )}
        <span className="text-slate-500">Cooldown</span>
        <span className="text-right text-slate-200">{cooldownLabel(d.cooldown)}</span>
        {def.scaling && def.owner !== 'enemy' && def.effects.some((e) => e.type === 'damage') && (
          <>
            <span className="text-slate-500">Scales with</span>
            <span className="text-right font-semibold" style={{ color: STAT_INFO[def.scaling].color }}>
              {STAT_INFO[def.scaling].name}
            </span>
          </>
        )}
      </div>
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
      </ul>
      {d.flavor && <p className="border-t border-white/5 pt-1.5 italic text-slate-500">{d.flavor}</p>}
    </div>
  );
}
