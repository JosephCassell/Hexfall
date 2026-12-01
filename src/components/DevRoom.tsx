/**
 * Dev room setup: pick any heroes and give them any abilities (any class, universal or enemy) and items
 * (starter, treasure, rare, boss); pick any enemies, optionally immortal and/or dormant; choose board size,
 * terrain and edges. Nothing here touches the saved run.
 */

import { ABILITIES, getAbility } from '../engine/data/abilities';
import { MAX_ABILITIES, MAX_ABILITY_LEVEL, MAX_PASSIVES } from '../engine/data/constants';
import { hasRoomFor, kitCount } from '../engine/kit';
import { EQUIP_SLOTS } from '../engine/inventory';
import { ENEMIES, getEnemy } from '../engine/data/enemies';
import { HERO_CLASS_IDS, HERO_CLASSES } from '../engine/data/heroes';
import { getItem, ITEMS } from '../engine/data/items';
import type { EdgeStyle } from '../engine/data/rooms';
import { DEV_MAX_ENEMIES, DEV_MAX_HEROES, type DevConfig, type DevHeroConfig, type DevTerrain } from '../engine/dev';
import type { AbilityOwner, HeroClassId } from '../engine/types';
import { useGame } from '../store/gameStore';
import { AbilityIcon } from './art/AbilityIcon';
import { AbilityTooltipContent } from './ui/AbilityTooltip';
import { ItemDefChip } from './ui/ItemChip';
import { Portrait } from './ui/Portrait';
import { Tooltip } from './ui/Tooltip';

const OWNER_LABEL: Record<AbilityOwner, string> = {
  guardian: 'Guardian',
  archer: 'Archer',
  mage: 'Mage',
  rogue: 'Rogue',
  cleric: 'Cleric',
  universal: 'Universal',
  enemy: 'Enemy',
};
const OWNERS: AbilityOwner[] = ['guardian', 'archer', 'mage', 'rogue', 'cleric', 'universal', 'enemy'];

const ITEM_GROUPS: { label: string; ids: string[] }[] = [
  { label: 'Starter', ids: Object.values(ITEMS).filter((i) => i.starter).map((i) => i.id) },
  { label: 'Treasure', ids: Object.values(ITEMS).filter((i) => !i.starter && !i.rare && !i.boss).map((i) => i.id) },
  { label: 'Rare', ids: Object.values(ITEMS).filter((i) => i.rare).map((i) => i.id) },
  { label: 'Boss relic', ids: Object.values(ITEMS).filter((i) => i.boss).map((i) => i.id) },
];

const selectCls = 'rounded border border-white/10 bg-slate-900 px-1.5 py-1 text-[11px] text-slate-200 focus:border-violet-400 focus:outline-none';

function Segmented<T extends string | number>({ value, options, onChange, label }: { value: T; options: { v: T; label: string }[]; onChange: (v: T) => void; label: string }) {
  return (
    <div className="flex flex-col gap-1">
      <span className="panel-title">{label}</span>
      <div className="flex overflow-hidden rounded-md border border-white/10">
        {options.map((o) => (
          <button
            key={String(o.v)}
            type="button"
            onClick={() => onChange(o.v)}
            className={`px-2.5 py-1 text-[11px] ${value === o.v ? 'bg-violet-500/80 text-white' : 'bg-black/30 text-slate-400 hover:text-slate-200'}`}
          >
            {o.label}
          </button>
        ))}
      </div>
    </div>
  );
}

