/**
 * Dev room setup: pick any heroes and give them any abilities (any class, universal or enemy) and items
 * (starter, treasure, rare, boss); pick any enemies, optionally immortal and/or dormant; choose board size,
 * terrain and edges. Nothing here touches the saved run.
 */

import { useState } from 'react';
import { getAbility } from '../engine/data/abilities';
import { MAX_ABILITIES, MAX_ABILITY_LEVEL, MAX_PASSIVES } from '../engine/data/constants';
import { kitCount } from '../engine/kit';
import { backpackOf, EQUIP_SLOTS } from '../engine/inventory';
import { ENEMIES, getEnemy } from '../engine/data/enemies';
import { HERO_CLASS_IDS, HERO_CLASSES } from '../engine/data/heroes';
import type { EdgeStyle } from '../engine/data/rooms';
import {
  DEV_MAX_ENEMIES,
  DEV_MAX_HEROES,
  devEditHero,
  devHeroToRunState,
  type DevConfig,
  type DevHeroConfig,
  type DevHeroEdit,
  type DevTerrain,
} from '../engine/dev';
import { createParty } from '../engine/run';
import type { AbilityOwner, EquipSlot, HeroClassId, HeroRunState } from '../engine/types';
import { useGame } from '../store/gameStore';
import { AbilityIcon } from './art/AbilityIcon';
import { DevLoadoutModal } from './DevLoadoutModal';
import { AbilityTooltipContent } from './ui/AbilityTooltip';
import { ItemChip } from './ui/ItemChip';
import { Portrait } from './ui/Portrait';
import { Tooltip } from './ui/Tooltip';

const OWNER_LABEL: Record<AbilityOwner, string> = {
  guardian: 'Guardian',
  archer: 'Archer',
  mage: 'Mage',
  rogue: 'Rogue',
  cleric: 'Cleric',
  universal: 'Universal',
  blood: 'Blood',
  consumable: 'Consumable',
  enemy: 'Enemy',
};

const selectCls = 'rounded border border-white/10 bg-slate-900 px-1.5 py-1 text-[11px] text-slate-200 focus:border-violet-400 focus:outline-none';

function previewRunHero(heroConfig: DevHeroConfig, index: number): HeroRunState {
  const base = createParty([heroConfig.classId], { rng: 1 })[0];
  return devHeroToRunState(heroConfig, { ...base, id: `dev-setup-${index}`, name: HERO_CLASSES[heroConfig.classId].name });
}

function applyConfigEdit(heroConfig: DevHeroConfig, edit: DevHeroEdit, index: number): DevHeroConfig {
  const current = previewRunHero(heroConfig, index);
  const updated = devEditHero(current, edit, `dev-setup-${index}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`);
  const equipped: Partial<Record<EquipSlot, string>> = {};
  for (const it of updated.items) {
    if (it.slot) equipped[it.slot] = it.defId;
  }
  const backpack = (updated.backpack ?? []).filter((it): it is NonNullable<typeof it> => !!it).map((it) => it.defId);
  return {
    classId: heroConfig.classId,
    abilities: updated.abilities.map((a) => ({ id: a.id, level: a.level })),
    items: [...Object.values(equipped), ...backpack],
    equipped,
    backpack,
  };
}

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

