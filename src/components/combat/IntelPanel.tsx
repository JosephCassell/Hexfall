import { useEffect, useRef } from 'react';
import { getAbility } from '../../engine/data/abilities';
import { BUMP_DAMAGE, LAVA_DAMAGE, LEY_CONDUIT_RESOURCE, LEY_CONDUIT_SHIELD, RUBBLE_EXTRA_MP, SPIKE_DAMAGE } from '../../engine/data/constants';
import { BARREL_TEXT, BRAZIER_TEXT, STORM_PYLON_TEXT } from '../../engine/combos';
import { getEnemy } from '../../engine/data/enemies';
import { getHeroClass, isHeroClassId } from '../../engine/data/heroes';
import { getStance } from '../../engine/data/stances';
import { ATTRIBUTE_INFO } from '../../engine/describe';
import { hexEquals, hexKey } from '../../engine/hex';
import { activeFeatureAt, getUnit, isExitHex, trapAt, unitAt } from '../../engine/state';
import { VAULT_FEATURE_INFO } from '../../engine/vault';
import { getItem } from '../../engine/data/items';
import type { CombatState, LogTone, Unit } from '../../engine/types';
import { useGame } from '../../store/gameStore';
import { AbilityIcon } from '../art/AbilityIcon';
import { AbilityTooltipContent } from '../ui/AbilityTooltip';
import { InnateBadge } from '../ui/InnateBadge';
import { HpBar } from '../ui/Bars';
import { ItemChip, StatGrid } from '../ui/ItemChip';
import { heroStats } from '../../engine/stats';
import { Portrait } from '../ui/Portrait';
import { StatusBadge } from '../ui/StatusBadge';
import { Tooltip } from '../ui/Tooltip';
import { CollapseButton, ResizeHandle, Zoom } from '../ui/Resizable';
import { useLayout } from '../../store/layoutSettings';