function HeroEditor({ hero, onChange, onRemove }: { hero: DevHeroConfig; onChange: (h: DevHeroConfig) => void; onRemove: () => void }) {
  const cls = HERO_CLASSES[hero.classId];
  const owned = new Set(hero.abilities.map((a) => a.id));
  return (
    <div className="panel flex w-[300px] flex-col gap-2 p-3" style={{ boxShadow: `inset 3px 0 0 ${cls.color}` }}>
      <div className="flex items-center gap-2">
        <Portrait defId={hero.classId} size={36} />
        <div className="flex-1">
          <div className="font-display text-sm text-slate-100">{cls.name}</div>
          <div className="text-[10px] text-slate-500">
            {cls.maxHp} HP · {cls.mp} MP · {cls.ap} AP
          </div>
        </div>
        <button type="button" onClick={onRemove} className="rounded px-1.5 text-[11px] text-rose-300 hover:bg-rose-500/20" title="Remove hero">
          ✕
        </button>
      </div>

      <div className="panel-title">
        Abilities ({kitCount(hero.abilities, false)}/{MAX_ABILITIES} · {kitCount(hero.abilities, true)}/{MAX_PASSIVES} passive)
      </div>
      <div className="space-y-1">
        {hero.abilities.map((a, i) => {
          const def = getAbility(a.id);
          return (
            <div key={a.id} className="flex items-center gap-1.5 rounded border border-white/5 bg-black/20 px-1.5 py-1">
              <Tooltip content={<AbilityTooltipContent abilityId={a.id} level={a.level} classId={hero.classId} />}>
                <span className="flex min-w-0 items-center gap-1.5 text-[11px] text-slate-200">
                  <AbilityIcon icon={def.icon} size={14} />
                  <span className="truncate">{def.name}</span>
                  {def.owner !== hero.classId && <span className="text-[9px] uppercase text-slate-500">{OWNER_LABEL[def.owner]}</span>}
                </span>
              </Tooltip>
              <select
                className={`${selectCls} ml-auto`}
                value={a.level}
                onChange={(e) => onChange({ ...hero, abilities: hero.abilities.map((x, j) => (j === i ? { ...x, level: Number(e.target.value) } : x)) })}
                title="Level"
              >
                {Array.from({ length: MAX_ABILITY_LEVEL }, (_, n) => (
                  <option key={n} value={n + 1}>
                    L{n + 1}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => onChange({ ...hero, abilities: hero.abilities.filter((_, j) => j !== i) })}
                className="rounded px-1 text-[11px] text-rose-300 hover:bg-rose-500/20"
                title="Remove ability"
              >
                ✕
              </button>
            </div>
          );
        })}
        {(kitCount(hero.abilities, false) < MAX_ABILITIES || kitCount(hero.abilities, true) < MAX_PASSIVES) && (
          <select
            className={`${selectCls} w-full`}
            value=""
            onChange={(e) => e.target.value && onChange({ ...hero, abilities: [...hero.abilities, { id: e.target.value, level: 1 }] })}
          >
            <option value="">+ Add ability…</option>
            {[hero.classId as AbilityOwner, ...OWNERS.filter((o) => o !== hero.classId)].map((owner) => (
              <optgroup key={owner} label={OWNER_LABEL[owner]}>
                {Object.values(ABILITIES)
                  .filter((d) => d.owner === owner && !owned.has(d.id) && hasRoomFor(hero.abilities, d.id))
                  .map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name}
                      {d.rarity === 'legendary' ? ' ★★' : d.rarity === 'rare' ? ' ★' : ''}
                    </option>
                  ))}
              </optgroup>
            ))}
          </select>
        )}
      </div>

      <div className="panel-title">
        Items ({hero.items.length}/{EQUIP_SLOTS.length}) <span className="normal-case tracking-normal text-slate-500">· worn in the first free slot that fits</span>
      </div>
      <div className="flex flex-wrap gap-1">
        {hero.items.map((id, i) => (
          <span key={`${id}-${i}`} className="flex items-center gap-0.5">
            <ItemDefChip defId={id} classId={hero.classId} />
            <button
              type="button"
              onClick={() => onChange({ ...hero, items: hero.items.filter((_, j) => j !== i) })}
              className="rounded px-1 text-[10px] text-rose-300 hover:bg-rose-500/20"
              title="Remove item"
            >
              ✕
            </button>
          </span>
        ))}
      </div>
      {hero.items.length < EQUIP_SLOTS.length && (
        <select className={`${selectCls} w-full`} value="" onChange={(e) => e.target.value && onChange({ ...hero, items: [...hero.items, e.target.value] })}>
          <option value="">+ Add item…</option>
          {ITEM_GROUPS.map((g) => (
            <optgroup key={g.label} label={g.label}>
              {g.ids.map((id) => (
                <option key={id} value={id}>
                  {getItem(id).name}
                  {getItem(id).passives ? ' ✦' : ''}
                </option>
              ))}
            </optgroup>
          ))}
        </select>
      )}
    </div>
  );
}

