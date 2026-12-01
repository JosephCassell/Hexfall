/** Stylised enemy silhouettes drawn in a ~44px box centered on (0, 0). */

function Skull({ x = 0, y = 0, s = 1, eye = '#f87171' }: { x?: number; y?: number; s?: number; eye?: string }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path d="M0 -9 C-6.5 -9 -9 -5 -9 -1 C-9 2.5 -7.5 4 -6 5 L-6 8 L6 8 L6 5 C7.5 4 9 2.5 9 -1 C9 -5 6.5 -9 0 -9 Z" fill="url(#bone)" stroke="#292524" strokeWidth="1" />
      <ellipse cx="-3.4" cy="0" rx="2.4" ry="2.6" fill="#0c0a09" />
      <ellipse cx="3.4" cy="0" rx="2.4" ry="2.6" fill="#0c0a09" />
      <circle cx="-3.4" cy="0.2" r="1" fill={eye} />
      <circle cx="3.4" cy="0.2" r="1" fill={eye} />
      <path d="M0 3 L-1.2 5 H1.2 Z" fill="#292524" />
      <path d="M-3 8 V6 M0 8 V6 M3 8 V6" stroke="#57534e" strokeWidth="0.8" />
    </g>
  );
}

function Ribs({ y = 10, w = 9 }: { y?: number; w?: number }) {
  return (
    <g stroke="#d6d3d1" strokeWidth="1.6" strokeLinecap="round" fill="none">
      <path d={`M0 ${y - 4} V${y + 10}`} />
      <path d={`M${-w} ${y} Q0 ${y - 3} ${w} ${y}`} />
      <path d={`M${-w + 1} ${y + 4} Q0 ${y + 1} ${w - 1} ${y + 4}`} />
      <path d={`M${-w + 2.5} ${y + 8} Q0 ${y + 5.5} ${w - 2.5} ${y + 8}`} />
    </g>
  );
}

function Thrall() {
  return (
    <g transform="scale(0.85)">
      <path d="M-11 20 L-15 6 M11 20 L15 6" stroke="#a8a29e" strokeWidth="2" strokeLinecap="round" />
      <Ribs y={7} w={8} />
      <Skull y={-8} eye="#a3e635" />
    </g>
  );
}

function Ghoul() {
  return (
    <g>
      <path d="M-16 21 Q-18 2 -4 -1 Q10 -3 16 10 Q17 18 14 21 Z" fill="#3f6212" stroke="#1a2e05" strokeWidth="1.2" />
      <path d="M-8 8 Q-2 5 4 9 M-6 14 Q0 11 6 15" stroke="#65a30d" strokeWidth="1" fill="none" opacity="0.7" />
      <path d="M-17 8 L-21 16 M-19 9 L-20 18 M-15 9 L-17 18" stroke="#d9f99d" strokeWidth="1.3" strokeLinecap="round" />
      <path d="M17 6 L22 13 M16 8 L20 16 M14 9 L16 17" stroke="#d9f99d" strokeWidth="1.3" strokeLinecap="round" />
      <path d="M-11 -6 Q-12 -20 1 -20 Q13 -19 11 -6 Q8 2 0 3 Q-8 2 -11 -6 Z" fill="#4d7c0f" stroke="#1a2e05" strokeWidth="1.2" />
      <path d="M-7 -11 L-2 -9 M7 -11 L2 -9" stroke="#1a2e05" strokeWidth="1.6" strokeLinecap="round" />
      <circle cx="-4.5" cy="-8" r="1.9" fill="#facc15" />
      <circle cx="4.5" cy="-8" r="1.9" fill="#facc15" />
      <path d="M-6 -2 L-4 1 L-2 -2 L0 1 L2 -2 L4 1 L6 -2" fill="#fef9c3" stroke="#1a2e05" strokeWidth="0.8" strokeLinejoin="round" />
    </g>
  );
}

function SkeletonArcher() {
  return (
    <g>
      <path d="M-15 -14 Q-25 2 -15 18" fill="none" stroke="#78716c" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M-15 -14 L-15 18" stroke="#e7e5e4" strokeWidth="0.7" />
      <path d="M-11 21 L-8 12 M11 21 L8 12" stroke="#a8a29e" strokeWidth="2" strokeLinecap="round" />
      <path d="M-9 3 L-15 2 M9 3 L13 -4" stroke="#d6d3d1" strokeWidth="1.8" strokeLinecap="round" />
      <Ribs y={4} w={8} />
      <path d="M-11 -16 Q0 -24 11 -16 L9 -12 H-9 Z" fill="#44403c" stroke="#1c1917" strokeWidth="1" />
      <Skull y={-7} eye="#fb7185" />
    </g>
  );
}

