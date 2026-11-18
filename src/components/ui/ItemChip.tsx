import { getItem, STAT_INFO, STAT_ORDER } from '../../engine/data/items';
import { itemName } from '../../engine/encounters';
import { formatMod, passiveLabel } from '../../engine/stats';
import type { BlockArc, ItemInstance, Passive, StatId, StatMods, Stats } from '../../engine/types';
import { AbilityIcon } from '../art/AbilityIcon';
import { Tooltip } from './Tooltip';

/** "+5 STR −1 MOB" as coloured chips. */
export function ModList({ mods, className = '' }: { mods: StatMods; className?: string }) {
  const keys = STAT_ORDER.filter((k) => mods[k]);
  if (keys.length === 0) return <span className={`text-[10px] text-slate-500 ${className}`}>No bonuses</span>;
  return (
    <span className={`flex flex-wrap gap-x-2 gap-y-0.5 ${className}`}>
      {keys.map((k) => {
        const v = mods[k] ?? 0;
        return (
          <span key={k} className="text-[10px] font-semibold" style={{ color: v < 0 ? '#fb7185' : STAT_INFO[k].color }}>
            {formatMod(v)}
            {STAT_INFO[k].suffix ?? ''} {STAT_INFO[k].short}
          </span>
        );
      })}
    </span>
  );
}

/** "Blocks 40% front / front-left" style text for an item's block arc. */
export function blockLabel(b: Partial<BlockArc> | undefined): string | null {
  if (!b) return null;
  const sides: [keyof BlockArc, string][] = [
    ['front', 'front'],
    ['frontLeft', 'front-left (shield side)'],
    ['frontRight', 'front-right (weapon side)'],
  ];
  const byPct = new Map<number, string[]>();
  for (const [k, label] of sides) {
    const v = b[k] ?? 0;
    if (v > 0) byPct.set(v, [...(byPct.get(v) ?? []), label]);
  }
  if (byPct.size === 0) return null;
  return [...byPct.entries()].map(([pct, labels]) => `${pct}% block from the ${labels.join(', ')}`).join('; ');
}

/** Passive effects as a list of highlighted lines. */
export function PassiveList({ passives, className = '' }: { passives?: Passive[]; className?: string }) {
  if (!passives || passives.length === 0) return null;
  return (
    <ul className={`space-y-0.5 ${className}`}>
      {passives.map((p, i) => (
        <li key={i} className="text-[10px] font-semibold text-emerald-300">
          ✦ {passiveLabel(p)}
        </li>
      ))}
    </ul>
  );
}

/** "Rare" / "Boss relic" tag for special items. */
export function RarityTag({ defId }: { defId: string }) {
  const def = getItem(defId);
  if (def.boss) return <span className="rounded border border-rose-400/40 bg-rose-500/10 px-1 text-[9px] font-semibold uppercase tracking-wider text-rose-200">Boss relic</span>;
  if (def.rare) return <span className="rounded border border-fuchsia-400/40 bg-fuchsia-500/10 px-1 text-[9px] font-semibold uppercase tracking-wider text-fuchsia-200">Rare</span>;
  return null;
}

function ItemTooltip({
  defId,
  name,
  flavor,
  mods,
  corrupted,
  block,
  passives,
}: {
  defId: string;
  name: string;
  flavor: string;
  mods: StatMods;
  corrupted: boolean;
  block?: Partial<BlockArc>;
  passives?: Passive[];
}) {
  const blockText = blockLabel(block);
  return (
    <div className="space-y-1">
      <div className="flex items-center gap-1.5">
        <span className={`font-display text-sm ${corrupted ? 'text-fuchsia-300' : 'text-amber-100'}`}>{name}</span>
        <RarityTag defId={defId} />
      </div>
      <ModList mods={mods} />
      {blockText && <p className="text-[10px] font-semibold text-sky-300">{blockText}</p>}
      <PassiveList passives={passives} />
      <p className="text-[11px] italic leading-snug text-slate-400">{flavor}</p>
    </div>
  );
}

/** A carried item: icon, name and stat tooltip. */
export function ItemChip({ item, compact = false }: { item: ItemInstance; compact?: boolean }) {
  const def = getItem(item.defId);
  const corrupted = item.corrupted > 0;
  return (
    <Tooltip
      content={
        <ItemTooltip defId={item.defId} name={itemName(item)} flavor={def.flavor} mods={item.stats} corrupted={corrupted} block={def.block} passives={def.passives} />
      }
      width="w-60"
    >
      <span
        className={`flex items-center gap-1 rounded-md border px-1.5 py-1 text-[10px] ${
          corrupted
            ? 'border-fuchsia-400/40 bg-fuchsia-500/10 text-fuchsia-100'
            : def.boss
              ? 'border-rose-400/40 bg-rose-500/10 text-rose-100'
              : def.passives
                ? 'border-emerald-400/30 bg-emerald-500/5 text-slate-100'
                : 'border-white/10 bg-black/30 text-slate-200'
        }`}
      >
        <span className={corrupted ? 'text-fuchsia-300' : 'text-amber-200'}>
          <AbilityIcon icon={def.icon} size={14} />
        </span>
        {!compact && <span className="truncate">{itemName(item)}</span>}
      </span>
    </Tooltip>
  );
}

/** An item definition (e.g. starting gear on the party select screen). */
export function ItemDefChip({ defId }: { defId: string }) {
  return <ItemChip item={{ uid: defId, defId, stats: getItem(defId).stats, corrupted: 0 }} />;
}

/** One stat with its explanation on hover. */
export function StatCell({ stat, value, delta }: { stat: StatId; value: number; delta?: number }) {
  const info = STAT_INFO[stat];
  return (
    <Tooltip content={<p className="text-[11px] text-slate-300"><b style={{ color: info.color }}>{info.name}.</b> {info.text}</p>} width="w-56">
      <span className="flex flex-col items-center rounded border border-white/5 bg-black/25 px-1 py-0.5 leading-tight">
        <span className="text-[8px] font-semibold uppercase tracking-wider" style={{ color: info.color }}>
          {info.short}
        </span>
        <span className="text-xs font-bold text-slate-100">
          {value}
          {info.suffix ?? ''}
          {delta ? (
            <span className={`ml-0.5 text-[9px] ${delta > 0 ? 'text-emerald-300' : 'text-rose-300'}`}>({formatMod(delta)})</span>
          ) : null}
        </span>
      </span>
    </Tooltip>
  );
}

/** Strength, dexterity, intellect, mobility and armor (HP is shown as a bar). */
export function StatGrid({ stats, compare }: { stats: Stats; compare?: Stats }) {
  const keys: StatId[] = ['strength', 'dexterity', 'intellect', 'mobility', 'armor', 'dodge'];
  return (
    <div className="grid grid-cols-6 gap-1">
      {keys.map((k) => (
        <StatCell key={k} stat={k} value={stats[k]} delta={compare ? compare[k] - stats[k] : undefined} />
      ))}
    </div>
  );
}
