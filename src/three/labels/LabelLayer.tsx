/**
 * Every text/HUD element of the 3D board, as ordinary DOM in the app's React tree:
 * unit HP/status bars, ability-preview chips, the "why invalid" label, the move step count.
 * Positioned each frame by LabelProjector; sits below the HUD panels and never takes clicks.
 */

import { getStatus } from '../../engine/data/statuses';
import { hexKey, type Hex } from '../../engine/hex';
import { getUnit } from '../../engine/state';
import { VAULT_FEATURE_INFO } from '../../engine/vault';
import type { CombatState, Outcome } from '../../engine/types';
import type { BoardOverlays } from '../../components/board/useBoardOverlays';
import { useGame, type FloatTone } from '../../store/gameStore';
import { hexToWorld } from '../../ui/layout';
import { BOSS_SCALE } from '../units/Unit3D';
import { UnitInfo } from '../units/UnitInfo';
import type { V3 } from './registry';
import { ScreenLabel } from './ScreenLabel';
import { isHeroClassId } from '../../engine/data/heroes';

function at(h: Hex, y: number): V3 {
  const w = hexToWorld(h);
  return [w.x, y, w.z];
}

function chipsFor(o: Outcome): { text: string; bg: string; border: string }[] {
  const chips: { text: string; bg: string; border: string }[] = [];
  const total = o.damage + o.absorbed;
  if (total > 0) chips.push({ text: `-${total}`, bg: '#7f1d1d', border: '#f87171' });
  if (o.immune) chips.push({ text: 'Resisted', bg: '#1e1b4b', border: '#a5b4fc' });
  if (o.heal > 0) chips.push({ text: `+${o.heal}`, bg: '#14532d', border: '#4ade80' });
  if (o.shield > 0) chips.push({ text: `+${o.shield}◈`, bg: '#0c4a6e', border: '#7dd3fc' });
  for (const st of o.statuses) chips.push({ text: getStatus(st).name, bg: '#1e1b2e', border: getStatus(st).color });
  if (o.backstab) chips.push({ text: 'Backstab', bg: '#3b0764', border: '#e879f9' });
  if (o.crit) chips.push({ text: 'Crit', bg: '#78350f', border: '#fbbf24' });
  else if (o.critChance !== undefined) chips.push({ text: `${Math.round(o.critChance * 100)}% Crit`, bg: '#451a03', border: '#f59e0b' });
  if (o.killed) chips.push({ text: 'KO', bg: '#000', border: '#fbbf24' });
  if (o.hitChance !== undefined) chips.push({ text: `${Math.round(o.hitChance * 100)}%`, bg: '#1e293b', border: '#94a3b8' });
  return chips;
}

const FLOAT_STYLE: Record<FloatTone, { color: string; size: number; display?: boolean }> = {
  damage: { color: '#f87171', size: 17 },
  heavy: { color: '#ef4444', size: 24 },
  heal: { color: '#4ade80', size: 17 },
  shield: { color: '#7dd3fc', size: 12 },
  status: { color: '#e2e8f0', size: 11 },
  info: { color: '#e2e8f0', size: 11 },
  ability: { color: '#fdba74', size: 12, display: true },
};

/** Floating combat text pinned above a unit's head or a hex; rises and fades (CSS), stacked by `lift` px. */
function Floats({ heightOf }: { heightOf: (h: Hex) => number }) {
  const fx = useGame((s) => s.fx);
  return (
    <>
      {fx.map((f) => {
        if (f.kind !== 'float' && f.kind !== 'hexFloat') return null;
        const st = FLOAT_STYLE[f.tone];
        const inner = (
          <div style={{ transform: `translateY(${-14 - f.lift}px)` }}>
            <div
              className={`anim-float whitespace-nowrap font-black ${st.display ? 'font-display tracking-widest' : ''}`}
              style={{ color: f.color ?? st.color, fontSize: st.size, textShadow: '0 0 3px #05060b, 0 0 3px #05060b, 0 1px 0 #05060b' }}
            >
              {f.tone === 'ability' ? f.text.toUpperCase() : f.text}
            </div>
          </div>
        );
        return f.kind === 'float' ? (
          <ScreenLabel key={f.id} anchor={`unit:${f.unitId}`}>
            {inner}
          </ScreenLabel>
        ) : (
          <ScreenLabel key={f.id} at={at(f.at, heightOf(f.at))} lift={0.8}>
            {inner}
          </ScreenLabel>
        );
      })}
    </>
  );
}