function UnitDetails({ unit }: { unit: Unit }) {
  const view = useGame((s) => s.view[unit.id]);
  const runHero = useGame((s) => s.party.find((h) => h.id === unit.id));
  const heroClass = isHeroClassId(unit.defId) ? getHeroClass(unit.defId) : null;
  const description = heroClass ? heroClass.description : getEnemy(unit.defId).description;
  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2.5">
        <Portrait defId={unit.defId} size={44} />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="font-display text-sm text-slate-100">{unit.name}</span>
            {heroClass && <InnateBadge classDef={heroClass} currentStance={unit.stance} />}
          </div>
          <div className="text-[10px] uppercase tracking-wider text-slate-500">
            {heroClass ? heroClass.role : unit.boss ? 'Boss' : unit.elite ? 'Elite' : 'Enemy'} · Move {unit.maxMp} · Init {unit.initiative}
          </div>
        </div>
      </div>
      <HpBar hp={view?.hp ?? unit.hp} maxHp={unit.maxHp} shield={view?.shield ?? unit.shield} />
      <p className="text-[11px] leading-snug text-slate-400">{description}</p>
      {runHero && (
        <div className="space-y-1.5">
          <StatGrid stats={heroStats(runHero)} />
          <div className="flex flex-wrap gap-1">
            {runHero.items.map((it) => (
              <ItemChip key={it.uid} item={it} classId={runHero.classId} />
            ))}
          </div>
        </div>
      )}
      {unit.team === 'enemy' && (
        <p className="text-[10px] leading-snug text-rose-300/80">
          Red hexes: where it can move (filled) and strike (outlined) on its next turn.
        </p>
      )}
      {(unit.attributes.length > 0 || unit.stable || unit.team === 'hero' || unit.block.front > 0 || unit.immortal || unit.dormant || !!unit.immune?.length) && (
        <div className="flex flex-wrap gap-1">
          {unit.team === 'hero' && (
            (unit.maxMalice ?? 0) > 0 ? (
              <span className="rounded border border-rose-400/40 bg-rose-500/10 px-1.5 py-0.5 text-[10px] text-rose-200">
                Malice {unit.malice ?? 0}/{unit.maxMalice}
              </span>
            ) : (unit.maxZeal ?? 0) > 0 ? (
              <span className="rounded border border-purple-400/40 bg-purple-500/10 px-1.5 py-0.5 text-[10px] text-purple-200">
                Zeal {unit.zeal ?? 0}/{unit.maxZeal}
              </span>
            ) : (unit.maxPrep ?? 0) > 0 ? (
              <>
                <span className="rounded border border-emerald-400/40 bg-emerald-500/10 px-1.5 py-0.5 text-[10px] text-emerald-200">
                  Prep {unit.prep ?? 0}/{unit.maxPrep}
                </span>
                <span className="rounded border border-emerald-400/30 bg-emerald-500/10 px-1.5 py-0.5 text-[10px] text-emerald-200">
                  {unit.steady ? 'Steady' : 'Moved'}
                </span>
              </>
            ) : unit.stance ? (
              (() => {
                const st = getStance(unit.stance);
                return (
                  <>
                    <Tooltip
                      content={
                        <div className="space-y-1 text-[11px] text-slate-300">
                          <div className="font-display text-sm" style={{ color: st.color }}>
                            {st.name} Stance
                          </div>
                          <p>{st.description}</p>
                        </div>
                      }
                      width="w-56"
                    >
                      <span
                        className="inline-flex items-center gap-1 rounded border px-1.5 py-0.5 text-[10px] font-semibold"
                        style={{ borderColor: `${st.color}66`, backgroundColor: `${st.color}18`, color: st.color }}
                      >
                        <AbilityIcon icon={st.icon} size={10} />
                        {st.name}
                      </span>
                    </Tooltip>
                    {(unit.pushesThisTurn ?? 0) > 0 && (
                      <span className="rounded border border-orange-400/40 bg-orange-500/10 px-1.5 py-0.5 text-[10px] text-orange-200">
                        Pushes {unit.pushesThisTurn}
                      </span>
                    )}
                  </>
                );
              })()
            ) : (
              <span className="rounded border border-sky-400/40 bg-sky-500/10 px-1.5 py-0.5 text-[10px] text-sky-200">
                Mana {unit.mana}/{unit.maxMana}
              </span>
            )
          )}
          {unit.attributes.map((a) => (
            <Tooltip key={a} content={<p className="text-[11px] text-slate-300">{ATTRIBUTE_INFO[a].text}</p>} width="w-56">
              <span className="rounded border border-amber-300/40 bg-amber-400/10 px-1.5 py-0.5 text-[10px] font-semibold text-amber-200">
                {ATTRIBUTE_INFO[a].name}
              </span>
            </Tooltip>
          ))}
          {unit.team === 'enemy' && (unit.block.front > 0 || unit.block.frontLeft > 0 || unit.block.frontRight > 0) && (
            <Tooltip
              content={<p className="text-[11px] text-slate-300">Chance to block attacks from the front / shield side / weapon side. Hit it from behind.</p>}
              width="w-56"
            >
              <span className="rounded border border-sky-300/40 bg-sky-400/10 px-1.5 py-0.5 text-[10px] font-semibold text-sky-200">
                Block {unit.block.front}/{unit.block.frontLeft}/{unit.block.frontRight}%
              </span>
            </Tooltip>
          )}
          {unit.immune?.map((k) => (
            <Tooltip
              key={k}
              content={<p className="text-[11px] text-slate-300">Resists 90% of {k} damage. Hits that are both physical and magical (enchanted weapons) land in full.</p>}
              width="w-56"
            >
              <span className="rounded border border-indigo-300/50 bg-indigo-400/10 px-1.5 py-0.5 text-[10px] font-semibold text-indigo-200">
                Resist 90%: {k === 'physical' ? 'Physical' : 'Magical'}
                {k === 'physical' && unit.immuneSuppressedBy ? ' (Stripped)' : ''}
              </span>
            </Tooltip>
          ))}
          {unit.resist?.map((r) => (
            <Tooltip key={`res-${r}`} content={<p className="text-[11px] text-slate-300">Takes 50% less {r} damage.</p>} width="w-48">
              <span className="rounded border border-sky-300/40 bg-sky-400/10 px-1.5 py-0.5 text-[10px] font-semibold text-sky-200">
                Resist 50%: {r.charAt(0).toUpperCase() + r.slice(1)}
              </span>
            </Tooltip>
          ))}
          {unit.weak?.map((w) => (
            <Tooltip key={`weak-${w}`} content={<p className="text-[11px] text-slate-300">Takes 50% more {w} damage.</p>} width="w-48">
              <span className="rounded border border-rose-400/50 bg-rose-500/10 px-1.5 py-0.5 text-[10px] font-semibold text-rose-200">
                Weak +50%: {w.charAt(0).toUpperCase() + w.slice(1)}
              </span>
            </Tooltip>
          ))}
          {unit.immortal && (
            <span className="rounded border border-amber-300/50 bg-amber-400/15 px-1.5 py-0.5 text-[10px] font-semibold text-amber-100">Immortal</span>
          )}
          {unit.dormant && <span className="rounded border border-sky-300/50 bg-sky-400/15 px-1.5 py-0.5 text-[10px] font-semibold text-sky-100">Dormant</span>}
          {unit.stable && (
            <Tooltip content={<p className="text-[11px] text-slate-300">Immune to push and pull.</p>} width="w-56">
              <span className="rounded border border-slate-400/40 bg-white/5 px-1.5 py-0.5 text-[10px] font-semibold text-slate-200">Stable</span>
            </Tooltip>
          )}
        </div>
      )}
      {unit.statuses.length > 0 && (
        <div className="flex flex-wrap gap-1">
          {unit.statuses.map((st) => (
            <StatusBadge key={st.id} status={st} />
          ))}
        </div>
      )}
      <div className="flex flex-wrap gap-1.5">
        {unit.abilities.map((a, i) => (
          <Tooltip key={i} content={<AbilityTooltipContent abilityId={a.id} level={a.level} classId={unit.team === 'hero' ? unit.defId : undefined} />} side="top" width="w-64">
            <span className="inline-flex items-center gap-1 rounded border border-white/10 bg-white/[0.04] px-1.5 py-0.5 text-[10px] text-slate-300">
              <AbilityIcon icon={getAbility(a.id).icon} size={12} />
              {getAbility(a.id).name}
              {a.cooldown > 0 && <span className="text-slate-500">({a.cooldown})</span>}
            </span>
          </Tooltip>
        ))}
      </div>
    </div>
  );
}

