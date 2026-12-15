import type { HeroClassId } from '../../engine/types';

/** Stylised hero silhouettes drawn in a ~44px box centered on (0, 0). */

function Guardian() {
  return (
    <g strokeLinejoin="round">
      <path d="M-4 -15 Q-5 -29 10 -24 L19 -16 L11 -19 L14 -15 L2 -19Z" fill="#2563eb" stroke="#10224a" />
      <path d="M-3 -18 Q0 -28 13 -21 Q3 -23 0 -16" fill="#83d1ff" />
      <path d="M-18 17 L-15 4 L0 -2 L17 6 L15 17 L0 23Z" fill="#263b60" stroke="#071223" strokeWidth="1.5" />
      <path d="M-14 6 L0 13 L14 6 M-12 11 L0 18 L12 11" fill="none" stroke="#ffcb77" strokeWidth="1.6" />
      <path d="M-12 0 Q-13 -20 0 -20 Q13 -20 12 0 L0 7Z" fill="url(#steel)" stroke="#101c34" strokeWidth="1.4" />
      <path d="M-11 -11 L0 -8 L11 -11 L10 -5 L0 -2 L-10 -5Z" fill="#08142e" />
      {[-1, 1].map(s => (
        <g key={s} transform={`scale(${s} 1)`}>
          <path d="M9 -9 L16 -18 L15 -11 L18 -13 L14 -5 L10 -2Z" fill="#fff2cb" stroke="#da963f" />
          <path d="M1 -8 L11 -12 M1 5 L10 0" stroke="#ffcc76" strokeWidth="1.4" />
          <path d="M2 -5 L8 -8 L7 -5Z" fill="#95eeff" />
          <path d="M4 -3 V1 M7 -4 V-1" stroke="#253a57" strokeWidth="1.2" />
          <path d="M7 4 Q19 -4 22 9 L15 14 L8 10Z" fill="url(#steel)" stroke="#192947" strokeWidth="1.4" />
          <path d="M10 6 L15 10 L21 7" fill="none" stroke="#fed591" strokeWidth="1.4" />
        </g>
      ))}
      <path d="M0 -20 L2 -9 L0 6 L-2 -9Z" fill="#ffc266" stroke="#fff0b9" strokeWidth=".65" />
      <path d="M15 14 L18 -6 L22 -12 L23 -5 L18 15Z" fill="#e4f3ff" stroke="#172742" />
      <path d="M17 13 L22 -10" stroke="#709ac5" />
      <path d="M11 10 L17 13 L23 13 L18 16 L16 21 L14 20 L15 15Z" fill="#ffd27e" stroke="#583519" />
      <path d="M-12 0 L-2 4 L-4 16 L-12 23 L-20 16 L-22 4Z" fill="#1547a7" stroke="#ffcb75" strokeWidth="1.6" />
      <path d="M-20 6 L-12 10 L-4 6 L-6 12 L-12 15 L-18 12Z" fill="#90ceff" />
      <path d="M-12 2 L-10 9 L-4 10 L-10 12 L-12 20 L-14 12 L-20 10 L-14 9Z" fill="#fff1c5" />
      <circle cx="-12" cy="10.5" r="2" fill="#73dfff" stroke="#214694" />
    </g>
  );
}

