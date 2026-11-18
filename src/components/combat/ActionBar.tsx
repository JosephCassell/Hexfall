import { getAbility } from '../../engine/data/abilities';
import { getHeroClass, isHeroClassId } from '../../engine/data/heroes';
import { activeUnit, getUnit, statusFlags } from '../../engine/state';
import { guardIssue } from '../../engine/combat';
import { reactionAbilityIndex } from '../../engine/formulas';
import { canCast } from '../../engine/targeting';
import { useGame } from '../../store/gameStore';
import { AbilityIcon } from '../art/AbilityIcon';
import { AbilityTooltipContent, ApPips, LevelStars, ManaPips } from '../ui/AbilityTooltip';
import { Portrait } from '../ui/Portrait';
import { Tooltip } from '../ui/Tooltip';

export function ActionBar() {
  const combat = useGame((s) => s.combat);
  const selectedUnitId = useGame((s) => s.selectedUnitId);
  const selectedAbility = useGame((s) => s.selectedAbility);
  const isAnimating = useGame((s) => s.isAnimating);
  const selectAbility = useGame((s) => s.selectAbility);
  const undoMove = useGame((s) => s.undoMove);
  const guard = useGame((s) => s.guard);
  if (!combat) return null;
  const unit = selectedUnitId ? getUnit(combat, selectedUnitId) : undefined;
  const turnUnit = activeUnit(combat);
  const deploying = combat.phase === 'DEPLOY';
  const locked = isAnimating || deploying || !turnUnit || turnUnit.id !== unit?.id;

  if (!unit || !unit.alive || !isHeroClassId(unit.defId)) {
    const waiting = turnUnit && turnUnit.team === 'enemy' ? `${turnUnit.name} is acting…` : isAnimating ? 'Resolving…' : 'Waiting…';
    return (
      <div className="panel mx-3 mb-3 flex h-[92px] items-center justify-center text-sm text-slate-500">{waiting}</div>
    );
  }
  const cls = getHeroClass(unit.defId);
  const flags = statusFlags(unit);

  return (
    <div className="panel mx-3 mb-3 flex items-center gap-4 px-4 py-3">
      <div className="flex items-center gap-3 pr-2">
        <Portrait defId={unit.defId} size={56} />
        <div className="leading-tight">
          <div className="font-display text-base text-slate-100">{unit.name}</div>
          <div className="text-[10px] uppercase tracking-wider" style={{ color: cls.color }}>
            {cls.name} · {cls.role}
          </div>
          <div className="mt-1 flex gap-3 text-[11px]">
            <span className="text-amber-300">
              AP <b>{unit.ap}</b>/{unit.maxAp}
            </span>
            <span className="text-cyan-300" title="Each move costs 1 AP and goes up to this many hexes">
              Move <b>{unit.mp}</b> hex
            </span>
            <span className="text-sky-300" title="Mana: +1 at the start of each turn (max 3). Powerful abilities cost mana.">
              Mana <b>{unit.mana}</b>/{unit.maxMana}
            </span>
            <span className="text-violet-300">
              Init <b>{unit.initiative}</b>
            </span>
            {flags.preventsAction && <span className="text-yellow-300">Can't act</span>}
            {flags.preventsMove && <span className="text-lime-300">Can't move</span>}
          </div>
        </div>
      </div>

      <div className="h-14 w-px bg-white/10" />

      <div className="flex flex-1 items-center gap-2.5">
        {unit.abilities.map((inst, i) => {
          const def = getAbility(inst.id);
          const check = canCast(unit, i);
          const active = selectedAbility === i;
          const disabled = locked || !check.ok;
          return (
            <Tooltip key={`${inst.id}-${i}`} content={<AbilityTooltipContent abilityId={inst.id} level={inst.level} />}>
              <button
                type="button"
                disabled={disabled}
                onClick={() => selectAbility(i)}
                className={`group relative flex h-[68px] w-[104px] flex-col items-center justify-center gap-1 rounded-lg border transition-all ${
                  active
                    ? 'border-amber-300 bg-amber-400/15 shadow-[0_0_20px_-4px_rgba(251,191,36,0.8)]'
                    : 'border-white/10 bg-gradient-to-b from-white/[0.06] to-white/[0.01] hover:-translate-y-0.5 hover:border-violet-400/60'
                } ${disabled ? 'opacity-45 grayscale' : ''}`}
              >
                <span className="absolute left-1.5 top-1 text-[9px] font-bold text-slate-500">{i + 1}</span>
                <span className="absolute right-1.5 top-1.5 flex items-center gap-1">
                  <ManaPips cost={def.manaCost} />
                  <ApPips cost={def.apCost} />
                </span>
                {!check.ok && check.reason === 'Not enough mana' && !locked && (
                  <span className="absolute inset-x-0 bottom-3 text-[8px] font-bold uppercase text-sky-300">Need mana</span>
                )}
                <span className={active ? 'text-amber-200' : 'text-violet-200'}>
                  <AbilityIcon icon={def.icon} size={24} />
                </span>
                <span className="max-w-full truncate px-1 text-[10px] font-semibold text-slate-200">{def.name}</span>
                <span className="absolute bottom-0.5 text-[8px]">
                  <LevelStars level={inst.level} />
                </span>
                {inst.cooldown > 0 && (
                  <span className="absolute inset-0 flex items-center justify-center rounded-lg bg-black/70 font-display text-xl text-slate-200">
                    {inst.cooldown}
                  </span>
                )}
              </button>
            </Tooltip>
          );
        })}
        {Array.from({ length: Math.max(0, 4 - unit.abilities.length) }, (_, i) => (
          <div
            key={`empty-${i}`}
            className="flex h-[68px] w-[104px] items-center justify-center rounded-lg border border-dashed border-white/10 text-[10px] text-slate-600"
          >
            Empty slot
          </div>
        ))}
      </div>

      {!deploying && (
        <button
          type="button"
          onClick={undoMove}
          disabled={locked || combat.undo.length === 0}
          title="Undo your last move or missed attack (Z). Attacks that hit a unit can't be undone."
          className="flex h-[68px] w-[92px] shrink-0 flex-col items-center justify-center gap-1 rounded-lg border border-cyan-400/30 bg-cyan-500/[0.06] text-[10px] font-semibold text-cyan-100 transition-all enabled:hover:-translate-y-0.5 enabled:hover:border-cyan-300 disabled:opacity-35"
        >
          <span className="text-lg leading-none">↶</span>
          Undo
          <span className="text-[8px] font-normal text-cyan-300/70">Z</span>
        </button>
      )}

      {!deploying && (() => {
        const issue = locked ? 'Not your turn' : guardIssue(combat, unit.id);
        const reaction = reactionAbilityIndex(unit);
        const reactionName = reaction >= 0 ? getAbility(unit.abilities[reaction].id).name : null;
        return (
          <Tooltip
            content={
              <div className="space-y-1 text-[11px] text-slate-300">
                <div className="font-display text-sm text-sky-200">Guard (G)</div>
                <p>
                  End this hero&apos;s turn on watch. Each leftover AP becomes one reaction: when an enemy moves within range,
                  {reactionName ? <b className="text-slate-100"> {reactionName}</b> : ' their basic attack'} strikes it, free of cost.
                </p>
                <p className="text-slate-500">Lasts until the hero&apos;s next turn. Each guard reacts once per enemy move.</p>
                {issue && <p className="text-rose-300">{issue}</p>}
              </div>
            }
            width="w-64"
          >
            <button
              type="button"
              onClick={guard}
              disabled={!!issue}
              className="flex h-[68px] w-[92px] shrink-0 flex-col items-center justify-center gap-1 rounded-lg border border-sky-400/30 bg-sky-500/[0.06] text-[10px] font-semibold text-sky-100 transition-all enabled:hover:-translate-y-0.5 enabled:hover:border-sky-300 disabled:opacity-35"
            >
              <AbilityIcon icon="target" size={18} />
              Guard{!issue && unit.ap > 0 ? ` ×${unit.ap}` : ''}
              <span className="text-[8px] font-normal text-sky-300/70">G</span>
            </button>
          </Tooltip>
        );
      })()}

      <div className="hidden max-w-[220px] text-[11px] leading-snug text-slate-500 xl:block">
        {deploying
          ? `Deploying ${unit.name}: click a violet hex to place them, or a hero to swap. Use the arrows to set facing. Start the battle when ready.`
          : selectedAbility !== null
            ? 'Hover a highlighted hex to preview area, knockback and damage. Click to cast. Right-click to cancel.'
            : unit.canTurn
              ? 'Click an arrow around your hero to choose where they face. Attacking locks facing toward the target.'
              : unit.ap > 0
                ? 'Moving costs 1 AP (cyan hexes). Leftover AP can be saved for Guard (G): reaction attacks on enemy turns.'
                : 'Out of action points. End the turn.'}
      </div>
    </div>
  );
}