function HoverInfo({ combat }: { combat: CombatState }) {
  const hoverHex = useGame((s) => s.hoverHex);
  const inspectUnitId = useGame((s) => s.inspectUnitId);
  const telegraphs = useGame((s) => s.telegraphs);
  const hovered = hoverHex ? unitAt(combat, hoverHex) : undefined;
  const found = hovered ?? (inspectUnitId ? getUnit(combat, inspectUnitId) : undefined);
  // Enemies are hidden during deployment.
  const unit = combat.phase === 'DEPLOY' && found?.team === 'enemy' ? undefined : found;
  if (unit && unit.alive) return <UnitDetails unit={unit} />;
  if (combat.phase === 'DEPLOY' && hoverHex && hoverHex.r >= combat.radius - 1)
    return <p className="text-[11px] text-violet-200"><b>Deployment zone</b> — select a hero, then click here to place them.</p>;
  const tile = hoverHex ? combat.tiles[hexKey(hoverHex)] : undefined;
  const feat = hoverHex ? activeFeatureAt(combat, hoverHex) : undefined;
  if (feat) {
    const meta = VAULT_FEATURE_INFO[feat.kind];
    const item = getItem(feat.item.defId);
    return (
      <div className="space-y-1.5 text-[11px]">
        <div className="flex items-center justify-between gap-2">
          <b className="font-display text-sm text-amber-100">{meta.name}</b>
          <span className="rounded border px-1.5 py-0.5 text-[9px] font-bold uppercase" style={{ borderColor: meta.color, color: meta.color }}>
            {meta.tag}
          </span>
        </div>
        <p className="text-emerald-200">{meta.ideal}</p>
        {meta.fallback && <p className="text-rose-300/90">{meta.fallback}</p>}
        <p className="text-amber-200/90">
          Contains: <b>{item.name}</b> — solving it raises a chest a hero must walk onto.
        </p>
      </div>
    );
  }
  const chest = hoverHex ? combat.vault?.chests.find((c) => hexEquals(c.pos, hoverHex)) : undefined;
  if (chest) {
    return (
      <div className="space-y-1.5 text-[11px]">
        <b className="font-display text-sm text-amber-100">Treasure Chest</b>
        <p className="text-amber-200/90">
          Holds <b>{getItem(chest.item.defId).name}</b>. Walk a hero onto this hex to loot it — before the floor gives way.
        </p>
      </div>
    );
  }
  const coin = hoverHex ? combat.vault?.coins.find((c) => hexEquals(c.pos, hoverHex)) : undefined;
  if (coin) {
    return (
      <p className="text-[11px] text-amber-200">
        <b>Gold pile</b> — {coin.gold} gold. Walk a hero over it to pick it up.
      </p>
    );
  }
  const collapsing = !!hoverHex && !!combat.vault?.collapseNext.some((c) => hexEquals(c, hoverHex));
  if (hoverHex && isExitHex(combat, hoverHex)) {
    return (
      <p className="text-[11px] text-emerald-200">
        <b>Exit Portal</b> — step onto this hex to escape the vault safely with your gear and loot.
      </p>
    );
  }
  const windup = hoverHex ? telegraphs.find((t) => t.hexes.some((h) => hexEquals(h, hoverHex))) : undefined;
  if (windup) {
    const caster = getUnit(combat, windup.unitId);
    return (
      <p className="text-[11px] text-orange-200">
        <b>{getAbility(windup.abilityId).name}</b> lands here at the start of {caster?.name ?? 'the boss'}’s next turn. Get clear — or interrupt it:
        knock it off its hex, or deal {windup.breakHp} more damage to it.
      </p>
    );
  }
  if (tile?.terrain === 'lava')
    return (
      <p className="text-[11px] text-orange-200">
        <b>{tile.tempTerrain ? 'Burning Embers' : 'Lava'}</b> — any unit entering takes {LAVA_DAMAGE} damage and Burns. Enemies avoid it… unless you push them in.
        {tile.tempTerrain && (
          <span className="text-orange-300/80"> (Cools in {tile.tempTerrain.turnsLeft} {tile.tempTerrain.turnsLeft === 1 ? 'round' : 'rounds'}.)</span>
        )}
      </p>
    );
  if (tile?.terrain === 'rubble')
    return (
      <p className="text-[11px] text-stone-300">
        <b>Rubble</b> — slow going: entering costs {1 + RUBBLE_EXTRA_MP} MP instead of 1 (flyers glide over).
      </p>
    );
  if (tile?.terrain === 'spikes')
    return (
      <p className="text-[11px] text-slate-200">
        <b>Spikes</b> — any unit stepping or pushed onto it takes {SPIKE_DAMAGE} damage. Enemies avoid it (except the mindless).
      </p>
    );
  if (tile?.terrain === 'barrel')
    return (
      <p className="text-[11px] text-amber-200">
        <b>Oil barrel</b> — {BARREL_TEXT}
      </p>
    );
  if (tile?.terrain === 'ley_conduit')
    return (
      <p className="text-[11px] text-sky-200">
        <b>Ley Conduit</b> — walkable arcane nexus. Standing here at the end of a unit&apos;s turn grants +{LEY_CONDUIT_SHIELD} Shield and +{LEY_CONDUIT_RESOURCE} class resource (or +1 Empower).
      </p>
    );
  if (tile?.terrain === 'storm_pylon')
    return (
      <p className="text-[11px] text-cyan-200">
        <b>Storm Pylon</b> — {STORM_PYLON_TEXT}
      </p>
    );
  if (tile?.terrain === 'brazier')
    return (
      <p className="text-[11px] text-orange-200">
        <b>Toppleable Brazier</b> — {BRAZIER_TEXT}
      </p>
    );
  if (tile?.terrain === 'pit')
    return (
      <p className="text-[11px] text-violet-200">
        <b>Bottomless pit</b> — impassable. Any unit knocked into it is lost instantly (bosses can't be pushed).
      </p>
    );
  if (tile?.terrain === 'pillar')
    return (
      <p className="text-[11px] text-slate-300">
        <b>Stone pillar</b> — blocks movement and line of sight. Units knocked
        into it take {BUMP_DAMAGE} damage. Area spells can be aimed at it to hit everyone around it.
      </p>
    );
  if (hoverHex && trapAt(combat, hoverHex))
    return <p className="text-[11px] text-lime-200">A hidden trap — the next enemy to step here springs it.</p>;
  if (collapsing)
    return (
      <p className="text-[11px] text-orange-300">
        <b>Unstable Floor</b> — collapses into a bottomless pit at the end of this round! Get clear!
      </p>
    );
  return <p className="text-[11px] text-slate-500">Hover a unit or hex for details. Click a unit to pin it.</p>;
}

const LOG_TONE_CLASS: Record<LogTone, string> = {
  info: 'text-slate-400',
  header: 'pt-1 font-display text-violet-300',
  hero: 'text-sky-200',
  enemy: 'text-rose-200/80',
  damage: 'pl-2 text-red-400',
  heal: 'pl-2 text-emerald-400',
  shield: 'pl-2 text-cyan-300',
  status: 'pl-2',
  death: 'font-semibold text-amber-300',
  hazard: 'pl-2 text-orange-400',
  victory: 'pt-1 font-display text-amber-200',
  defeat: 'pt-1 font-display text-rose-400',
};

function CombatLog() {
  const log = useGame((s) => s.log);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (ref.current) ref.current.scrollTop = ref.current.scrollHeight;
  }, [log]);
  return (
    <div ref={ref} className="scroll-thin h-full space-y-0.5 overflow-y-auto pr-1 text-[10.5px] leading-snug text-slate-400">
      {log.map((l) => (
        <div key={l.id} className={LOG_TONE_CLASS[l.tone] ?? ''} style={l.color ? { color: l.color } : undefined}>
          {l.tone === 'death' && <span aria-hidden>☠ </span>}
          {l.text}
        </div>
      ))}
    </div>
  );
}