function Shade() {
  return (
    <g className="anim-flicker">
      <path d="M0 -22 Q15 -20 14 -2 Q14 8 18 20 Q12 16 9 21 Q5 15 0 21 Q-5 15 -9 21 Q-12 16 -18 20 Q-14 8 -14 -2 Q-15 -20 0 -22 Z" fill="#312e81" opacity="0.92" stroke="#818cf8" strokeWidth="1.1" />
      <path d="M0 -17 Q10 -15 9 -4 Q5 2 0 2 Q-5 2 -9 -4 Q-10 -15 0 -17 Z" fill="#0b0a1f" />
      <path d="M-6 -9 L-2 -7 L-6 -6 Z M6 -9 L2 -7 L6 -6 Z" fill="#c7d2fe" />
      <path d="M-14 4 Q-22 0 -21 -6 M14 4 Q22 0 21 -6" stroke="#818cf8" strokeWidth="1.4" fill="none" strokeLinecap="round" />
      <path d="M-21 -6 l-2 -2 M-21 -6 l1 -3 M21 -6 l2 -2 M21 -6 l-1 -3" stroke="#e0e7ff" strokeWidth="1.2" strokeLinecap="round" />
    </g>
  );
}

function Brute() {
  return (
    <g>
      <path d="M14 -18 L20 14" stroke="#57534e" strokeWidth="3" strokeLinecap="round" />
      <path d="M11 -24 Q21 -26 22 -16 Q16 -12 11 -16 Z" fill="#78716c" stroke="#1c1917" strokeWidth="1" />
      <path d="M13 -22 l-2 -3 M18 -24 l1 -3 M21 -19 l3 -1" stroke="#d6d3d1" strokeWidth="1.2" strokeLinecap="round" />
      <path d="M-20 21 Q-22 0 -8 -3 Q0 -4 8 -3 Q22 0 20 21 Z" fill="#57534e" stroke="#1c1917" strokeWidth="1.3" />
      <path d="M-20 3 Q-14 -6 -6 -2 L-8 6 Z M20 3 Q14 -6 6 -2 L8 6 Z" fill="url(#bone)" stroke="#292524" strokeWidth="1" />
      <Ribs y={6} w={10} />
      <path d="M-10 -14 Q-17 -18 -17 -26 Q-12 -20 -7 -18 Z M10 -14 Q17 -18 17 -26 Q12 -20 7 -18 Z" fill="#e7e5e4" stroke="#292524" strokeWidth="0.9" />
      <Skull y={-11} s={1.2} eye="#f97316" />
    </g>
  );
}

function HexCaster() {
  return (
    <g>
      <path d="M-15 21 Q-13 0 0 -1 Q13 0 15 21 Z" fill="#4a044e" stroke="#1a011c" strokeWidth="1.2" />
      <path d="M-15 21 L-11 14 L-7 21 L-3 14 L1 21 L5 14 L9 21 L13 14 L15 21" fill="#701a75" opacity="0.6" />
      <path d="M0 -22 Q-12 -12 -10 0 Q0 4 10 0 Q12 -12 0 -22 Z" fill="#701a75" stroke="#1a011c" strokeWidth="1.2" />
      <path d="M0 -14 Q-7 -8 -6 -1 Q0 2 6 -1 Q7 -8 0 -14 Z" fill="#0a0010" />
      <circle cx="-2.5" cy="-6" r="1.2" fill="#f0abfc" />
      <circle cx="2.5" cy="-6" r="1.2" fill="#f0abfc" />
      <g transform="translate(0 11)">
        <g className="anim-spin-fill">
          <polygon points="0,-8 6.9,-4 6.9,4 0,8 -6.9,4 -6.9,-4" fill="none" stroke="#f0abfc" strokeWidth="1.4" />
          <polygon points="0,-4.5 3.9,2.25 -3.9,2.25" fill="none" stroke="#e879f9" strokeWidth="1" />
        </g>
      </g>
      <path d="M-9 8 Q-6 12 -4 11 M9 8 Q6 12 4 11" stroke="#d946ef" strokeWidth="1.4" fill="none" strokeLinecap="round" />
    </g>
  );
}

