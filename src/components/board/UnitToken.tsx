import type { CSSProperties } from 'react';
import { getEnemy } from '../../engine/data/enemies';
import { getHeroClass, isHeroClassId } from '../../engine/data/heroes';
import { getStatus } from '../../engine/data/statuses';
import type { Unit } from '../../engine/types';
import { useGame, type UnitView } from '../../store/gameStore';
import { facingAngle, toPixel } from '../../ui/layout';
import { IconGlyph } from '../art/AbilityIcon';
import { EnemyArt } from '../art/EnemyArt';
import { HeroArt } from '../art/HeroArt';

interface Props {
  unit: Unit;
  view: UnitView;
  selected: boolean;
  active: boolean;
  focused: boolean;
  exhausted: boolean;
  previewDamage: number;
  index: number;
}

const BAR_W = 46;

export function UnitToken({ unit, view, selected, active, focused, exhausted, previewDamage, index }: Props) {
  const p = toPixel(view.pos);
  const speed = useGame((s) => s.speed);
  const heroClass = isHeroClassId(unit.defId) ? unit.defId : null;
  const hero = heroClass !== null;
  const color = heroClass ? getHeroClass(heroClass).color : getEnemy(unit.defId).color;
  const ring = hero ? color : '#dc2626';
  const r = unit.boss ? 31 : 26;
  const hpPct = Math.max(0, view.hp / unit.maxHp);
  const afterPct = Math.max(0, (view.hp - previewDamage) / unit.maxHp);
  const shieldPct = Math.min(1, view.shield / unit.maxHp);
  const barY = r + 3;
  const hpColor = hpPct > 0.6 ? '#22c55e' : hpPct > 0.3 ? '#f59e0b' : '#ef4444';
  const lungeStyle = { '--lx': `${view.lunge.x}px`, '--ly': `${view.lunge.y}px` } as CSSProperties;
  const statuses = view.alive ? unit.statuses : [];

  return (
    <g
      style={{ transform: `translate(${p.x}px, ${p.y}px)`, transition: `transform ${Math.round(170 / speed)}ms ease-out` }}
      pointerEvents="none"
    >
      <g className={view.dying ? 'anim-death' : 'anim-summon'}>
        {/* Flyers cast a smaller, fainter shadow so they read as hovering. */}
        <ellipse
          cx="0"
          cy={r - (unit.attributes.includes('flying') ? -2 : 4)}
          rx={r * (unit.attributes.includes('flying') ? 0.55 : 0.85)}
          ry={r * 0.24}
          fill="#000"
          opacity={unit.attributes.includes('flying') ? 0.3 : 0.45}
        />

        {selected && (
          <g className="anim-spin-slow">
            <circle r={r + 6} fill="none" stroke={color} strokeWidth="2" strokeDasharray="6 5" opacity="0.95" />
          </g>
        )}
        {selected && <circle r={r + 6} fill="none" stroke={color} strokeWidth="8" opacity="0.15" />}
        {active && <circle r={r + 5} fill="none" stroke="#fb923c" strokeWidth="3" className="anim-ring-glow" />}
        {focused && <circle r={r + 3} fill="none" stroke="#f8fafc" strokeWidth="1.2" opacity="0.7" />}

        {/* Facing: a pointer on the rim; the back arc stays dark so exposed backs read at a glance. */}
        {view.alive && (
          <g style={{ transform: `rotate(${facingAngle(view.facing)}deg)`, transition: 'transform 160ms ease-out' }}>
            <path d={`M ${r + 10} 0 L ${r - 1} -8 L ${r - 1} 8 Z`} fill={ring} stroke="#05060b" strokeWidth="1.2" strokeLinejoin="round" />
          </g>
        )}
        <circle r={r} fill="url(#tokenBase)" stroke={ring} strokeWidth={unit.boss ? 3 : 2.4} />
        <circle r={r - 3.5} fill="none" stroke={color} strokeWidth="0.8" opacity={hero ? 0.35 : 0.6} />
        {unit.boss && <circle r={r + 2.5} fill="none" stroke="#fbbf24" strokeWidth="1.2" opacity="0.8" />}

        <g key={`l${view.lungeTick}`} className={view.lungeTick ? 'anim-lunge' : undefined} style={lungeStyle}>
          <g className="anim-bob" style={{ animationDelay: `${(index % 5) * -0.45}s` }}>
            <g key={`h${view.hitTick}`} className={view.hitTick ? 'anim-hit-shake' : undefined}>
              <g opacity={exhausted ? 0.55 : 1}>{heroClass ? <HeroArt classId={heroClass} /> : <EnemyArt defId={unit.defId} />}</g>
              {view.hitTick > 0 && <circle r={r - 2} fill="#fff" className="anim-hit-flash" opacity="0" />}
            </g>
          </g>
        </g>
        {view.healTick > 0 && (
          <g key={`heal${view.healTick}`}>
            <circle r={r - 4} fill="#4ade80" opacity="0" className="anim-heal" />
          </g>
        )}

        {/* Attribute badges (top-left of the token). */}
        {view.alive &&
          unit.attributes.map((attr, i) => (
            <g key={attr} transform={`translate(${-r + 2 + i * 15} ${-r + 2})`}>
              <title>{attr === 'flying' ? 'Flying' : 'Big'}</title>
              <circle r="7" fill="#1c1917" stroke="#fbbf24" strokeWidth="1.2" />
              {attr === 'flying' ? (
                <path d="M-4.5 1 Q-2.5 -4 0 0 Q2.5 -4 4.5 1 Q2 -1 0 2 Q-2 -1 -4.5 1 Z" fill="#fde68a" />
              ) : (
                <text y="3" textAnchor="middle" fontSize="8" fontWeight="900" fill="#fde68a">B</text>
              )}
            </g>
          ))}

        {/* HP bar */}
        <g transform={`translate(${-BAR_W / 2} ${barY})`}>
          <rect width={BAR_W} height="8" rx="2" fill="#05060b" stroke="#000" strokeWidth="1" />
          <rect x="1" y="1" width={(BAR_W - 2) * hpPct} height="6" rx="1.5" fill={hpColor} style={{ transition: 'width 250ms' }} />
          {previewDamage > 0 && (
            <rect
              x={1 + (BAR_W - 2) * afterPct}
              y="1"
              width={(BAR_W - 2) * (hpPct - afterPct)}
              height="6"
              fill="#fecaca"
              className="anim-danger"
            />
          )}
          {view.shield > 0 && (
            <rect x="1" y="1" width={(BAR_W - 2) * shieldPct} height="6" rx="1.5" fill="#38bdf8" opacity="0.55" />
          )}
          <text
            x={BAR_W / 2}
            y="6.6"
            textAnchor="middle"
            fontSize="7"
            fontWeight="800"
            fill="#fff"
            stroke="#000"
            strokeWidth="2"
            paintOrder="stroke"
          >
            {view.hp}
          </text>
        </g>

        {view.shield > 0 && (
          <g transform={`translate(${-BAR_W / 2 - 7} ${barY + 4})`}>
            <path d="M0 -7 L6 -5 V0 C6 4 3 6 0 7.5 C-3 6 -6 4 -6 0 V-5 Z" fill="#0c4a6e" stroke="#7dd3fc" strokeWidth="1.2" />
            <text y="2.5" textAnchor="middle" fontSize="7" fontWeight="800" fill="#e0f2fe">
              {view.shield}
            </text>
          </g>
        )}

        {hero && view.alive && (
          <>
            <g transform={`translate(${r - 2} ${-r + 4})`}>
              <circle r="7" fill="#083344" stroke="#22d3ee" strokeWidth="1.2" />
              <text y="2.6" textAnchor="middle" fontSize="7.5" fontWeight="800" fill="#cffafe">
                {unit.mp}
              </text>
            </g>
            <g transform={`translate(${-r + 1} ${-r + 3})`}>
              {Array.from({ length: Math.max(unit.maxAp, unit.ap) }, (_, i) => (
                <rect
                  key={i}
                  x={i * 7 - 3}
                  y="-3"
                  width="5"
                  height="5"
                  transform={`rotate(45 ${i * 7 - 0.5} -0.5)`}
                  fill={i < unit.ap ? '#fcd34d' : '#1e2235'}
                  stroke="#000"
                  strokeWidth="0.6"
                />
              ))}
            </g>
          </>
        )}

        {statuses.length > 0 && (
          <g transform={`translate(${-((statuses.length - 1) * 11) / 2} ${-r - 7})`}>
            {statuses.map((st, i) => {
              const def = getStatus(st.id);
              return (
                <g key={st.id} transform={`translate(${i * 11} 0)`}>
                  <circle r="5.5" fill="#0b0d14" stroke={def.color} strokeWidth="1.1" />
                  <IconGlyph icon={def.icon} size={7.5} color={def.color} />
                </g>
              );
            })}
          </g>
        )}
      </g>
    </g>
  );
}