export function LabelLayer({ combat, o, heightOf }: { combat: CombatState; o: BoardOverlays; heightOf: (h: Hex) => number }) {
  const view = useGame((s) => s.view);
  const hoverHex = useGame((s) => s.hoverHex);
  const hiddenLoot = useGame((s) => s.hiddenLoot);
  const deploying = combat.phase === 'DEPLOY';
  const units = combat.units.filter((u) => {
    const v = view[u.id];
    return v && v.alive && !v.dying && !(deploying && u.team === 'enemy');
  });

  return (
    <div className="pointer-events-none absolute inset-0 isolate z-[5] overflow-hidden">
      {units.map((u) => (
        <ScreenLabel key={u.id} anchor={`unit:${u.id}`}>
          <UnitInfo unit={u} view={view[u.id]} hero={isHeroClassId(u.defId)} previewDamage={o.preview?.outcomes[u.id]?.damage ?? 0} />
        </ScreenLabel>
      ))}

      {o.preview &&
        Object.entries(o.preview.outcomes).map(([id, out]) => {
          const u = getUnit(combat, id);
          if (!u) return null;
          const chipAt = out.pushedTo ?? u.pos;
          // The Colossus's horns reach above the generic boss offset. Stack the
          // prediction above his nameplate in screen space at every camera pitch.
          const abovePlate = u.defId === 'colossus' && !out.pushedTo;
          const lift = (u.boss ? BOSS_SCALE * 2.0 : 1.55) + (u.attributes.includes('flying') ? 0.26 : 0) + 0.45;
          const chips = chipsFor(out);
          const end = out.pushPath[out.pushPath.length - 1];
          return (
            <div key={id}>
              {chips.length > 0 && (
                <ScreenLabel at={at(chipAt, heightOf(chipAt))} anchor={abovePlate ? `unit:${u.id}` : undefined} lift={abovePlate ? 0 : lift}>
                  <div className={`flex gap-0.5 whitespace-nowrap ${abovePlate ? '-translate-y-8' : ''}`}>
                    {chips.map((c, i) => (
                      <span key={i} className="rounded border px-1 text-[10px] font-black leading-[14px] text-white" style={{ background: c.bg, borderColor: c.border }}>
                        {c.text}
                      </span>
                    ))}
                  </div>
                </ScreenLabel>
              )}
              {out.bumped && end && (
                <ScreenLabel at={at(end, heightOf(end))} lift={0.5}>
                  <span className="text-lg font-black text-yellow-300 [text-shadow:0_0_4px_#92400e]">✸</span>
                </ScreenLabel>
              )}
            </div>
          );
        })}

      {o.preview?.barrelPushes?.map((bp, i) => {
        if (!bp.bumped) return null;
        const end = bp.path[bp.path.length - 1] ?? bp.from;
        return (
          <ScreenLabel key={`bb-${i}`} at={at(end, heightOf(end))} lift={0.5}>
            <span className="text-lg font-black text-yellow-300 [text-shadow:0_0_4px_#92400e]">✸</span>
          </ScreenLabel>
        );
      })}

      {o.hoverIssue && hoverHex && (
        <>
          {o.hoverIssue.blocker && (
            <ScreenLabel at={at(o.hoverIssue.blocker, heightOf(o.hoverIssue.blocker))} lift={1.0}>
              <span className="text-2xl font-black leading-none text-rose-400 [text-shadow:0_0_4px_#000]">✕</span>
            </ScreenLabel>
          )}
          <ScreenLabel at={at(hoverHex, heightOf(hoverHex))} lift={1.9}>
            <div className="flex items-center gap-1 whitespace-nowrap rounded-md border border-rose-400 bg-[#1c0a12] px-1.5 py-0.5 text-[10px] font-extrabold text-rose-100">
              <span aria-hidden>⊘</span>
              {o.hoverIssue.text}
            </div>
          </ScreenLabel>
        </>
      )}

      {combat.vault?.features
        .filter((f) => f.state === 'active')
        .map((f) => {
          const meta = VAULT_FEATURE_INFO[f.kind];
          return (
            <ScreenLabel key={f.id} at={at(f.pos, heightOf(f.pos))} lift={1.1}>
              <span
                className="whitespace-nowrap rounded border px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-white shadow"
                style={{ background: 'rgba(10, 12, 22, 0.85)', borderColor: meta.color, color: meta.color }}
              >
                {meta.tag}
              </span>
            </ScreenLabel>
          );
        })}

      {combat.vault?.chests.filter((c) => !hiddenLoot.includes(c.id)).map((c) => (
        <ScreenLabel key={c.id} at={at(c.pos, heightOf(c.pos))} lift={1.25}>
          <span
            className="whitespace-nowrap rounded border px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider shadow"
            style={{ background: 'rgba(10, 12, 22, 0.85)', borderColor: '#fbbf24', color: '#fcd34d' }}
          >
            Loot
          </span>
        </ScreenLabel>
      ))}

      {o.preview?.vaultOutcomes?.map((vo) => (
        <ScreenLabel key={`vo-${vo.featureId}`} at={at(vo.pos, heightOf(vo.pos))} lift={1.5}>
          <span
            className="whitespace-nowrap rounded border px-1.5 py-0.5 text-[10px] font-black text-white shadow"
            style={
              vo.outcome === 'claimed'
                ? { background: '#14532d', borderColor: '#4ade80' }
                : { background: '#7f1d1d', borderColor: '#f87171' }
            }
          >
            {vo.outcome === 'claimed' ? 'Unlock (Free)' : `Smash (-${vo.damage ?? 6} HP, Curse)`}
          </span>
        </ScreenLabel>
      ))}

      <Floats heightOf={heightOf} />

      {o.movePath && o.movePath.length > 0 && (
        <ScreenLabel key={hexKey(o.movePath[o.movePath.length - 1])} at={at(o.movePath[o.movePath.length - 1], heightOf(o.movePath[o.movePath.length - 1]))} lift={0.1}>
          <div className="flex h-5 w-5 items-center justify-center rounded-full border border-cyan-400 bg-cyan-950 text-[10px] font-black text-cyan-100">
            {o.movePath.length}
          </div>
        </ScreenLabel>
      )}
    </div>
  );
}