function Necromancer() {
  return (
    <g>
      <path d="M-15 -6 L-17 22" stroke="#292524" strokeWidth="2.4" strokeLinecap="round" />
      <Skull x={-15} y={-12} s={0.6} eye="#22d3ee" />
      <circle cx="-15" cy="-12" r="8" fill="#22d3ee" opacity="0.18" className="anim-orb" />
      <path d="M-14 21 Q-12 1 0 0 Q12 1 14 21 Z" fill="#0f172a" stroke="#020617" strokeWidth="1.2" />
      <path d="M-6 2 L-4 21 M6 2 L4 21" stroke="#0e7490" strokeWidth="1.2" />
      <path d="M0 -23 Q-12 -13 -10 0 Q0 4 10 0 Q12 -13 0 -23 Z" fill="#1e293b" stroke="#020617" strokeWidth="1.2" />
      <Skull y={-7} s={0.75} eye="#67e8f9" />
      <path d="M9 4 Q14 8 16 4" stroke="#a5f3fc" strokeWidth="1.2" fill="none" />
    </g>
  );
}

function Colossus() {
  return (
    <g transform="scale(1.18)">
      <path d="M-21 21 Q-24 -2 -9 -5 Q0 -7 9 -5 Q24 -2 21 21 Z" fill="#44403c" stroke="#0c0a09" strokeWidth="1.3" />
      <Skull x={-14} y={3} s={0.55} eye="#fbbf24" />
      <Skull x={14} y={3} s={0.55} eye="#fbbf24" />
      <Ribs y={9} w={9} />
      <path d="M-12 -14 L-10 -26 L-6 -18 L-3 -29 L0 -19 L3 -29 L6 -18 L10 -26 L12 -14 Z" fill="#fbbf24" stroke="#78350f" strokeWidth="1" />
      <circle cx="0" cy="-21" r="1.6" fill="#ef4444" />
      <Skull y={-8} s={1.25} eye="#fde047" />
    </g>
  );
}

function Lich() {
  return (
    <g transform="scale(1.15)">
      <path d="M-18 21 Q-16 -2 0 -3 Q16 -2 18 21 Z" fill="#2e1065" stroke="#0b0420" strokeWidth="1.3" />
      <path d="M-18 21 L-13 12 L-9 21 L-4 12 L0 21 L4 12 L9 21 L13 12 L18 21" fill="#4c1d95" opacity="0.7" />
      <path d="M-6 -2 L-3 21 M6 -2 L3 21" stroke="#a855f7" strokeWidth="1.1" opacity="0.8" />
      <path d="M0 -24 Q-14 -14 -12 0 Q0 5 12 0 Q14 -14 0 -24 Z" fill="#3b0764" stroke="#0b0420" strokeWidth="1.2" />
      <Skull y={-8} s={0.9} eye="#e879f9" />
      <path d="M-9 -17 L-7 -26 L-3 -19 L0 -28 L3 -19 L7 -26 L9 -17 Z" fill="#a855f7" stroke="#2e1065" strokeWidth="0.9" />
      <g className="anim-orb">
        <circle cx="16" cy="-4" r="7" fill="#a855f7" opacity="0.3" />
        <circle cx="16" cy="-4" r="4.5" fill="url(#voidOrb)" />
      </g>
      <path d="M11 6 Q15 2 16 0" stroke="#e9d5ff" strokeWidth="1.2" fill="none" />
    </g>
  );
}

function Zombie() {
  return (
    <g>
      <path d="M-9 21 L-7 8 M7 21 L6 8" stroke="#2f3340" strokeWidth="4" strokeLinecap="round" />
      <path d="M-10 9 Q-11 -2 0 -3 Q11 -2 9 9 Z" fill="#5b4a3a" stroke="#1c1917" strokeWidth="1" />
      <path d="M-9 -1 L-19 -4 M9 -1 L19 -5" stroke="#78a85a" strokeWidth="3" strokeLinecap="round" />
      <g transform="rotate(-18 0 -11)">
        <ellipse cx="0" cy="-11" rx="8" ry="8.5" fill="#78a85a" stroke="#1a2e05" strokeWidth="1" />
        <circle cx="-3" cy="-12" r="1.6" fill="#d9f99d" />
        <circle cx="3" cy="-12" r="1.6" fill="#d9f99d" />
        <path d="M-3 -6 Q0 -3 3 -6" stroke="#1a2e05" strokeWidth="1.2" fill="#3b0a0a" />
      </g>
    </g>
  );
}