function Archer() {
  return (
    <g strokeLinejoin="round" strokeLinecap="round">
      {[-1, 0, 1].map(i => (
        <g key={i} transform={`rotate(${-28 + i * 10} -9 4)`}>
          <path d="M-11 4V-15" stroke="#ffe7ae" strokeWidth="1.2" />
          <path d="M-11 -9l-1.8 -2v-6l1.8 1.5 1.8 -1.5v6Z" fill={i ? '#ffab48' : '#befce1'} />
        </g>
      ))}
      <path d="M-19 11Q-18 0 0 -1Q16 0 18 13L10 21Q0 25 -11 21Z" fill="#0c2631" stroke="#041918" strokeWidth="1.5" />
      <path d="M-12 5L6 21" stroke="#974833" strokeWidth="3.6" />
      {[-1, 1].map(s => (
        <g key={s} transform={`scale(${s} 1)`}>
          <path d="M7 3Q18 0 20 10L13 14L8 9Z" fill="#08735a" stroke="#e6b361" />
          <path d="M10 4Q17 2 20 8L13 11Z" fill="#31b97b" />
        </g>
      ))}
      <path d="M-14 4Q-16 -17 -1 -22Q14 -20 14 4L0 9Z" fill="#08634d" stroke="#031e20" strokeWidth="1.4" />
      <path d="M-13 -3Q-11 -18 -1 -22L-4 -15L2 -19L10 -12L2 -15Z" fill="#27b57b" />
      <path d="M-12 2Q-10 -12 0 -14Q10 -12 12 2L0 7Z" fill="#071922" stroke="#ffcb73" strokeWidth="1.35" />
      <path d="M-8 -8L-1.5 -6Q-6 -3 -8 -8M8 -8L1.5 -6Q6 -3 8 -8" fill="#daffed" />
      <path d="M-12 0Q-4 -5 12 0L13 6L0 11L-13 6Z" fill="#0b523e" />
      <path d="M-12 0Q-3 -4 11 0L-9 2L6 4L-7 6Z" fill="#209a70" />
      <path d="M-10 -4L-8 0L-10 3L-8 7M10 -4L8 0L10 3L8 7" fill="none" stroke="#ed823b" strokeWidth="2.6" />
      <path d="M-11 -10Q-20 -11 -20 -19Q-11 -18 -11 -10Z" fill="#ffad46" />
      <path d="M-20 -19Q-11 -18 -11 -10Z" fill="#fff4bd" />
      <path d="M0 -18L2.5 -14L0 -11L-2.5 -14ZM0 6L3.5 10L0 14L-3.5 10Z" fill="#baffdc" stroke="#ffcc76" strokeWidth="1.4" />
      <path d="M14 -18L7 13L15 18" stroke="#fff0bc" strokeWidth=".8" fill="none" />
      <path d="M14 -18C13 -11 23 -11 20 2Q20 10 15 18" fill="none" stroke="#512931" strokeWidth="4" />
      <path d="M14 -18C13 -11 23 -11 20 2Q20 10 15 18" fill="none" stroke="#ffd283" strokeWidth="2" />
      <path d="M5 14L22 6" stroke="#fff4cb" strokeWidth="1.4" />
      <path d="M18 6L25 4L20 10Z" fill="#ffbd5c" />
    </g>
  );
}

