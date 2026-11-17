import type { HeroClassId } from '../../engine/types';

/** Stylised hero silhouettes drawn in a ~44px box centered on (0, 0). */

function Guardian() {
  return (
    <g>
      <path d="M-15 20 Q-16 5 0 3 Q16 5 15 20 Z" fill="#475569" stroke="#0f172a" strokeWidth="1.2" />
      <path d="M-15 9 Q-12 4 -6 4 L-6 9 Z M15 9 Q12 4 6 4 L6 9 Z" fill="#94a3b8" stroke="#0f172a" strokeWidth="1" />
      <path d="M-9.5 -1 Q-11 -19 0 -20 Q11 -19 9.5 -1 Q0 3 -9.5 -1 Z" fill="url(#steel)" stroke="#0f172a" strokeWidth="1.2" />
      <path d="M-6.5 -10.5 H6.5 M0 -10.5 V-2.5" stroke="#020617" strokeWidth="2.6" strokeLinecap="round" />
      <path d="M0 -20 Q5 -28 11 -25 Q6 -22 2.5 -18.5 Z" fill="#60a5fa" stroke="#1e3a8a" strokeWidth="0.8" />
      <path d="M-19.5 -1 H-3.5 V10 Q-3.5 18.5 -11.5 22.5 Q-19.5 18.5 -19.5 10 Z" fill="#2563eb" stroke="#0c1a46" strokeWidth="1.3" />
      <path d="M-17 1.5 H-6 V10 Q-6 16.5 -11.5 19.5 Q-17 16.5 -17 10 Z" fill="none" stroke="#93c5fd" strokeWidth="0.9" opacity="0.7" />
      <path d="M-11.5 3.5 V16.5 M-15.5 8.5 H-7.5" stroke="#e0f2fe" strokeWidth="1.8" strokeLinecap="round" />
    </g>
  );
}

function Archer() {
  return (
    <g>
      <path d="M8 -12 L12 -22 M10 -11 L15 -20 M12 -10 L18 -17" stroke="#a16207" strokeWidth="1.4" strokeLinecap="round" />
      <path d="M11 -22 l2 -3 1 3.5 Z M14 -20 l2.5 -2.5 .5 3.5Z M17 -17 l3 -2 -.2 3.5Z" fill="#e2e8f0" />
      <path d="M-14 20 Q-14 4 0 2 Q14 4 14 20 Z" fill="#166534" stroke="#052e16" strokeWidth="1.2" />
      <path d="M-4 3 L0 12 L4 3" fill="none" stroke="#86efac" strokeWidth="1" opacity="0.6" />
      <path d="M0 -23 Q-12 -14 -10 -2 Q0 3 10 -2 Q12 -14 0 -23 Z" fill="#15803d" stroke="#052e16" strokeWidth="1.2" />
      <path d="M0 -15 Q-7 -9 -6 -2 Q0 1 6 -2 Q7 -9 0 -15 Z" fill="#0b1410" />
      <circle cx="-2.6" cy="-6.5" r="1.1" fill="#bbf7d0" />
      <circle cx="2.6" cy="-6.5" r="1.1" fill="#bbf7d0" />
      <path d="M17 -14 Q27 2 17 18" fill="none" stroke="#a16207" strokeWidth="2.6" strokeLinecap="round" />
      <path d="M17 -14 L17 18" stroke="#e7e5e4" strokeWidth="0.7" />
      <path d="M17 -14 Q21 2 17 18" fill="none" stroke="#fbbf24" strokeWidth="0.8" opacity="0.6" />
    </g>
  );
}

function Mage() {
  return (
    <g>
      <path d="M14 -10 L16 22" stroke="#7c2d12" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M-15 21 Q-13 2 0 1 Q13 2 15 21 Z" fill="#581c87" stroke="#1e0838" strokeWidth="1.2" />
      <path d="M0 2 V20" stroke="#c084fc" strokeWidth="1" opacity="0.5" />
      <path d="M-6 0 Q0 9 6 0 Q4 6 0 12 Q-4 6 -6 0Z" fill="#e5e7eb" opacity="0.85" />
      <circle cx="0" cy="-5" r="6.5" fill="#1a0b2e" />
      <circle cx="-2.4" cy="-5.5" r="1.1" fill="#f0abfc" />
      <circle cx="2.4" cy="-5.5" r="1.1" fill="#f0abfc" />
      <path d="M-15 -8 Q0 -13 15 -8 Q0 -4 -15 -8 Z" fill="#6b21a8" stroke="#1e0838" strokeWidth="1.1" />
      <path d="M-8 -10 Q-2 -22 2 -27 Q5 -30 9 -26 Q4 -25 4 -20 Q5 -14 8 -10 Z" fill="#7e22ce" stroke="#1e0838" strokeWidth="1.1" />
      <path d="M-7.5 -10.5 Q0 -12.5 7.8 -10.5" stroke="#fbbf24" strokeWidth="1.5" fill="none" />
      <g className="anim-orb">
        <circle cx="14" cy="-13" r="6" fill="#c084fc" opacity="0.35" />
        <circle cx="14" cy="-13" r="3.6" fill="#f5d0fe" />
      </g>
    </g>
  );
}