function Vampire() {
  return (
    <g>
      <path d="M-16 22 L-11 -4 L0 -1 L11 -4 L16 22 Z" fill="#0f0b12" stroke="#be123c" strokeWidth="1.2" />
      <path d="M-4 -1 L0 20 L4 -1 Z" fill="#be123c" opacity="0.7" />
      <path d="M-11 -4 L-15 -16 L-6 -6 M11 -4 L15 -16 L6 -6" fill="#7f1d1d" stroke="#be123c" strokeWidth="0.8" />
      <ellipse cx="0" cy="-11" rx="6.5" ry="8" fill="#e7e1ea" stroke="#3f3a46" strokeWidth="0.8" />
      <path d="M-6.5 -13 Q0 -22 6.5 -13 L0 -15 Z" fill="#111014" />
      <circle cx="-2.6" cy="-11" r="1.3" fill="#be123c" />
      <circle cx="2.6" cy="-11" r="1.3" fill="#be123c" />
      <path d="M-1.6 -6 L-1 -4 M1.6 -6 L1 -4" stroke="#fff" strokeWidth="0.9" />
    </g>
  );
}

function Bloater() {
  return (
    <g>
      <path d="M-9 21 V15 M9 21 V15" stroke="#4d4a1c" strokeWidth="4" strokeLinecap="round" />
      <ellipse cx="0" cy="5" rx="16" ry="14" fill="#a3a635" stroke="#3f3f12" strokeWidth="1.2" />
      <circle cx="-6" cy="3" r="2.2" fill="#fb923c" />
      <circle cx="5" cy="8" r="2.6" fill="#fb923c" />
      <circle cx="8" cy="-1" r="1.6" fill="#fdba74" />
      <circle cx="-3" cy="11" r="1.5" fill="#fdba74" />
      <path d="M-11 0 Q-4 4 2 -2" stroke="#ea580c" strokeWidth="0.9" fill="none" />
      <ellipse cx="0" cy="-12" rx="6" ry="5.5" fill="#a3a635" stroke="#3f3f12" strokeWidth="1" />
      <circle cx="-2.2" cy="-12.5" r="1.2" fill="#fde047" />
      <circle cx="2.2" cy="-12.5" r="1.2" fill="#fde047" />
    </g>
  );
}

function Shieldbearer() {
  return (
    <g>
      <path d="M-8 21 L-6 10 M8 21 L6 10" stroke="#cbd5e1" strokeWidth="2" strokeLinecap="round" />
      <Ribs y={1} w={7} />
      <path d="M13 -10 L19 -14" stroke="#9ca3af" strokeWidth="2" strokeLinecap="round" />
      <Skull y={-12} s={0.8} eye="#f87171" />
      <path d="M-9 -14 Q0 -24 9 -14" fill="#5b616e" stroke="#1f2937" strokeWidth="1" />
      <path d="M-20 -6 H-4 V14 Q-12 22 -20 14 Z" fill="#5b616e" stroke="#1f2937" strokeWidth="1.2" />
      <path d="M-17 -3 H-7 V12 Q-12 17 -17 12 Z" fill="#7c4a2d" />
      <circle cx="-12" cy="4" r="2" fill="#9ca3af" />
    </g>
  );
}

function Acolyte() {
  return (
    <g>
      <path d="M-14 22 Q-11 2 0 -6 Q11 2 14 22 Z" fill="#1e2b2e" stroke="#5eead4" strokeWidth="1" />
      <path d="M0 -4 V20" stroke="#5eead4" strokeWidth="1.6" />
      <path d="M-10 -9 Q-10 -22 0 -22 Q10 -22 10 -9 Q8 -2 0 -1 Q-8 -2 -10 -9 Z" fill="#1e2b2e" stroke="#0f1719" strokeWidth="1" />
      <ellipse cx="0" cy="-10" rx="5" ry="5.5" fill="#cbd5e1" />
      <circle cx="-2" cy="-10.5" r="1.1" fill="#14b8a6" />
      <circle cx="2" cy="-10.5" r="1.1" fill="#14b8a6" />
      <path d="M16 -16 V22" stroke="#7c5a3a" strokeWidth="1.8" />
      <circle cx="16" cy="-12" r="3" fill="#5eead4" opacity="0.9" />
    </g>
  );
}

