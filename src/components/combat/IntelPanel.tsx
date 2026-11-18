import { useEffect, useRef } from 'react';
import { getAbility } from '../../engine/data/abilities';
import { BUMP_DAMAGE, LAVA_DAMAGE, RUBBLE_EXTRA_MP, SPIKE_DAMAGE } from '../../engine/data/constants';
import { BARREL_TEXT } from '../../engine/combos';
import { getEnemy } from '../../engine/data/enemies';
import { getHeroClass, isHeroClassId } from '../../engine/data/heroes';
import { ATTRIBUTE_INFO } from '../../engine/describe';
import { hexEquals, hexKey } from '../../engine/hex';
import { getUnit, trapAt, unitAt } from '../../engine/state';
import type { CombatState, LogTone, Unit } from '../../engine/types';
import { useGame } from '../../store/gameStore';
import { AbilityIcon } from '../art/AbilityIcon';
import { AbilityTooltipContent } from '../ui/AbilityTooltip';
import { HpBar } from '../ui/Bars';
import { ItemChip, StatGrid } from '../ui/ItemChip';
import { heroStats } from '../../engine/stats';
import { Portrait } from '../ui/Portrait';
import { StatusBadge } from '../ui/StatusBadge';
import { Tooltip } from '../ui/Tooltip';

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
          <div className="font-display text-sm text-slate-100">{unit.name}</div>
          <div className="text-[10px] uppercase tracking-wider text-slate-500">
            {heroClass ? heroClass.role : unit.boss ? 'Boss' : 'Enemy'} · Move {unit.maxMp} · Init {unit.initiative}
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
              <ItemChip key={it.uid} item={it} />
            ))}
          </div>
        </div>
      )}
      {unit.team === 'enemy' && (
        <p className="text-[10px] leading-snug text-rose-300/80">
          Red hexes: where it can move (filled) and strike (outlined) on its next turn.
        </p>
      )}
      {(unit.attributes.length > 0 || unit.stable || unit.team === 'hero' || unit.block.front > 0 || unit.immortal || unit.dormant) && (
        <div className="flex flex-wrap gap-1">
          {unit.team === 'hero' && (
            <span className="rounded border border-sky-400/40 bg-sky-500/10 px-1.5 py-0.5 text-[10px] text-sky-200">
              Mana {unit.mana}/{unit.maxMana}
            </span>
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
          <Tooltip key={i} content={<AbilityTooltipContent abilityId={a.id} level={a.level} />} side="top" width="w-64">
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
        <b>Lava</b> — any unit entering takes {LAVA_DAMAGE} damage and Burns. Enemies avoid it… unless you push them in.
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
  if (tile?.terrain === 'pit')
    return (
      <p className="text-[11px] text-violet-200">
        <b>Bottomless pit</b> — impassable. Any unit knocked into it is lost instantly (bosses can't be pushed).
      </p>
    );
  if (tile?.terrain === 'pillar')
    return (
      <p className="text-[11px] text-slate-300">
        <b>Stone pillar</b> — blocks movement and line of sight. Units knocked into it take {BUMP_DAMAGE} damage.
      </p>
    );
  if (hoverHex && trapAt(combat, hoverHex))
    return <p className="text-[11px] text-lime-200">A hidden trap — the next enemy to step here springs it.</p>;
  return <p className="text-[11px] text-slate-500">Hover a unit or hex for details. Click an enemy to pin it.</p>;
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

export function IntelPanel() {
  const combat = useGame((s) => s.combat);
  if (!combat) return null;
  return (
    <aside className="flex min-h-0 w-72 shrink-0 flex-col gap-3">
      <section className="panel scroll-thin h-52 shrink-0 overflow-y-auto p-3">
        <div className="panel-title mb-2">Inspect</div>
        <HoverInfo combat={combat} />
      </section>
      <section className="panel flex min-h-0 flex-1 flex-col p-3">
        <div className="panel-title mb-2">Chronicle</div>
        <div className="min-h-0 flex-1">
          <CombatLog />
        </div>
      </section>
    </aside>
  );
}
