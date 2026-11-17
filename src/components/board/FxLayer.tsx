import type { CSSProperties, ReactNode } from 'react';
import type { Point } from '../../engine/hex';
import type { ProjectileKind, VfxKind } from '../../engine/types';
import { useGame, type Fx, type FloatTone } from '../../store/gameStore';
import { PROJECTILE_COLORS, VFX_COLORS } from '../../ui/layout';

function ProjectileShape({ kind }: { kind: ProjectileKind }) {
  const c = PROJECTILE_COLORS[kind];
  switch (kind) {
    case 'arrow':
    case 'bone':
      return (
        <g>
          <line x1="-16" y1="0" x2="8" y2="0" stroke={kind === 'bone' ? '#d6d3d1' : '#a16207'} strokeWidth="2" />
          <path d="M8 -4 L15 0 L8 4 Z" fill={c} />
          <path d="M-16 0 L-20 -4 M-16 0 L-20 4 M-12 0 L-16 -4 M-12 0 L-16 4" stroke={kind === 'bone' ? '#a8a29e' : '#4ade80'} strokeWidth="1.5" />
        </g>
      );
    case 'dagger':
      return (
        <g className="anim-spin-fill">
          <path d="M-9 0 L6 -3 L12 0 L6 3 Z" fill="#e2e8f0" stroke="#475569" strokeWidth="0.8" />
          <rect x="-12" y="-2" width="4" height="4" fill="#7f1d1d" />
        </g>
      );
    case 'hook':
      return (
        <g>
          <line x1="-30" y1="0" x2="4" y2="0" stroke="#64748b" strokeWidth="2" strokeDasharray="4 2" />
          <path d="M4 0 Q12 0 12 -6 M4 0 Q12 0 12 6" stroke={c} strokeWidth="2.4" fill="none" strokeLinecap="round" />
        </g>
      );
    case 'frost':
      return (
        <g filter="url(#glow)">
          <path d="M-14 0 L0 -5 L12 0 L0 5 Z" fill="#cffafe" stroke={c} strokeWidth="1.2" />
          <path d="M-22 0 H-12" stroke={c} strokeWidth="2" opacity="0.6" />
        </g>
      );
    case 'fireball':
      return (
        <g filter="url(#glow)">
          <path d="M-26 0 Q-14 -8 0 -7 L0 7 Q-14 8 -26 0 Z" fill="#f97316" opacity="0.55" />
          <circle r="8" fill="#fb923c" />
          <circle r="4.5" cx="1.5" fill="#fef08a" />
        </g>
      );
    case 'holy':
      return (
        <g filter="url(#glow)">
          <circle r="7" fill="#fde68a" opacity="0.5" />
          <path d="M0 -7 L2 -2 L7 0 L2 2 L0 7 L-2 2 L-7 0 L-2 -2 Z" fill="#fffbeb" />
        </g>
      );
    case 'lightning':
      return <circle r="4" fill="#dbeafe" filter="url(#glow)" />;
    case 'shadow':
    case 'void':
      return (
        <g filter="url(#glow)">
          <path d="M-22 0 Q-10 -6 0 -6 L0 6 Q-10 6 -22 0 Z" fill={c} opacity="0.45" />
          <circle r="7" fill={c} opacity="0.85" />
          <circle r="3.5" fill="#0b0420" />
        </g>
      );
  }
}

function Projectile({ from, to, kind, duration }: { from: Point; to: Point; kind: ProjectileKind; duration: number }) {
  const angle = (Math.atan2(to.y - from.y, to.x - from.x) * 180) / Math.PI;
  if (kind === 'lightning') {
    const segs = 7;
    const nx = -(to.y - from.y);
    const ny = to.x - from.x;
    const len = Math.hypot(nx, ny) || 1;
    const pts: string[] = [];
    for (let i = 0; i <= segs; i++) {
      const t = i / segs;
      const off = i === 0 || i === segs ? 0 : (i % 2 ? 1 : -1) * 7;
      pts.push(`${from.x + (to.x - from.x) * t + (nx / len) * off},${from.y + (to.y - from.y) * t + (ny / len) * off}`);
    }
    return (
      <g className="anim-zap" style={{ animationDuration: `${duration}ms` }} filter="url(#glow)">
        <polyline points={pts.join(' ')} fill="none" stroke="#bfdbfe" strokeWidth="3" strokeLinejoin="round" />
        <polyline points={pts.join(' ')} fill="none" stroke="#fff" strokeWidth="1.2" strokeLinejoin="round" />
      </g>
    );
  }
  const style = {
    '--fx': `${from.x}px`,
    '--fy': `${from.y}px`,
    '--tx': `${to.x}px`,
    '--ty': `${to.y}px`,
    '--dur': `${duration}ms`,
  } as CSSProperties;
  return (
    <g className="anim-projectile" style={style}>
      <g transform={`rotate(${angle})`}>
        <ProjectileShape kind={kind} />
      </g>
    </g>
  );
}

