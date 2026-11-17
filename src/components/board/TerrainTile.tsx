import { memo } from 'react';
import { hexPolygonPoints, type Hex } from '../../engine/hex';
import type { Terrain } from '../../engine/types';
import { HEX_SIZE, toPixel } from '../../ui/layout';

const OUTER = hexPolygonPoints(HEX_SIZE - 1);
const INNER = hexPolygonPoints(HEX_SIZE - 6);

interface Props {
  hex: Hex;
  terrain: Terrain;
  onEnter: (h: Hex) => void;
  onClick: (h: Hex) => void;
}

function Pillar() {
  return (
    <g pointerEvents="none">
      <ellipse cx="0" cy="14" rx="20" ry="7" fill="#000" opacity="0.55" />
      <path d="M-14 12 V-14 Q0 -20 14 -14 V12 Q0 18 -14 12 Z" fill="url(#pillarGrad)" stroke="#0b0d14" strokeWidth="1.2" />
      <path d="M-8 -14 V12 M0 -16 V14 M8 -14 V12" stroke="#0b0d14" strokeWidth="1" opacity="0.35" />
      <ellipse cx="0" cy="-15" rx="15.5" ry="5.5" fill="#64748b" stroke="#0b0d14" strokeWidth="1.2" />
      <ellipse cx="0" cy="-15.5" rx="11" ry="3.4" fill="#475569" />
      <path d="M-5 -2 L-2 3 L-4 8" stroke="#1e293b" strokeWidth="1" fill="none" />
      <path d="M0 -8 l3 3 -3 3 -3 -3 Z" fill="none" stroke="#8b5cf6" strokeWidth="1" opacity="0.8" className="anim-ring-glow" />
      <path d="M-15 10 Q-18 13 -13 15 M14 9 Q19 12 13 15" stroke="#334155" strokeWidth="2" fill="none" />
    </g>
  );
}

function Lava({ seed }: { seed: number }) {
  return (
    <g pointerEvents="none">
      <polygon points={INNER} fill="#fb923c" opacity="0.6" className="anim-lava" style={{ animationDelay: `${-seed * 0.37}s` }} />
      <path d="M-20 -4 Q-8 -12 2 -3 T22 2" stroke="#fde047" strokeWidth="1.4" fill="none" opacity="0.55" />
      <path d="M-18 9 Q-6 3 6 10 T20 8" stroke="#fef08a" strokeWidth="1" fill="none" opacity="0.4" />
      {[0, 1, 2].map((i) => (
        <circle
          key={i}
          cx={((seed * 7 + i * 13) % 26) - 13}
          cy={((seed * 5 + i * 11) % 18) - 9}
          r={2 + (i % 2)}
          fill="#fef08a"
          className="anim-bubble"
          style={{ animationDelay: `${-(seed + i) * 0.8}s`, transformBox: 'fill-box', transformOrigin: 'center' }}
        />
      ))}
    </g>
  );
}

const PIT_MOUTH = hexPolygonPoints(HEX_SIZE - 9);
const PIT_DEEP = hexPolygonPoints(HEX_SIZE - 20);

function Pit() {
  return (
    <g pointerEvents="none">
      <polygon points={PIT_MOUTH} fill="url(#pitGrad)" stroke="#000" strokeWidth="2" />
      <polygon points={PIT_DEEP} fill="#000" opacity="0.85" />
      <path d="M-24 -10 L-17 -7 M20 -12 L14 -8 M-6 -27 L-4 -20 M22 10 L16 8" stroke="#475569" strokeWidth="1.4" opacity="0.6" />
      <circle r="5" fill="#7c3aed" opacity="0.25" className="anim-ring-glow" />
    </g>
  );
}

export const TerrainTile = memo(function TerrainTile({ hex, terrain, onEnter, onClick }: Props) {
  const p = toPixel(hex);
  const seed = Math.abs(hex.q * 7 + hex.r * 13) % 5;
  const floorFill = terrain === 'lava' ? 'url(#lavaGrad)' : seed % 2 === 0 ? 'url(#floorGradA)' : 'url(#floorGradB)';
  return (
    <g
      transform={`translate(${p.x} ${p.y})`}
      onMouseEnter={() => onEnter(hex)}
      onClick={() => onClick(hex)}
      className="cursor-pointer"
    >
      <polygon points={OUTER} fill={floorFill} stroke={terrain === 'lava' ? '#7c2d12' : '#232842'} strokeWidth="1.5" />
      <polygon points={INNER} fill="none" stroke={terrain === 'lava' ? '#fdba74' : '#ffffff'} strokeOpacity={terrain === 'lava' ? 0.25 : 0.035} strokeWidth="1" />
      {terrain === 'floor' && seed === 3 && (
        <path d="M-8 6 L-2 2 L3 7 M6 -9 L10 -5" stroke="#000" strokeOpacity="0.25" strokeWidth="1" fill="none" pointerEvents="none" />
      )}
      {terrain === 'pillar' && <Pillar />}
      {terrain === 'lava' && <Lava seed={seed} />}
      {terrain === 'pit' && <Pit />}
    </g>
  );
});

export function BoardDefs() {
  return (
    <defs>
      <radialGradient id="floorGradA" cx="0.5" cy="0.35" r="0.75">
        <stop offset="0" stopColor="#1c2033" />
        <stop offset="1" stopColor="#121524" />
      </radialGradient>
      <radialGradient id="floorGradB" cx="0.5" cy="0.35" r="0.75">
        <stop offset="0" stopColor="#1a1d2f" />
        <stop offset="1" stopColor="#0f1220" />
      </radialGradient>
      <radialGradient id="lavaGrad" cx="0.5" cy="0.5" r="0.7">
        <stop offset="0" stopColor="#fbbf24" />
        <stop offset="0.5" stopColor="#ea580c" />
        <stop offset="1" stopColor="#7c2d12" />
      </radialGradient>
      <radialGradient id="pitGrad" cx="0.5" cy="0.45" r="0.6">
        <stop offset="0" stopColor="#000" />
        <stop offset="0.65" stopColor="#05040a" />
        <stop offset="1" stopColor="#2a2340" />
      </radialGradient>
      <linearGradient id="pillarGrad" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#1e293b" />
        <stop offset="0.35" stopColor="#64748b" />
        <stop offset="0.7" stopColor="#475569" />
        <stop offset="1" stopColor="#1e293b" />
      </linearGradient>
      <pattern id="dangerHatch" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
        <rect width="7" height="7" fill="rgba(220,38,38,0.22)" />
        <line x1="0" y1="0" x2="0" y2="7" stroke="rgba(248,113,113,0.65)" strokeWidth="2.2" />
      </pattern>
      <marker id="arrowRed" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
        <path d="M0 0 L10 5 L0 10 Z" fill="#f87171" />
      </marker>
      <marker id="arrowAmber" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
        <path d="M0 0 L10 5 L0 10 Z" fill="#fbbf24" />
      </marker>
      <filter id="glow" x="-50%" y="-50%" width="200%" height="200%">
        <feGaussianBlur stdDeviation="2.5" result="b" />
        <feMerge>
          <feMergeNode in="b" />
          <feMergeNode in="SourceGraphic" />
        </feMerge>
      </filter>
    </defs>
  );
}