function Phylactery() {
  return (
    <g>
      <path d="M-12 22 L-9 12 H9 L12 22 Z" fill="#3b3f4c" stroke="#1f2229" strokeWidth="1" />
      <path d="M-7 12 Q-10 -2 -5 -8 H5 Q10 -2 7 12 Z" fill="#a7f3d0" fillOpacity="0.35" stroke="#b08d3a" strokeWidth="1.2" />
      <path d="M0 -4 L4 2 L0 8 L-4 2 Z" fill="#34d399" />
      <rect x="-5" y="-12" width="10" height="4" rx="1" fill="#b08d3a" />
      <circle cx="0" cy="-14" r="1.8" fill="#b08d3a" />
      <rect x="-19" y="-2" width="4" height="7" rx="1" fill="#3b3f4c" stroke="#34d399" strokeWidth="0.8" />
      <rect x="15" y="-2" width="4" height="7" rx="1" fill="#3b3f4c" stroke="#34d399" strokeWidth="0.8" />
    </g>
  );
}

function Golem() {
  return (
    <g>
      <rect x="-16" y="2" width="32" height="18" rx="2" fill="#57534e" stroke="#292524" strokeWidth="1.2" />
      <rect x="-20" y="-10" width="12" height="14" rx="2" fill="#78716c" stroke="#292524" strokeWidth="1" />
      <rect x="8" y="-10" width="12" height="14" rx="2" fill="#78716c" stroke="#292524" strokeWidth="1" />
      <rect x="-10" y="-8" width="20" height="16" rx="2" fill="#78716c" stroke="#292524" strokeWidth="1.2" />
      <path d="M0 -4 L0 4 M-5 0 L5 0" stroke="#38bdf8" strokeWidth="1.5" strokeLinecap="round" />
      <rect x="-7" y="-22" width="14" height="12" rx="2" fill="#a8a29e" stroke="#292524" strokeWidth="1.2" />
      <rect x="-4" y="-17" width="8" height="2" fill="#38bdf8" />
    </g>
  );
}

function NullWight() {
  return (
    <g>
      <path d="M-10 21 L-6 -2 Q0 -6 6 -2 L10 21 Z" fill="#1e293b" stroke="#0284c7" strokeWidth="1" />
      <path d="M-8 8 L8 14 M-7 14 L7 8" stroke="#38bdf8" strokeWidth="1.2" strokeLinecap="round" />
      <Skull y={-9} eye="#38bdf8" />
      <path d="M12 -20 L16 20" stroke="#64748b" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M12 -20 Q20 -22 22 -14" stroke="#38bdf8" strokeWidth="1.5" fill="none" strokeLinecap="round" />
    </g>
  );
}

function Spellbane() {
  return (
    <g>
      <path d="M-13 21 L-10 2 Q0 -1 10 2 L13 21 Z" fill="#334155" stroke="#1e293b" strokeWidth="1.2" />
      <path d="M-16 1 L-10 2 L-10 8 L-16 6 Z M16 1 L10 2 L10 8 L16 6 Z" fill="#64748b" stroke="#1e293b" strokeWidth="1" />
      <path d="M-12 -12 Q0 -18 12 -12 L16 -8 L-16 -8 Z" fill="#1e293b" stroke="#475569" strokeWidth="1" />
      <rect x="-7" y="-12" width="14" height="10" rx="2" fill="#475569" stroke="#1e293b" strokeWidth="1" />
      <line x1="-4" y1="-8" x2="4" y2="-8" stroke="#fbbf24" strokeWidth="1.5" />
      <path d="M-14 20 L-14 -12 M-17 -6 L-11 -6" stroke="#cbd5e1" strokeWidth="1.8" strokeLinecap="round" />
    </g>
  );
}

function Banshee() {
  return (
    <g className="anim-flicker">
      <path d="M0 -22 Q16 -18 12 4 Q8 16 15 22 Q9 18 5 22 Q0 16 -5 22 Q-9 18 -15 22 Q-8 16 -12 4 Q-16 -18 0 -22 Z" fill="#134e4a" opacity="0.9" stroke="#2dd4bf" strokeWidth="1.2" />
      <path d="M0 -16 Q8 -14 7 -4 Q4 0 0 0 Q-4 0 -7 -4 Q-8 -14 0 -16 Z" fill="#042f2e" />
      <circle cx="-3" cy="-9" r="1.2" fill="#5eead4" />
      <circle cx="3" cy="-9" r="1.2" fill="#5eead4" />
      <ellipse cx="0" cy="-4" rx="2" ry="3.5" fill="#115e59" stroke="#5eead4" strokeWidth="0.8" />
      <path d="M-12 -12 Q-18 -20 -10 -25 M12 -12 Q18 -20 10 -25" stroke="#2dd4bf" strokeWidth="1.4" fill="none" strokeLinecap="round" />
    </g>
  );
}