function Vfx({ vfx, angle, delay }: { vfx: VfxKind; angle: number; delay: number }) {
  const c = VFX_COLORS[vfx];
  const d: CSSProperties = { animationDelay: `${delay}ms` };
  let body: ReactNode;
  switch (vfx) {
    case 'slash':
      body = (
        <g transform={`rotate(${angle - 45})`}>
          <path d="M-20 -14 Q4 -10 18 16" fill="none" stroke={c} strokeWidth="4" strokeLinecap="round" className="anim-slash" style={d} />
          <path d="M-14 -18 Q8 -12 20 8" fill="none" stroke="#fda4af" strokeWidth="2" strokeLinecap="round" className="anim-slash" style={d} />
        </g>
      );
      break;
    case 'smash':
      body = (
        <>
          <circle r="22" fill="none" stroke={c} strokeWidth="4" className="anim-aoe" style={d} />
          <path d="M0 -16 L4 -5 L15 -6 L7 2 L12 13 L0 6 L-12 13 L-7 2 L-15 -6 L-4 -5 Z" fill="#fde68a" className="anim-burst" style={d} />
        </>
      );
      break;
    case 'fire':
      body = (
        <>
          <circle r="24" fill="#f97316" opacity="0.5" className="anim-aoe" style={d} />
          <path d="M0 -18 Q8 -6 5 2 Q12 -2 12 6 Q10 16 0 16 Q-10 16 -12 6 Q-12 -2 -5 2 Q-8 -6 0 -18 Z" fill="#fbbf24" className="anim-burst" style={d} />
        </>
      );
      break;
    case 'frost':
      body = (
        <g className="anim-burst" style={d}>
          {[0, 60, 120].map((a) => (
            <path key={a} d="M0 -20 L3 0 L0 20 L-3 0 Z" fill="#cffafe" stroke={c} strokeWidth="1" transform={`rotate(${a})`} />
          ))}
          <circle r="22" fill="none" stroke={c} strokeWidth="2" />
        </g>
      );
      break;
    case 'holy':
      body = (
        <>
          <rect x="-8" y="-60" width="16" height="70" fill="#fef3c7" opacity="0.5" className="anim-hit-flash" style={d} />
          <circle r="22" fill="none" stroke={c} strokeWidth="3" className="anim-aoe" style={d} />
        </>
      );
      break;
    case 'heal':
      body = (
        <>
          <circle r="20" fill="#4ade80" opacity="0.25" className="anim-aoe" style={d} />
          {[-10, 0, 10].map((x, i) => (
            <path
              key={x}
              d={`M${x} ${4 - i * 4} v-8 M${x - 4} ${-i * 4} h8`}
              stroke="#bbf7d0"
              strokeWidth="2.4"
              strokeLinecap="round"
              className="anim-sparkle"
              style={{ animationDelay: `${delay + i * 90}ms` }}
            />
          ))}
        </>
      );
      break;
    default:
      body = (
        <>
          <circle r="24" fill={c} opacity="0.3" className="anim-aoe" style={d} />
          <circle r="16" fill="none" stroke={c} strokeWidth="3" className="anim-aoe" style={{ animationDelay: `${delay + 80}ms` }} />
        </>
      );
  }
  return <g>{body}</g>;
}

const FLOAT_STYLE: Record<FloatTone, { fill: string; size: number; font?: string }> = {
  damage: { fill: '#f87171', size: 16 },
  heavy: { fill: '#ef4444', size: 22 },
  heal: { fill: '#4ade80', size: 16 },
  shield: { fill: '#7dd3fc', size: 11 },
  status: { fill: '#e2e8f0', size: 10 },
  info: { fill: '#e2e8f0', size: 10 },
  ability: { fill: '#fdba74', size: 11, font: 'var(--font-display)' },
};

function FxItem({ fx }: { fx: Fx }) {
  switch (fx.kind) {
    case 'projectile':
      return <Projectile from={fx.from} to={fx.to} kind={fx.projectile} duration={fx.duration} />;
    case 'float': {
      const st = FLOAT_STYLE[fx.tone];
      return (
        <g transform={`translate(${fx.at.x} ${fx.at.y - 30})`}>
          <text
            className="anim-float"
            textAnchor="middle"
            fontSize={st.size}
            fontWeight="900"
            fontFamily={st.font}
            fill={fx.color ?? st.fill}
            stroke="#05060b"
            strokeWidth="3.5"
            paintOrder="stroke"
            letterSpacing={fx.tone === 'ability' ? 1.5 : 0}
          >
            {fx.tone === 'ability' ? fx.text.toUpperCase() : fx.text}
          </text>
        </g>
      );
    }
    case 'vfx':
      return (
        <g transform={`translate(${fx.at.x} ${fx.at.y})`}>
          <Vfx vfx={fx.vfx} angle={fx.angle} delay={fx.delay} />
        </g>
      );
    case 'bump':
      return (
        <g transform={`translate(${fx.at.x} ${fx.at.y})`}>
          <path
            d="M0 -14 L3 -5 L13 -8 L6 0 L13 9 L3 5 L0 14 L-3 5 L-13 9 L-6 0 L-13 -8 L-3 -5 Z"
            fill="#fde047"
            stroke="#b45309"
            strokeWidth="1"
            className="anim-burst"
          />
        </g>
      );
    case 'poof':
      return (
        <g transform={`translate(${fx.at.x} ${fx.at.y})`}>
          <g className="anim-poof">
            <circle r="18" fill={fx.color} opacity="0.35" />
            <circle r="22" fill="none" stroke={fx.color} strokeWidth="2" />
            {[0, 72, 144, 216, 288].map((a) => (
              <circle key={a} r="4" cx={Math.cos((a * Math.PI) / 180) * 16} cy={Math.sin((a * Math.PI) / 180) * 16} fill={fx.color} />
            ))}
          </g>
        </g>
      );
    case 'trap':
      return (
        <g transform={`translate(${fx.at.x} ${fx.at.y})`}>
          <g className="anim-trap-set">
            <circle r="14" fill="none" stroke="#a3e635" strokeWidth="2" />
          </g>
        </g>
      );
  }
}

export function FxLayer() {
  const fx = useGame((s) => s.fx);
  return (
    <g pointerEvents="none">
      {fx.map((f) => (
        <FxItem key={f.id} fx={f} />
      ))}
    </g>
  );
}