function Mage() {
  return (
    <g strokeLinejoin="round" strokeLinecap="round">
      <path d="M-17 14Q-15 3 0 1Q15 2 18 15L10 21Q0 25 -11 20Z" fill="#23183e" stroke="#100924" strokeWidth="1.4" />
      <path d="M-16 10L-8 3H9L17 10L9 11L0 17L-8 11Z" fill="#7436ad" stroke="#ffca79" strokeWidth="1.3" />
      <path d="M-11 8L0 13L11 8" stroke="#d2a2ff" fill="none" />
      <path d="M0 8L3 13L0 17L-3 13Z" fill="#73ecff" stroke="#ffcb72" />
      <path d="M-11 -8H11L10 5Q0 11 -10 5Z" fill="#110d24" />
      {[-1, 1].map(s => (
        <g key={s} transform={`scale(${s} 1)`}>
          <path d="M8 -7Q14 -6 11 2Q9 6 13 8Q6 8 7 2L8 -2Z" fill="#ca9cff" />
          <ellipse cx="4" cy="-.7" rx="1.9" ry="1.4" fill="#a3faff" />
          <path d="M5 1L6 3L5 4L4 3Z" fill="#ffc168" />
        </g>
      ))}
      <path d="M-20 -6Q-14 -10 -8 -10Q-5 -23 6 -23Q13 -23 16 -16Q9 -20 9 -10Q19 -11 21 -6Q19 -2 12 -3Q0 -6 -11 -4Q-18 -3 -20 -6Z" fill="#352160" stroke="#120c29" strokeWidth="1.5" />
      <path d="M-8 -11Q-2 -27 13 -20Q7 -21 5 -14L2 -17L-3 -12Z" fill="#623e9a" />
      <path d="M-20 -6Q0 -13 21 -6Q19 -2 12 -3Q0 -6 -11 -4Q-18 -3 -20 -6Z" fill="#7333ae" stroke="#f6bf68" />
      <path d="M-8 -11L0 -10L9 -12M-3 -15L1 -17L4 -15L8 -20" fill="none" stroke="#ffd37c" />
      <path d="M0 -14L3 -10L0 -7L-3 -10Z" fill="#6ae9ff" stroke="#ffc764" />
      <path d="M16 -16V-13M16 -14L17 -12L19 -11L17 -10L16 -8L15 -10L13 -11L15 -12Z" fill="#ffe3a3" stroke="#f9bd63" strokeWidth=".6" />
      <path d="M-18 6L-14 19" stroke="#c08254" strokeWidth="2.6" />
      <path d="M-24 -2Q-25 11 -15 6Q-12 4 -14 -1Q-12 7 -19 5Q-23 4 -24 -2Z" fill="#fed285" stroke="#f5ae59" />
      <path d="M-19 -5L-16 0L-19 5L-22 0Z" fill="#f1bcff" />
      <circle cx="18" cy="6" r="4.1" fill="#45a9fc" opacity=".5" />
      <path d="M18 1L21 6L18 11L15 6Z" fill="#95faff" />
      <ellipse cx="18" cy="6" rx="6" ry="2" transform="rotate(-26 18 6)" stroke="#f0ccff" strokeWidth="1.2" fill="none" />
    </g>
  );
}

function Rogue() {
  return (
    <g strokeLinejoin="round">
      <path d="M-8 4 C-17 -10 -20 -1 -23 -10 Q-25 2 -16 3 L-22 4 Q-16 9 -9 8Z" fill="#e11d48" />
      <path d="M-19 12 Q-16 1 0 1 Q16 1 19 12 L12 20 Q0 24 -12 20Z" fill="#282535" stroke="#080813" strokeWidth="1.5" />
      <path d="M-12 10 L0 16 L12 10 M-10 15 L0 20 L10 15" fill="none" stroke="#b48b67" />
      <path d="M-11 5 L9 20" stroke="#603832" strokeWidth="4" />
      <path d="M-14 4 Q-14 -16 -2 -23 Q10 -21 13 -9 L15 3 L6 7 L-6 7Z" fill="#37344c" stroke="#100e1d" strokeWidth="1.4" />
      <path d="M-14 2 Q-12 -17 -2 -23 L-7 -12 L-1 -17 L9 -11 L2 -20 Q13 -15 14 1 L0 -9Z" fill="#57536d" />
      <path d="M-12 3 Q-10 -12 0 -15 Q10 -12 12 3Z" fill="#100a16" stroke="#df965e" strokeWidth="1.25" />
      <path d="M0 -19 L2.6 -15 L0 -12 L-2.6 -15Z" fill="#fc365f" stroke="#ffce84" />
      <path d="M-8 -8 L-1.5 -6 Q-6 -3 -8 -8 M8 -8 L1.5 -6 Q6 -3 8 -8" fill="#fff1f2" stroke="#fb617e" strokeWidth=".8" />
      <path d="M-10 -2 L0 -4 L10 -2 L8 5 L-8 6Z" fill="#a30d31" />
      <path d="M-9 -1 L0 -4 L9 -2 Q-1 -2 -8 2 M-9 4 Q0 1 9 0 Q4 4 -9 4" fill="#ec3151" />
      {[-1, 1].map((s) => (
        <g key={s} transform={`scale(${s} 1)`}>
          <path d="M10 3 Q19 1 21 10 L17 15 L10 11Z" fill="#474863" stroke="#cc9762" />
          <path d="M12 6 L20 9 M12 9 L19 12" stroke="#151420" />
          <path d="M10 17 Q18 10 24 -6 Q25 8 13 19Z" fill="url(#steel)" stroke="#100918" strokeWidth="1.2" />
          <path d="M12 17 Q19 9 24 -6 Q21 6 12 17" fill="#f1f5ff" />
          <path d="M7 13 L12 16 L17 21 L11 19Z" fill="#efb671" />
        </g>
      ))}
      <path d="M-13 1 Q0 9 13 1 Q11 10 -1 12 Q-13 11 -13 1Z" fill="#8d1232" stroke="#400c1e" />
      <path d="M-13 1 Q-1 8 13 1 Q5 9 -8 7 L-2 10 Q-13 9 -13 1" fill="#f23457" />
      <path d="M-10 4 L-7 7 L-10 10 L-13 7Z" fill="#b61939" stroke="#f7c98a" strokeWidth="1.2" />
    </g>
  );
}