export function IntelPanel({ width }: { width: number }) {
  const combat = useGame((s) => s.combat);
  const scale = useLayout((s) => s.uiScale);
  const inspectHeight = useLayout((s) => s.inspectHeight);
  const set = useLayout((s) => s.set);
  const toggle = useLayout((s) => s.toggle);
  const startHeight = useRef(inspectHeight);
  const inspectRef = useRef<HTMLElement>(null);
  if (!combat) return null;
  return (
    <aside data-tutorial="intel" className="flex min-h-0 shrink-0 flex-col" style={{ width }}>
      <section ref={inspectRef} className="panel shrink-0 overflow-hidden" style={{ height: inspectHeight, maxHeight: 'calc(100% - 100px)' }}>
        <Zoom scale={scale} className="scroll-thin h-full overflow-y-auto p-3">
          <div className="mb-2 flex items-center justify-between">
            <span className="panel-title">Inspect</span>
            <CollapseButton side="right" label="inspect panel" hotkey="]" onClick={() => toggle('intelOpen')} />
          </div>
          <HoverInfo combat={combat} />
        </Zoom>
      </section>
      <ResizeHandle
        axis="y"
        title="Drag to resize Inspect / Chronicle · double-click to reset"
        onStart={() => {
          // Start from the size actually on screen (it may be capped by a short window).
          startHeight.current = inspectRef.current?.getBoundingClientRect().height ?? inspectHeight;
        }}
        onDrag={(d) => set({ inspectHeight: startHeight.current + d })}
        onReset={() => set({ inspectHeight: 208 })}
      />
      <section className="panel min-h-0 flex-1 overflow-hidden">
        <Zoom scale={scale} className="flex h-full flex-col p-3">
          <div className="panel-title mb-2">Chronicle</div>
          <div className="min-h-0 flex-1">
            <CombatLog />
          </div>
        </Zoom>
      </section>
    </aside>
  );
}