function Rogue() {
  return (
    <g>
      <path d="M-18 -16 L6 12 M18 -16 L-6 12" stroke="#cbd5e1" strokeWidth="2.2" strokeLinecap="round" />
      <path d="M-18 -16 L-14 -14 M18 -16 L14 -14" stroke="#f8fafc" strokeWidth="2.6" strokeLinecap="round" />
      <path d="M2 7 L8 13 M-2 7 L-8 13" stroke="#7f1d1d" strokeWidth="3" strokeLinecap="round" />
      <path d="M-13 20 Q-13 4 0 2 Q13 4 13 20 Z" fill="#1f1d2b" stroke="#000" strokeWidth="1.2" />
      <path d="M-13 10 H13" stroke="#be123c" strokeWidth="2" />
      <path d="M0 -22 Q-11 -13 -9.5 -1 Q0 3 9.5 -1 Q11 -13 0 -22 Z" fill="#2a2638" stroke="#000" strokeWidth="1.2" />
      <path d="M0 -14 Q-6.5 -9 -6 -2 Q0 1 6 -2 Q6.5 -9 0 -14 Z" fill="#0d0b14" />
      <path d="M-6.5 -4.5 Q0 -2 6.5 -4.5 L6 -0.5 Q0 2.5 -6 -0.5 Z" fill="#be123c" />
      <path d="M-4.5 -8 L-1.2 -7 M4.5 -8 L1.2 -7" stroke="#fda4af" strokeWidth="1.5" strokeLinecap="round" />
    </g>
  );
}

function Cleric() {
  return (
    <g>
      <ellipse cx="0" cy="-23" rx="9" ry="3" fill="none" stroke="#fde047" strokeWidth="1.8" className="anim-ring-glow" />
      <path d="M-16 21 Q-14 2 0 1 Q14 2 16 21 Z" fill="#f8fafc" stroke="#78716c" strokeWidth="1.2" />
      <path d="M-5 2 L-3 21 M5 2 L3 21" stroke="#eab308" strokeWidth="1.6" />
      <circle cx="0" cy="11" r="3.8" fill="#facc15" stroke="#a16207" strokeWidth="0.8" />
      <path d="M0 5.5 V16.5 M-5.5 11 H5.5" stroke="#fef9c3" strokeWidth="0.9" />
      <path d="M0 -20 Q-10 -13 -9 -2 Q0 2 9 -2 Q10 -13 0 -20 Z" fill="#fefce8" stroke="#a8a29e" strokeWidth="1.1" />
      <circle cx="0" cy="-7" r="5.6" fill="#fcd9b6" />
      <path d="M-3 -7.5 Q-2 -8.5 -1 -7.5 M1 -7.5 Q2 -8.5 3 -7.5" stroke="#57534e" strokeWidth="0.9" fill="none" />
      <path d="M-2 -4 Q0 -3 2 -4" stroke="#a16207" strokeWidth="0.8" fill="none" />
      <path d="M16 -8 L16 6" stroke="#a16207" strokeWidth="2" strokeLinecap="round" />
      <path d="M12 -11 H20 M16 -15 V-7" stroke="#facc15" strokeWidth="2.2" strokeLinecap="round" />
    </g>
  );
}

export function HeroArt({ classId }: { classId: HeroClassId }) {
  switch (classId) {
    case 'guardian':
      return <Guardian />;
    case 'archer':
      return <Archer />;
    case 'mage':
      return <Mage />;
    case 'rogue':
      return <Rogue />;
    case 'cleric':
      return <Cleric />;
  }
}

/** Shared gradients referenced by token art. Render once per <svg>. */
export function ArtDefs() {
  return (
    <defs>
      <linearGradient id="steel" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#e2e8f0" />
        <stop offset="0.55" stopColor="#94a3b8" />
        <stop offset="1" stopColor="#475569" />
      </linearGradient>
      <linearGradient id="bone" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#fafaf9" />
        <stop offset="1" stopColor="#a8a29e" />
      </linearGradient>
      <radialGradient id="tokenBase" cx="0.5" cy="0.4" r="0.65">
        <stop offset="0" stopColor="#1e2235" />
        <stop offset="1" stopColor="#090a12" />
      </radialGradient>
      <radialGradient id="voidOrb" cx="0.4" cy="0.35" r="0.7">
        <stop offset="0" stopColor="#f5d0fe" />
        <stop offset="0.4" stopColor="#a855f7" />
        <stop offset="1" stopColor="#1e0838" />
      </radialGradient>
    </defs>
  );
}