function Wisp() {
  return (
    <g>
      <circle cx="0" cy="0" r="11" fill="#7e22ce" opacity="0.4" />
      <circle cx="0" cy="0" r="7.5" fill="#c084fc" opacity="0.85" />
      <circle cx="0" cy="0" r="3.5" fill="#f5d0fe" />
      <path d="M-4 9 Q-2 16 -4 21 M0 8 Q3 15 1 20 M4 9 Q2 15 4 21" stroke="#a855f7" strokeWidth="1.2" fill="none" strokeLinecap="round" opacity="0.75" />
      <circle cx="-13" cy="-6" r="2" fill="#e879f9" />
      <circle cx="12" cy="5" r="1.8" fill="#e879f9" />
      <circle cx="-8" cy="11" r="1.4" fill="#c084fc" />
    </g>
  );
}

function Cyclops() {
  return (
    <g>
      {/* Boulder club raised on the right */}
      <path d="M15 -6 L20 14" stroke="#3f2a1a" strokeWidth="3.2" strokeLinecap="round" />
      <polygon points="10,-21 18,-24 23,-15 19,-7 11,-9" fill="#78716c" stroke="#1c1917" strokeWidth="1.2" strokeLinejoin="round" />
      <path d="M11 -16 L22 -14" stroke="#4b5563" strokeWidth="1.4" />
      {/* Broad muscular shoulders & chest */}
      <path d="M-20 21 Q-22 1 -8 -3 Q0 -4 8 -3 Q22 1 20 21 Z" fill="#b97a57" stroke="#5c331e" strokeWidth="1.3" />
      {/* Fur shoulder pelt & diagonal leather strap */}
      <path d="M-20 4 Q-15 -5 -5 -3 L-8 6 Q-14 7 -20 4 Z" fill="#5c4033" stroke="#291d16" strokeWidth="1" />
      <path d="M-12 -2 L10 19" stroke="#3f2a1a" strokeWidth="2.8" strokeLinecap="round" />
      {/* Craggy head, heavy brow & tusks */}
      <path d="M-10 -6 Q-11 -21 0 -22 Q11 -21 10 -6 L8 2 Q0 4 -8 2 Z" fill="#b97a57" stroke="#5c331e" strokeWidth="1.2" />
      <path d="M-8 -14 Q0 -11 8 -14" stroke="#6d3e26" strokeWidth="2.4" strokeLinecap="round" fill="none" />
      {/* Giant central eye */}
      <ellipse cx="0" cy="-9.5" rx="4.5" ry="3.8" fill="#f5f5f4" stroke="#5c331e" strokeWidth="1" />
      <circle cx="0" cy="-9.5" r="2.3" fill="#f59e0b" />
      <circle cx="0" cy="-9.5" r="1.1" fill="#09090b" />
      {/* Tusks */}
      <path d="M-5.5 1 L-4 -3.5 L-2.5 1 Z M5.5 1 L4 -3.5 L2.5 1 Z" fill="#e7e2d6" stroke="#44403c" strokeWidth="0.7" />
    </g>
  );
}

export function EnemyArt({ defId }: { defId: string }) {
  switch (defId) {
    case 'thrall':
      return <Thrall />;
    case 'ghoul':
      return <Ghoul />;
    case 'skeleton_archer':
      return <SkeletonArcher />;
    case 'shade':
      return <Shade />;
    case 'brute':
      return <Brute />;
    case 'hex_caster':
      return <HexCaster />;
    case 'necromancer':
      return <Necromancer />;
    case 'zombie':
      return <Zombie />;
    case 'vampire':
      return <Vampire />;
    case 'bloater':
      return <Bloater />;
    case 'shieldbearer':
      return <Shieldbearer />;
    case 'acolyte':
      return <Acolyte />;
    case 'phylactery':
      return <Phylactery />;
    case 'colossus':
      return <Colossus />;
    case 'lich':
      return <Lich />;
    case 'golem':
      return <Golem />;
    case 'null_wight':
      return <NullWight />;
    case 'spellbane':
      return <Spellbane />;
    case 'banshee':
      return <Banshee />;
    case 'wisp':
      return <Wisp />;
    case 'cyclops':
      return <Cyclops />;
    default:
      return <Skull s={1.6} />;
  }
}