function HeroEditor({
  hero,
  index,
  onEdit,
  onOpenModal,
  onRemove,
}: {
  hero: DevHeroConfig;
  index: number;
  onEdit: (edit: DevHeroEdit) => void;
  onOpenModal: (tab: 'abilities' | 'items') => void;
  onRemove: () => void;
}) {
  const cls = HERO_CLASSES[hero.classId];
  const runHero = previewRunHero(hero, index);
  const packItems = backpackOf(runHero).filter((it): it is NonNullable<typeof it> => !!it);
  return (
    <div className="panel flex w-[310px] flex-col gap-2 p-3" style={{ boxShadow: `inset 3px 0 0 ${cls.color}` }}>
      <div className="flex items-center gap-2">
        <Portrait defId={hero.classId} size={36} />
        <div className="flex-1">
          <div className="font-display text-sm text-slate-100">{cls.name}</div>
          <div className="text-[10px] text-slate-500">
            {runHero.maxHp} HP · {cls.mp} MP · {cls.ap} AP
          </div>
        </div>
        <button
          type="button"
          onClick={() => onOpenModal('abilities')}
          className="rounded border border-violet-400/50 bg-violet-500/20 px-2 py-1 text-[10px] font-semibold text-violet-100 hover:bg-violet-500/35"
        >
          Loadout…
        </button>
        <button type="button" onClick={onRemove} className="rounded px-1.5 text-[11px] text-rose-300 hover:bg-rose-500/20" title="Remove hero">
          ✕
        </button>
      </div>

      <div className="flex items-center justify-between">
        <span className="panel-title">
          Abilities ({kitCount(hero.abilities, false)}/{MAX_ABILITIES} · {kitCount(hero.abilities, true)}/{MAX_PASSIVES} passive)
        </span>
        <button
          type="button"
          onClick={() => onOpenModal('abilities')}
          className="text-[10px] font-semibold text-violet-300 hover:text-violet-200 hover:underline"
        >
          Browse…
        </button>
      </div>
      <div className="space-y-1">
        {runHero.abilities.map((a, i) => {
          const def = getAbility(a.id);
          return (
            <div key={a.id} className="flex items-center gap-1.5 rounded border border-white/5 bg-black/20 px-1.5 py-1">
              <Tooltip content={<AbilityTooltipContent abilityId={a.id} level={a.level} classId={hero.classId} />}>
                <span className="flex min-w-0 items-center gap-1.5 text-[11px] text-slate-200">
                  <AbilityIcon icon={def.icon} size={14} />
                  <span className="truncate">{def.name}</span>
                  {i === 0 && !def.passive && (
                    <span className="rounded bg-amber-400/15 px-1 text-[8px] font-semibold uppercase text-amber-200">Main</span>
                  )}
                  {def.owner !== hero.classId && <span className="text-[9px] uppercase text-slate-500">{OWNER_LABEL[def.owner]}</span>}
                </span>
              </Tooltip>
              <select
                className={`${selectCls} ml-auto`}
                value={a.level}
                onChange={(e) => onEdit({ kind: 'level', index: i, level: Number(e.target.value) })}
                title="Level"
              >
                {Array.from({ length: def.maxLevel ?? MAX_ABILITY_LEVEL }, (_, n) => (
                  <option key={n} value={n + 1}>
                    L{n + 1}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => onEdit({ kind: 'forget', index: i })}
                className="rounded px-1 text-[11px] text-rose-300 hover:bg-rose-500/20"
                title="Remove ability"
              >
                ✕
              </button>
            </div>
          );
        })}
      </div>

      <div className="flex items-center justify-between pt-0.5">
        <span className="panel-title">
          Items ({runHero.items.length}/{EQUIP_SLOTS.length}
          {packItems.length > 0 ? ` · +${packItems.length} pack` : ''})
        </span>
        <button
          type="button"
          onClick={() => onOpenModal('items')}
          className="text-[10px] font-semibold text-amber-300 hover:text-amber-200 hover:underline"
        >
          Equip…
        </button>
      </div>
      <div className="flex flex-wrap gap-1">
        {[...runHero.items, ...packItems].map((it) => (
          <span key={it.uid} className="flex items-center gap-0.5">
            <ItemChip item={it} classId={hero.classId} />
            <button
              type="button"
              onClick={() => onEdit({ kind: 'unequip', uid: it.uid })}
              className="rounded px-1 text-[10px] text-rose-300 hover:bg-rose-500/20"
              title="Remove item"
            >
              ✕
            </button>
          </span>
        ))}
        {runHero.items.length === 0 && packItems.length === 0 && <span className="text-[10px] text-slate-500">No items equipped.</span>}
      </div>
    </div>
  );
}

export function DevRoom() {
  const config = useGame((s) => s.devConfig);
  const setConfig = useGame((s) => s.setDevConfig);
  const start = useGame((s) => s.startDev);
  const back = useGame((s) => s.backToMenu);
  const [editing, setEditing] = useState<{ index: number; tab: 'abilities' | 'items' } | null>(null);
  const patch = (p: Partial<DevConfig>) => setConfig({ ...config, ...p });

  const addHero = (classId: HeroClassId) => {
    const cls = HERO_CLASSES[classId];
    patch({
      heroes: [...config.heroes, { classId, abilities: cls.starting.map((id) => ({ id, level: 1 })), items: [] }],
    });
  };
  const editHeroAt = (index: number, edit: DevHeroEdit) => {
    patch({
      heroes: config.heroes.map((h, j) => (j === index ? applyConfigEdit(h, edit, index) : h)),
    });
  };
  const enemyIds = Object.keys(ENEMIES);
  const editingHero = editing && config.heroes[editing.index] ? previewRunHero(config.heroes[editing.index], editing.index) : null;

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
                index={i}
                onEdit={(edit) => editHeroAt(i, edit)}
                onOpenModal={(tab) => setEditing({ index: i, tab })}
                onRemove={() => {
                  if (editing?.index === i) setEditing(null);
                  else if (editing && editing.index > i) setEditing({ ...editing, index: editing.index - 1 });
                  patch({ heroes: config.heroes.filter((_, j) => j !== i) });
                }}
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
      {editing && editingHero && (
        <DevLoadoutModal
          hero={editingHero}
          initialTab={editing.tab}
          onClose={() => setEditing(null)}
          onEdit={(edit) => editHeroAt(editing.index, edit)}
        />
      )}
    </div>
  );
}
