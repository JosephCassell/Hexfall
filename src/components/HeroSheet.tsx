import type { ReactNode } from 'react';
import { BACKPACK_SIZE } from '../engine/data/constants';
import { EQUIP_SLOTS, packCount } from '../engine/inventory';
import { getHeroClass } from '../engine/data/heroes';
import { heroStats } from '../engine/stats';
import type { HeroRunState } from '../engine/types';
import { HpBar } from './ui/Bars';
import { ItemChip, StatGrid } from './ui/ItemChip';
import { Portrait } from './ui/Portrait';

interface Props {
  hero: HeroRunState;
  /** Highlight the card (e.g. the hero chosen to receive something). */
  active?: boolean;
  /** The hero as they'd be after a pending choice: stats show the difference. */
  preview?: HeroRunState;
  onClick?: () => void;
  /** Replaces the plain item list, e.g. with per-item buttons. */
  items?: ReactNode;
  children?: ReactNode;
}

/** A hero's run state: HP, stats and carried items. */
export function HeroSheet({ hero, active = false, preview, onClick, items, children }: Props) {
  const cls = getHeroClass(hero.classId);
  const stats = heroStats(hero);
  // A div (not <button>) so cards can hold their own buttons, e.g. "Drop" when a pack is full.
  return (
    <div
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
      onClick={onClick}
      onKeyDown={onClick ? (e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), onClick()) : undefined}
      className={`panel flex w-[250px] flex-col gap-2 p-3 text-left transition-all ${onClick ? 'cursor-pointer hover:bg-white/[0.04]' : ''}`}
      style={active ? { boxShadow: `0 0 0 1.5px ${cls.color}, 0 0 22px -6px ${cls.color}` } : undefined}
    >
      <div className="flex items-center gap-2.5">
        <Portrait defId={hero.classId} size={44} dim={!hero.alive} />
        <div className="min-w-0 flex-1">
          <div className="truncate font-display text-sm text-slate-100">{hero.name}</div>
          <div className="text-[10px] uppercase tracking-wider" style={{ color: cls.color }}>
            {cls.name}
          </div>
          <HpBar hp={preview?.hp ?? hero.hp} maxHp={preview?.maxHp ?? hero.maxHp} className="mt-1" />
        </div>
      </div>
      <StatGrid stats={stats} compare={preview ? heroStats(preview) : undefined} />
      <div>
        <div className="panel-title mb-1">
          Worn ({hero.items.length}/{EQUIP_SLOTS.length}) · Pack ({packCount(hero)}/{BACKPACK_SIZE})
        </div>
        {items ?? (
          <div className="flex flex-wrap gap-1">
            {hero.items.map((it) => (
              <ItemChip key={it.uid} item={it} classId={hero.classId} />
            ))}
            {hero.items.length === 0 && <span className="text-[10px] text-slate-500">Empty-handed</span>}
          </div>
        )}
      </div>
      {children}
    </div>
  );
}