function Cleric() {
  return (
    <g strokeLinejoin="round">
      <circle cy="-8" r="15.5" fill="#41225c" stroke="#f7ad42" strokeWidth="1.5" />
      <circle cy="-8" r="13" fill="none" stroke="#ffe487" strokeWidth=".8" />
      {Array.from({ length: 16 }, (_, i) => (
        <path key={i} transform={`rotate(${i * 22.5} 0 -8)`} d="M0 -26.8L1.6 -23L0 -21L-1.6 -23Z" fill={i % 2 ? '#ffb340' : '#fff7b7'} />
      ))}
      <path d="M-18 12Q-16 1 0 0Q16 1 18 12L10 21Q0 24 -10 21Z" fill="#412458" stroke="#1c1335" strokeWidth="1.3" />
      <path d="M-13 4L-5 19L0 12L5 19L13 4Z" fill="#fff3db" stroke="#e3a443" />
      <path d="M-12 5L-11 -8Q-10 -19 0 -19Q10 -19 11 -8L12 5Z" fill="#fff7e3" stroke="#b18b59" />
      <path d="M-9 -10H9V-1Q0 7 -9 -1Z" fill="#291a3c" />
      <path d="M-10 -13L0 -10L10 -13V-9L0 -7L-10 -9Z" fill="#7339aa" stroke="#fabb5e" />
      <path d="M0 -16L3.4 -10L0 -5.5L-3.4 -10Z" fill="#ae68ef" stroke="#ffe18e" strokeWidth="1.3" />
      {[-1, 1].map(s => (
        <g key={s} transform={`scale(${s} 1)`}>
          <path d="M8 -8L15 -14L13 -8L16 -9L10 -3Z" fill="#fff6ce" stroke="#e6a247" />
          <path d="M10 -5L12 -1L10 3L8 -1Z" fill="#9a4fd5" stroke="#f5bf57" />
          <ellipse cx="4" cy="-4.6" rx="1.7" ry="1.25" fill="#fffab0" />
          <path d="M10 2Q18 0 20 9L13 12L8 5Z" fill="#fffaeb" stroke="#eaaa44" />
        </g>
      ))}
      <path d="M-9 0Q0 5 9 0L7 5L0 8L-7 5Z" fill="#9044b4" stroke="#512067" />
      <path d="M0 5L2 10L6 12L2 14L0 19L-2 14L-6 12L-2 10Z" fill="#ffcd56" />
      <circle cy="12" r="2.2" fill="#fffcbe" />
      <path d="M-18 2L-13 17" stroke="#a96a2a" strokeWidth="3" />
      <path d="M-19 -5L-17 -1L-13 0L-16 3L-16 7L-20 5L-24 6L-23 2L-25 -1L-21 -1Z" fill="#fabc48" stroke="#8d4f27" />
      <circle cx="-19" cy="1.6" r="2.7" fill="#fff6b0" />
      <path d="M6 10L13 12L21 8L20 14L13 18L6 16Z" fill="#fff2c7" stroke="#b17143" />
      <path d="M6 16L13 18L20 14" fill="none" stroke="#ab3950" strokeWidth="2" />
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