export function DevRoom() {
  const config = useGame((s) => s.devConfig);
  const setConfig = useGame((s) => s.setDevConfig);
  const start = useGame((s) => s.startDev);
  const back = useGame((s) => s.backToMenu);
  const patch = (p: Partial<DevConfig>) => setConfig({ ...config, ...p });

  const addHero = (classId: HeroClassId) => {
    const cls = HERO_CLASSES[classId];
    patch({
      heroes: [...config.heroes, { classId, abilities: cls.starting.map((id) => ({ id, level: 1 })), items: [] }],
    });
  };
  const enemyIds = Object.keys(ENEMIES);

  return (
    <div className="scroll-thin flex h-full flex-col overflow-y-auto overflow-x-hidden px-6 py-5">
      <div className="flex flex-wrap items-end gap-4">
        <div>
          <div className="text-[11px] uppercase tracking-[0.45em] text-emerald-300/80">Sandbox · nothing is saved</div>
          <h2 className="font-display text-4xl tracking-[0.25em] text-emerald-100">Dev Room</h2>
        </div>
        <Segmented
          label="Board size"
          value={config.radius}
          onChange={(radius) => patch({ radius })}
          options={[4, 5, 6, 7].map((v) => ({ v, label: `Radius ${v}` }))}
        />
        <Segmented<DevTerrain>
          label="Terrain"
          value={config.terrain}
          onChange={(terrain) => patch({ terrain })}
          options={[
            { v: 'empty', label: 'Empty' },
            { v: 'light', label: 'Some' },
            { v: 'hazard', label: 'Hazards' },
          ]}
        />
        <Segmented<EdgeStyle>
          label="Edges"
          value={config.edges}
          onChange={(edges) => patch({ edges })}
          options={[
            { v: 'walls', label: 'Walls' },
            { v: 'chasm', label: 'Chasm' },
            { v: 'mixed', label: 'Mixed' },
          ]}
        />
        <label className="flex items-center gap-1.5 pb-1 text-[11px] text-slate-300">
          <input type="checkbox" checked={config.godMode} onChange={(e) => patch({ godMode: e.target.checked })} />
          Immortal heroes
        </label>
        <div className="ml-auto flex items-center gap-2">
          <button type="button" onClick={back} className="rounded-md border border-white/10 px-3 py-2 text-[11px] text-slate-400 hover:text-slate-200">
            Back to menu
          </button>
          <button type="button" disabled={config.heroes.length === 0} onClick={start} className="btn-arcane px-8 py-2.5 text-sm text-white">
            Enter Dev Room
          </button>
        </div>
      </div>

      <div className="mt-5 flex min-h-0 flex-wrap gap-5">
        <section className="min-w-0 flex-[3]">
          <div className="mb-2 flex flex-wrap items-center gap-2">
            <span className="panel-title">
              Heroes ({config.heroes.length}/{DEV_MAX_HEROES})
            </span>
            {HERO_CLASS_IDS.map((id) => (
              <button
                key={id}
                type="button"
                disabled={config.heroes.length >= DEV_MAX_HEROES}
                onClick={() => addHero(id)}
                className="rounded border px-2 py-0.5 text-[11px] disabled:opacity-30"
                style={{ borderColor: `${HERO_CLASSES[id].color}80`, color: HERO_CLASSES[id].color }}
              >
                + {HERO_CLASSES[id].name}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap gap-3">
            {config.heroes.map((h, i) => (
              <HeroEditor
                key={i}
                hero={h}
                onChange={(next) => patch({ heroes: config.heroes.map((x, j) => (j === i ? next : x)) })}
                onRemove={() => patch({ heroes: config.heroes.filter((_, j) => j !== i) })}
              />
            ))}
            {config.heroes.length === 0 && <p className="text-[11px] text-slate-500">Add at least one hero.</p>}
          </div>
        </section>

        <section className="min-w-[320px] flex-[2]">
          <div className="panel-title mb-2">
            Enemies ({config.enemies.length}/{DEV_MAX_ENEMIES}) — click to add
          </div>
          <div className="flex flex-wrap gap-1.5">
            {enemyIds.map((id) => {
              const def = getEnemy(id);
              return (
                <Tooltip key={id} content={<p className="text-[11px] text-slate-300"><b>{def.name}.</b> {def.description}</p>} width="w-64">
                  <button
                    type="button"
                    disabled={config.enemies.length >= DEV_MAX_ENEMIES}
                    onClick={() => patch({ enemies: [...config.enemies, { enemyId: id, immortal: true, dormant: false }] })}
                    className="flex w-[72px] flex-col items-center gap-0.5 rounded-md border border-white/10 bg-black/20 p-1 text-[9px] text-slate-300 hover:border-rose-400/50 disabled:opacity-30"
                  >
                    <Portrait defId={id} size={34} animated={false} />
                    <span className="w-full truncate text-center">{def.name}</span>
                  </button>
                </Tooltip>
              );
            })}
          </div>
          <div className="mt-3 space-y-1">
            {config.enemies.map((e, i) => {
              const set = (p: Partial<typeof e>) => patch({ enemies: config.enemies.map((x, j) => (j === i ? { ...x, ...p } : x)) });
              return (
                <div key={i} className="panel flex items-center gap-2 px-2 py-1">
                  <Portrait defId={e.enemyId} size={26} animated={false} />
                  <span className="flex-1 truncate text-[11px] text-slate-200">{getEnemy(e.enemyId).name}</span>
                  <label className="flex items-center gap-1 text-[10px] text-amber-200" title="Takes damage but never loses HP">
                    <input type="checkbox" checked={e.immortal} onChange={(ev) => set({ immortal: ev.target.checked })} />
                    Immortal
                  </label>
                  <label className="flex items-center gap-1 text-[10px] text-sky-200" title="Never acts">
                    <input type="checkbox" checked={e.dormant} onChange={(ev) => set({ dormant: ev.target.checked })} />
                    Dormant
                  </label>
                  <button
                    type="button"
                    onClick={() => patch({ enemies: config.enemies.filter((_, j) => j !== i) })}
                    className="rounded px-1 text-[11px] text-rose-300 hover:bg-rose-500/20"
                  >
                    ✕
                  </button>
                </div>
              );
            })}
            {config.enemies.length === 0 && <p className="text-[11px] text-slate-500">No enemies — you can still spawn some from inside the room.</p>}
          </div>
        </section>
      </div>
    </div>
  );
}
