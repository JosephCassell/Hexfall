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
    <g strokeLinejoin="round" strokeLinecap="round">
      <path d="M-17 16L-13 0L12 -1L17 15L11 13L9 21L3 18L0 23L-5 18L-10 21L-11 13Z" fill="#213948" stroke="#101826" strokeWidth="1.5" />
      <path d="M-9 5L0 8L9 5M-8 10L0 13L8 10M-6 15L0 17L6 15M0 7V17" fill="none" stroke="#cec0a4" strokeWidth="1.7" />
      {[-1, 1].map(s => (
        <g key={s} transform={`scale(${s} 1)`}>
          <path d="M12 2L18 7L16 13" fill="none" stroke="#a9a39d" strokeWidth="4" />
          <path d="M14 7L21 9L19 14L12 12Z" fill="#414453" stroke="#d99a4c" />
          <path d="M13 13L12 19L15 15L15 20L18 15L20 18L19 13Z" fill="#e4d6b9" />
        </g>
      ))}
      <path d="M-15 1Q-19 -12 -9 -20L1 -23Q15 -19 15 -5L12 3L0 9Z" fill="#365c70" stroke="#121b28" strokeWidth="1.4" />
      <path d="M-12 -2Q-13 -14 1 -18Q13 -15 12 -2L7 4L-7 4Z" fill="#101827" stroke="#83a4a4" strokeWidth="1.3" />
      <path d="M-8 -15L-10 -18M-5 -17L-7 -20M-2 -18L-4 -21" stroke="#deba80" />
      <g transform="rotate(8 0 -6)">
        <path d="M-10 -6Q-10 -16 0 -16Q11 -15 10 -6L8 -2L5 -1L4 3H-4L-5 -1L-9 -2Z" fill="#d4c2a3" />
        <path d="M-9 -9L-1 -7Q-2 -1 -7 -4ZM9 -9L1 -7Q2 -1 7 -4Z" fill="#171420" />
        <path d="M-6 -6.5L-4 -6M6 -6.5L4 -6" stroke="#74ffda" strokeWidth="2.2" />
        <path d="M0 -5L-1.6 -2H1.6ZM-2 3V1M1 3V1" stroke="#403230" strokeWidth=".9" />
      </g>
      <path d="M0 4L3.5 8L0 12L-3.5 8Z" fill="#64ffd4" stroke="#d99a4c" strokeWidth="1.3" />
    </g>
  );
}

function Ghoul() {
  return (
    <g strokeLinejoin="round" strokeLinecap="round">
      <path d="M-19 8Q-23 -9 -13 -11L0 -17L13 -11Q23 -9 19 8L9 19H-9Z" fill="#303340" stroke="#121520" strokeWidth="1.6" />
      <path d="M-4 -13L0 -25L4 -13L10 -21L9 -9H-9L-10 -21Z" fill="#a6d728" stroke="#34411e" />
      <path d="M-14 -9L-6 -14H6L14 -9L13 5L7 14L0 16L-7 14L-13 5Z" fill="#506c4b" stroke="#142126" strokeWidth="1.5" />
      <path d="M-10 0Q0 -4 10 0L9 9L4 13H-4L-9 9Z" fill="#1d1022" stroke="#b12b42" strokeWidth="2" />
      <path d="M-5 10Q0 5 5 10L2 12H-2Z" fill="#e74b62" />
      {[-1, 1].map(s => (
        <g key={s} transform={`scale(${s} 1)`}>
          <path d="M9 -10L19 -17L16 -5L12 0Z" fill="#372d46" stroke="#1e1728" strokeWidth="1.4" />
          <path d="M11 -9L17 -14L14 -6Z" fill="#d75765" />
          <path d="M1 -7L13 -10L9 -3L4 -2Z" fill="#210f20" />
          <path d="M3 -6L11 -8Q8 -1 3 -6Z" fill="#ff5a38" />
          <path d="M7 -6.5L6.5 -4.8" stroke="#ffed72" strokeWidth="1.7" />
          <path d="M0 -6L5 -16L5 -11L13 -13L8 -9Z" fill="#a2ce37" />
          <path d="M1 0L3 4L4 0L7 7L9 0ZM2 12L3 8L5 11L6 8L8 10L12 4L11 10L7 13Z" fill="#fff1cd" />
          <path d="M14 -2Q22 -2 23 9L12 13L11 7Z" fill="#455d43" stroke="#212635" strokeWidth="1.3" />
          <path d="M17 4L21 0L20 7L15 9L13 6Z" fill="#93c82b" />
          <path d="M12 9Q8 14 9 22L14 12Q12 17 14 20L18 10L19 16L22 8Z" fill="#fff0c7" stroke="#302734" strokeWidth="1.1" />
        </g>
      ))}
      <path d="M-7 -2Q0 -7 7 -2L4 0L0 -1L-4 0Z" fill="#a4ad65" />
      <path d="M-4 -3L0 -4L4 -3L0 0Z" fill="#1c1d2e" />
    </g>
  );
}

function SkeletonArcher() {
  return (
    <g>
      <path d="M-18 12 L-14 3 L3 -1 L11 19 L5 16 L3 22 L-10 20 Z" fill="#7c1d3a" />
      <path d="M-9 7 L-18 -10 M-8 6 L-14 -14" stroke="#daac74" />
      <path d="M-17 -6 L-21 -9 L-20 -13 L-16 -10 Z M-13 -9 L-17 -13 L-16 -16 L-12 -13 Z" fill="#e3494e" />
      <g transform="translate(-4 0)"><Ribs y={12} w={8} /></g>
      <path d="M-16 4 Q-18 -19 -4 -21 Q10 -20 9 4 Z" fill="#94283b" stroke="#411827" />
      <path d="M-15 3 L-13 -11 L-4 -16 L6 -11 L8 3" fill="#291428" stroke="#ffb757" strokeWidth="1.4" />
      <Skull x={-4} y={-6} s={1.03} eye="#52f4ff" />
      <path d="M-17 1 Q-4 6 8 0 L10 6 Q-4 12 -18 6 Z" fill="#c53a43" stroke="#6b1b31" />
      <path d="M-4 -19 L-2 -16 L-4 -13 L-6 -16 Z" fill="#ffcf72" />
      <path d="M11 -17 L6 10 L11 18" fill="none" stroke="#dfb883" />
      <path d="M11 -17 C11 -10 20 -8 18 1 Q20 8 11 18" fill="none" stroke="#f8e7cf" strokeWidth="2.5" />
      <path d="M-9 13 L20 5" stroke="#fff1d0" strokeWidth="1.6" />
      <path d="M15 3 L23 4 L17 9 Z M15 -8 L18 -10 L20 -5 L17 -3 Z" fill="#72f5ff" />
    </g>
  );
}

function Shade() {
  return (
    <g className="anim-flicker">
      <path d="M-18 1 L-11 4 L-9 -6 L9 -6 L11 4 L18 1 L14 13 L4 18 L-4 22 L-2 16 L-11 14 Z" fill="#292757" stroke="#5955b0" />
      <path d="M-13 0 Q-15 -19 4 -21 L14 -17 L9 -16 Q15 -9 13 1 L0 9 Z" fill="#3b3b88" stroke="#696ec9" />
      <path d="M0 -15 Q14 -10 8 1 L0 6 L-8 1 Q-14 -10 0 -15 Z" fill="#080923" stroke="#999aff" strokeWidth="1.4" />
      <path d="M-8 -8 Q-2 -8 -2 -4 Q-7 -4 -8 -8 M8 -8 Q2 -8 2 -4 Q7 -4 8 -8" fill="#dbffff" />
      <path d="M0 -18 L2 -14 L0 -11 L-2 -14 Z M0 3 L4 8 L0 14 L-4 8 Z" fill="#cbffff" stroke="#8c8dfc" />
      {[-1, 1].map(s => (
        <g key={s} transform={`scale(${s} 1)`}>
          <path d="M5 -3 L6 -1 L5 0 L4 -1 Z M9 15 L10 17 L9 19 L8 17 Z" fill="#a9c1ff" />
          <path d="M3 5 L17 -3 L13 5 L5 9 L13 7 Q13 13 2 18 L6 12 Z" fill="#5c5dc1" />
          <path d="M12 5 Q20 -8 21 3 L18 8 L13 8 Z" fill="#383b7e" stroke="#686dc8" />
          <path d="M14 6 L13 14 L16 7 L16 13 L18 6 L19 11 L20 5 Z" fill="#c6fbff" />
        </g>
      ))}
    </g>
  );
}

function Brute() {
  return (
    <g>
      <path d="M-19 7 L-12 -2 H12 L19 7 L11 19 L0 22 L-11 18 Z" fill="#482930" />
      <ellipse cy="12" rx="6" ry="7" fill="#fc661c" />
      {[-1, 1].map(s => (
        <g key={s} transform={`scale(${s} 1)`}>
          <path d="M9 -2 L14 -13 L15 -6 L21 -10 L19 -4 L23 -4 L19 4 Z" fill="#f0d5aa" stroke="#7c5945" />
          <path d="M8 5 Q11 -7 19 -3 L22 4 Q19 9 10 8 Z" fill="#36445c" stroke="#8c4325" strokeWidth="1.6" />
          <path d="M2 11 Q10 10 12 6 M2 15 Q9 14 11 10 M1 19 Q7 18 9 15" fill="none" stroke="#d9cabc" strokeWidth="2.6" />
          <path d="M6 -8 Q19 -11 11 -20 Q13 -14 5 -15 Z" fill="#f5d6a8" stroke="#795143" strokeWidth="1.1" />
          <path d="M8 -15 L11 -9" stroke="#9e4932" strokeWidth="2.4" />
        </g>
      ))}
      <Skull y={-6} s={1.12} eye="#ff892c" />
      <path d="M-9 -9 L-1 -6 M9 -9 L1 -6" stroke="#ebcb9d" strokeWidth="2.3" />
      <path d="M0 -15 L2 -12 L0 -9 L-2 -12 Z" stroke="#914323" fill="#ff9939" />
      <path d="M-8 -2 L-5 3 H5 L8 -2 V5 L4 7 H-4 L-8 5 Z" fill="#ebcda6" stroke="#755443" />
      <path d="M-16 14 L-19 5" stroke="#74402b" strokeWidth="4" />
      <path d="M-21 8 L-23 2 L-21 -3 L-16 -4 L-12 1 L-13 7 Z" fill="#efd7b6" stroke="#58382c" />
      <path d="M-23 4 L-12 2" stroke="#343346" strokeWidth="3.2" />
    </g>
  );
}

function HexCaster() {
  return (
    <g>
      <path d="M-17 -6 L-9 -19 L9 -19 L18 -6 L10 9 L-10 9 Z" fill="none" stroke="#ecb759" strokeWidth="1.5" />
      <path d="M-15 -6 L-8 -17 H8 L16 -6 L9 7 H-9 Z" fill="none" stroke="#f066fc" />
      <path d="M-15 16 L-12 4 L-5 0 H7 L16 6 L18 13 L10 17 L8 21 L-5 23 Z" fill="#662164" stroke="#280e38" />
      <path d="M-5 20 L-4 9 H6 L7 21 L1 23 Z" fill="#461748" stroke="#e5a552" />
      <path d="M-11 3 Q-13 -10 1 -22 Q14 -10 13 3 L1 8 Z" fill="#9c3485" stroke="#37183d" />
      <path d="M-8 3 Q-10 -7 1 -14 Q12 -8 10 3 L1 7 Z" fill="#180c25" stroke="#fac773" />
      <path d="M-6 -4 L0 -1 Q-5 0 -6 -4 M8 -4 L2 -1 Q7 0 8 -4" fill="#ffbaff" stroke="#ffbaff" />
      <path d="M-6 -1 L1 2 L8 -1 L1 7 Z M1 -17 L4 -12 L1 -8 L-2 -12 Z" fill="#e9ac52" />
      <path d="M-10 3 L1 11 L13 3 L14 8 L1 14 L-12 8 Z" fill="#342040" stroke="#edb967" />
      <path d="M1 9 L4 12 L1 15 L-2 12 Z M1 16 L3 18 L1 21 L-1 18 Z" fill="#f994ff" />
      <g transform="translate(-14 7)">
        <circle r="5" fill="#e945f5" />
        <circle cx="-1" cy="-1" r="2.5" fill="#ffd6ff" />
        <g className="anim-spin-fill">
          <path d="M-8 0 L-4 -6 H4 L8 0 L4 6 H-4 Z" fill="none" stroke="#ffc7ff" strokeWidth="1.3" />
        </g>
      </g>
    </g>
  );
}

function Necromancer() {
  return (
    <g>
      <path d="M-13 17 L-14 2 L-12 -7 L-6 -1 L-8 -13 L0 -4 L13 -14 L12 -5 L19 -9 L16 2 L17 13 L5 22 L-6 21 Z" fill="#ded0af" stroke="#584643" />
      <path d="M-13 16 L-11 2 L3 -2 L17 4 L15 16 L3 22 L-7 21 Z" fill="#16465d" />
      <path d="M-5 8 L2 12 L10 8 M-6 12 L2 16 L10 12 M-5 16 L2 20 L9 16" fill="none" stroke="#e5d7c3" strokeWidth="1.6" />
      <path d="M-8 3 Q-11 -17 3 -18 Q15 -17 13 3 L3 8 Z" fill="#116078" stroke="#172237" strokeWidth="2.2" />
      <path d="M-4 -10 L10 -10 L9 -1 L5 4 H1 L-3 -1 Z" fill="#acb1c8" stroke="#252137" />
      <path d="M-6 -7 L-9 -17 L-3 -10 L3 -8 L9 -11 L14 -19 L11 -8 L3 -5 Z" fill="#e0bd82" />
      <path d="M3 -21 L6 -12 L3 -6 L0 -12 Z" fill="#76faff" stroke="#df9a46" strokeWidth="1.4" />
      <path d="M-4 -5 L2 -3 L0 -1 L-3 -2 Z M10 -5 L4 -3 L6 -1 L9 -2 Z" fill="#59edff" stroke="#171727" strokeWidth="1.4" />
      <path d="M-1 0 V2 M7 0 V2 M1 2 H5" stroke="#273047" />
      <Skull x={-7} y={5} s={0.57} eye="#6cffff" />
      <Skull x={14} y={5} s={0.57} eye="#6cffff" />
      <path d="M-13 16 L-15 -1" stroke="#bd8751" strokeWidth="2.3" />
      <path d="M-21 -10 Q-20 -3 -15 0 Q-9 -4 -10 -12" stroke="#f5dcaa" strokeWidth="1.6" fill="none" />
      <Skull x={-15} y={-7} s={0.56} eye="#5cffff" />
      <path d="M-1 10 L3 6 L6 10 L3 14 Z" fill="#80faff" />
      <path d="M6 12 L12 13 L19 10 L17 16 L11 20 L5 18 Z" fill="#f3e0be" stroke="#6d3648" />
      <path d="M12 13 L11 19 M7 14 L10 15 M13 15 L17 13" stroke="#175370" />
    </g>
  );
}

function Colossus() {
  return (
    <g strokeLinejoin="round">
      <path d="M-23 10 Q-24 -6 0 -7 Q24 -6 23 10 Q0 35 -23 10" fill="#271914" stroke="#120907" />
      <path d="M0 6 Q-11 11 0 23 Q11 11 0 6" fill="#ed490d" stroke="#c48948" strokeWidth="1.5" />
      <path d="M0 8 Q-7 13 0 20 Q7 13 0 8" fill="#ffbb25" />
      <path d="M0 10 L1.8 14 0 18 -1.8 14Z" fill="#fff8ce" />
      {[-1, 1].map((side) => (
        <g key={side} transform={`scale(${side} 1)`}>
          <path d="M10 2 L20 -11 19 -4 25 -7 21 4Z" fill="#c0a67a" stroke="#241714" />
          <path d="M4 8 Q11 7 15 3 M6 12 Q13 11 18 7 M6 16 Q13 15 16 12 M4 20 L11 18" stroke="#d9bd91" strokeWidth="2.4" fill="none" />
          <g transform="translate(17 3) rotate(23) scale(.56)">
            <path d="M-9 0 Q-10 -9 0 -10 Q10 -9 9 0 L8 4 5 5 4 9 -4 9 -5 5 -8 4Z" fill="#bba07d" stroke="#392115" strokeWidth="2" />
            <path d="M-7 -2 Q-1 -3 -1 2 Q-6 5 -7 -2 M7 -2 Q1 -3 1 2 Q6 5 7 -2 M0 2 L-2 6 2 6Z" fill="#1b100e" />
          </g>
          <path d="M7 -12 Q18 -11 14 -22 Q23 -13 10 -5Z" fill="#d0bb99" stroke="#301c14" strokeWidth="1.4" />
          <path d="M9 -12 L12 -7 M12 -13 L14.5 -9" stroke="#865629" strokeWidth="1.4" />
        </g>
      ))}
      <path d="M0 -17 Q11 -17 11 -7 L9 -3 10 0 6 2 5 6 0 8 -5 6 -6 2 -10 0 -9 -3 -11 -7 Q-11 -17 0 -17Z" fill="url(#bone)" stroke="#301c14" strokeWidth="1.4" />
      <path d="M-9 -9 Q-5 -8 -1 -5 L-2 -2 Q-9 0 -9 -9 M9 -9 Q5 -8 1 -5 L2 -2 Q9 0 9 -9 M0 -3 L-2 1 2 1Z" fill="#170f0b" />
      <path d="M-7.8 -6.8 L-2.5 -4.6 Q-6 -2.5 -7.8 -6.8 M7.8 -6.8 L2.5 -4.6 Q6 -2.5 7.8 -6.8" fill="#ffde68" stroke="#ff670a" strokeWidth=".65" />
      <path d="M-5 3 Q0 5 5 3 M-2.5 2 V5 M0 2 V6 M2.5 2 V5" fill="none" stroke="#462a19" strokeWidth="1" />
      <path d="M0 -17 L2.3 -12 0 -8 -2.3 -12Z" fill="#ffb12e" stroke="#905222" strokeWidth="1.2" />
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
    <g strokeLinejoin="round" strokeLinecap="round">
      <path d="M-13 18L-16 5Q-10 -4 4 -1L15 5L13 17L7 21L3 19L0 23L-6 20L-11 22Z" fill="#883c33" stroke="#321e29" strokeWidth="1.5" />
      <path d="M-2 7Q7 3 11 8L8 16L0 17Z" fill="#291925" />
      <path d="M1 10L9 8M1 13L8 11M2 16L7 14" stroke="#e7c898" strokeWidth="1.6" />
      <path d="M-12 10L-5 8L-3 15L-10 17Z" fill="#c06e47" stroke="#512932" />
      <path d="M-10 10L-10 8M-7 9L-7 7M-5 16L-5 14" stroke="#fbd6a0" />
      <g transform="rotate(17 2 -8)">
        <path d="M-9 -11L-13 -18L-8 -16L-10 -22L-5 -18L-5 -24L1 -17Z" fill="#32422b" />
        <path d="M-10 -12Q-8 -23 5 -21Q16 -19 15 -8L13 -1L11 5L-3 6L-8 1L-12 -3Z" fill="#84ad5c" stroke="#26342b" strokeWidth="1.5" />
        <path d="M-8 -12Q1 -19 10 -16L5 -12L-4 -10Z" fill="#afcb73" />
        <path d="M-5 -16L7 -14M-2 -17L-3 -14M2 -16L1 -13M6 -16L5 -13" stroke="#46302e" strokeWidth="1.1" />
        <circle cx="-3" cy="-7" r="4.7" fill="#1a2922" />
        <circle cx="7.5" cy="-7" r="3.5" fill="#203129" />
        <circle cx="-3" cy="-7" r="2.9" fill="#edff98" />
        <circle cx="8" cy="-6.7" r="1.6" fill="#d8ff7e" />
        <path d="M2 -6L4 -3H1Z" fill="#35422c" />
        <path d="M-5 0Q3 -4 10 0L8 4L-3 5Z" fill="#301524" />
        <path d="M-3 0L-2 2L0 -1L2 1L3 -1L6 1L7 -1M3 4L4 2L6 4Z" fill="#fff2cc" />
        <path d="M8 -17Q13 -22 17 -14Q15 -11 8 -17Z" fill="#c74b24" stroke="#ffa934" />
      </g>
      <path d="M-13 3L-19 9M14 6L18 12" stroke="#526c43" strokeWidth="7" />
      <path d="M15 6L19 11" stroke="#e5cb9d" strokeWidth="5" />
      <path d="M-22 -2Q-21 -12 -12 -10Q-8 -9 -8 -5Q-13 -1 -22 -2ZM-24 3Q-24 -3 -16 -3L-13 0Q-16 4 -24 3Z" fill="#d45625" stroke="#ffb941" strokeWidth="1.4" />
      <path d="M-18 -7H-17M-14 -8H-13M-20 0H-19" stroke="#ffefa6" strokeWidth="1.8" />
      {[-1, 1].map(s => (
        <path key={s} transform={`scale(${s} 1)`} d="M13 10L18 7L23 10L22 15L20 12L18 17L16 13L14 16Z" fill="#95bf6b" stroke="#34432c" strokeWidth="1.2" />
      ))}
    </g>
  );
}

function Vampire() {
  return (
    <g>
      <path d="M-20 10 L-14 0 L-18 -14 L0 -4 L18 -14 L14 0 L20 10 L11 19 L8 15 L0 22 L-8 15 L-11 19 Z" fill="#8e1436" stroke="#d24c59" />
      <path d="M-18 -14 L0 -4 L18 -14" fill="none" stroke="#e6b666" strokeWidth="1.3" />
      <path d="M-16 13 Q-12 -3 0 1 Q14 -3 16 13 L8 19 L0 22 L-9 19 Z" fill="#24192c" />
      <path d="M-8 6 L0 21 L8 6" fill="#8a1531" stroke="#e3b864" />
      <path d="M-5 6 L0 15 L5 6" fill="#fae4ed" />
      <path d="M-10 -7 L-15 -11 L-10 -1 L-7 3 L0 7 L7 3 L10 -1 L15 -11 L10 -7 Q9 -19 0 -18 Q-9 -19 -10 -7 Z" fill="#f0dce5" stroke="#573449" />
      <path d="M-10 -4 Q-15 -20 0 -21 Q15 -20 10 -4 L7 -13 L0 -9 L-7 -13 Z" fill="#21172c" stroke="#42334b" />
      {[-1, 1].map(s => (
        <g key={s} transform={`scale(${s} 1)`}>
          <path d="M1 -6 L8 -9 Q7 -3 2 -4 Z" fill="#351125" />
          <ellipse cx="4.3" cy="-6" rx="1.6" ry="1.1" fill="#ff2544" />
          <circle cx="11" cy="-1" r="1.3" stroke="#f2b65e" fill="none" />
        </g>
      ))}
      <path d="M-5 0 Q0 -2 5 0 Q0 6 -5 0 Z" fill="#600d2c" />
      <path d="M-4 0 L-2 4 L-2 0 M4 0 L2 4 L2 0" fill="#fff" />
      <path d="M0 7 L3 10 L0 14 L-3 10 Z" fill="#ff233e" stroke="#f4ba63" />
    </g>
  );
}

function Bloater() {
  return (
    <g>
      <ellipse cx="1" cy="5" rx="19" ry="17" fill="#a5a344" stroke="#656124" strokeWidth="2" />
      <path d="M-22 1 L-21 -11 L-17 -8 L-16 -17 L-11 -12 L-8 -19 L0 -13 L9 -18 L12 -12 L17 -15 L17 -8 L21 -11 L22 1 L14 5 L0 -3 L-15 5 Z" fill="#4c3039" />
      <path d="M-9 -5 Q-10 -20 0 -20 Q11 -20 10 -5 L7 1 H-6 Z" fill="#908337" />
      <path d="M-8 -13 L0 -10 L9 -13 L7 -7 Q10 4 0 3 Q-9 4 -7 -7 Z" fill="#201723" />
      {[-1, 1].map(k => (
        <g key={k} transform={`scale(${k} 1)`}>
          <ellipse cx="4" cy="-9" rx="2" ry="1.4" fill="#fff090" />
          <path d="M0 -5 H5 L4 -1 L2.5 -4 L1 0 Z M5 2 L9 -5 L8 2 Z" fill="#ffe5b6" />
        </g>
      ))}
      <path d="M-22 9 Q-22 1 -15 0 Q-7 1 -7 10 L-10 18 L-18 15 Z" fill="#372332" />
      {['#6e291f', '#ff9945'].map((color, i) => (
        <path key={color} d="M-6 5 L-2 6 L0 10 L5 11 L8 6 L13 5 M4 10 L9 14 L8 17 M3 12 L-2 14 L-3 19" stroke={color} strokeWidth={i ? 1.3 : 3.3} fill="none" />
      ))}
      {[[-15, -6, 3], [15, -6, 3], [-18, 6, 2], [-12, 7, 2], [3, 11, 3.6], [14, 5, 2.4]].map(([x, y, r]) => (
        <g key={x} transform={`translate(${x} ${y})`}>
          <circle r={r} fill="#ff7529" stroke="#5e2320" />
          <circle cy="-0.6" r={r * 0.52} fill="#ffea87" />
        </g>
      ))}
    </g>
  );
}

function Shieldbearer() {
  return (
    <g>
      <path d="M-19 10 Q-15 -1 -3 1 Q9 1 14 14 L-7 21 Z" fill="#213961" stroke="#111629" />
      <path d="M-11 -15 Q-8 -23 1 -22 L7 -19 L-3 -12 Z" fill="#1ca3af" stroke="#154856" />
      <Skull x={-4} y={-6} eye="#55ffdf" />
      <path d="M-15 -9 Q-14 -19 -4 -19 Q6 -19 7 -9 Z" fill="#354762" stroke="#162440" />
      <path d="M-15 -9 H7 M-4 -18 V-10" stroke="#ecc080" strokeWidth="1.7" />
      <path d="M-4 -13 L-1 -9 L-4 -6 L-7 -9 Z" fill="#76ffe2" stroke="#b87935" />
      <path d="M-12 14 L-21 -4 L-20 -9 L-16 -6 L-10 12 Z" fill="#cfd9df" />
      <path d="M-18 11 L-9 7" stroke="#da9a50" strokeWidth="2.3" />
      <path d="M-6 1 L7 -4 L20 1 L18 13 L7 21 L-4 16 Z" fill="#173465" stroke="#e1ad62" strokeWidth="1.8" />
      <path d="M7 -1 V18 M-3 4 L7 9 L17 4 M-2 9 L7 14 L16 9" fill="none" stroke="#daad68" strokeWidth="1.8" />
      <circle cx="7" cy="8" r="5.9" fill="#23334a" stroke="#ffcf85" />
      <Skull x={7} y={8} s={0.5} eye="#62ffe7" />
    </g>
  );
}

function Acolyte() {
  return (
    <g>
      <path d="M-10 19 L-8 -3 L15 -3 L19 12 L8 21 L1 23 Z" fill="#164344" stroke="#cf9f58" />
      <path d="M-9 6 Q-12 -18 3 -20 Q18 -19 16 5 L5 11 Z" fill="#256862" stroke="#103037" />
      <path d="M-6 0 Q-8 -13 4 -13 Q14 -12 13 1 L5 8 Z" fill="#1d1c2a" stroke="#f2c379" strokeWidth="1.4" />
      <ellipse cx="3.5" cy="-3" rx="7.8" ry="9.3" fill="#e0cfaa" />
      <circle cx="4" cy="-14" r="3" fill="#17413b" stroke="#efc383" strokeWidth="1.3" />
      <path d="M4 -16 L5 -14 L4 -12 L3 -14 Z" fill="#bdfff0" />
      {[0, 7].map(x => (
        <g key={x} transform={`translate(${x} -4)`}>
          <ellipse rx="2.6" ry="2" fill="#143735" />
          <ellipse rx="1.5" ry="0.9" fill="#8effee" />
          <path d="M0 2 L1 4 L0 5 L-1 4 Z" fill="#24766b" />
        </g>
      ))}
      <path d="M-7 1 Q2 8 15 1 L16 7 Q2 15 -8 7 Z" fill="#2c8074" stroke="#163c3a" strokeWidth="1.6" />
      <path d="M-6 9 Q2 19 14 9" stroke="#efc380" strokeDasharray="1 2.2" strokeLinecap="round" strokeWidth="2" fill="none" />
      <path d="M3 12 L6 16 L3 21 L0 16 Z" fill="#9bffee" stroke="#d49b54" />
      <path d="M-10 18 L-10 -10 C-10 -16 -17 -15 -17 -8" fill="none" stroke="#d3a266" strokeWidth="2" />
      <path d="M-17 -9 L-22 -4 L-21 4 L-17 8 L-13 4 L-12 -4 Z" fill="#b18246" stroke="#44322d" />
      <path d="M-20 -4 H-14 L-15 4 H-20 Z" fill="#8ffff0" />
      <path d="M-17 -5 V5" stroke="#315053" />
    </g>
  );
}

function Phylactery() {
  return (
    <g strokeLinejoin="round" strokeLinecap="round">
      <path d="M-16 18L-10 12L-9 7H9L10 12L16 18L10 22H-10Z" fill="#383e56" stroke="#131823" strokeWidth="1.4" />
      <path d="M-14 17L0 19L14 17M-12 9H12" stroke="#eda953" strokeWidth="1.8" fill="none" />
      <circle cy="-21" r="3.4" fill="#6dffd8" stroke="#df9c43" strokeWidth="1.9" />
      <path d="M-6 -16Q-16 -9 -9 6L-6 9H6L9 6Q16 -9 6 -16Z" fill="#0c5659" stroke="#83ead7" strokeWidth="1.2" />
      {[-1, 1].map(s => (
        <g key={s} transform={`scale(${s} 1)`}>
          <path d="M10 -10C16 -17 21 -5 11 2M5 -15Q10 -6 6 7" stroke="#e8a54a" strokeWidth="1.9" fill="none" />
          <path d="M20 -5L24 1L20 7L16 1Z" fill="#26263e" stroke="#d69a4d" />
          <path d="M20 -2L22 1L20 4L18 1ZM6 11L8 14L6 17L4 14Z" fill="#5dffda" />
        </g>
      ))}
      <path d="M-10 -15L-4 -19H4L10 -15L7 -12H-7ZM-10 6H10L12 10H-12Z" fill="#c68638" stroke="#fadc8d" strokeWidth="1.2" />
      <path d="M0 -11L6 -4L0 5L-6 -4Z" fill="#52ffcd" />
      <path d="M0 -11V-2L-6 -4Z" fill="#c6fff2" />
      <path d="M-3 -5L-1.5 -4M3 -5L1.5 -4" stroke="#12343b" strokeWidth="1.7" />
      <path d="M0 11L2 15L0 18L-2 15Z" fill="#6dffe2" />
    </g>
  );
}

function Golem() {
  return (
    <g>
      <path d="M-16 -4 L16 -4 L14 15 L7 21 H-7 L-14 15 Z" fill="#434052" stroke="#232638" />
      {[-1, 1].map(s => (
        <g key={s} transform={`scale(${s} 1)`}>
          <path d="M9 -9 L14 -15 L20 -9 L23 -2 L18 2 L10 0 Z" fill="#827669" stroke="#252537" />
          <path d="M10 -10 L14 -15 L19 -10 L21 -6 L10 -5 Z" fill="#c5ab89" />
          <path d="M11 -2 L20 -4 L21 7 L15 14 L8 12 Z" fill="#514d63" stroke="#27263a" />
          <path d="M10 5 L18 6 L18 11 L13 16 L9 13 Z" fill="#b89a78" stroke="#453b42" />
          <path d="M12 7 L11 14 M15 7 L14 14" stroke="#594e52" />
          <path d="M15 -10 L18 -8 L15 -5 L12 -7 Z" fill="#aef6ff" stroke="#428da8" />
          <path d="M1 -1 L10 -5 L12 3 L9 8 L3 7 Z" fill="#a59880" stroke="#463d4e" />
          <circle cx="8" cy="1" r="1.4" fill="#deb473" />
        </g>
      ))}
      <path d="M-9 -14 L-6 -19 H6 L9 -14 L7 -3 L0 0 L-7 -3 Z" fill="#24263b" stroke="#141625" />
      <path d="M-9 -12 L-8 -18 L-5 -20 H6 L9 -17 L9 -12 Z" fill="#c4a98a" />
      <path d="M-6 -10 H6" stroke="#98faff" strokeWidth="2.6" />
      <path d="M-5 -8 H5 V-3 H-5 Z" fill="#9c8f85" />
      <path d="M-2 -7 V-3 M0 -7 V-3 M2 -7 V-3" stroke="#282638" />
      <path d="M0 -15 L2 -12 L0 -9 L-2 -12 Z" fill="#eeaa4e" />
      <path d="M0 -1 L10 9 L0 19 L-10 9 Z" fill="#25283a" stroke="#d59954" strokeWidth="1.5" />
      <path d="M0 5 L4 9 L0 13 L-4 9 Z M0 2 V5 M0 13 V16 M4 9 H7 M-7 9 H-4" stroke="#8defff" strokeWidth="1.7" fill="none" />
    </g>
  );
}

function NullWight() {
  return (
    <g>
      <path d="M-12 17 L-12 3 Q4 -7 19 4 L20 10 L9 20 L3 22 Z" fill="#26324c" stroke="#b59962" />
      <path d="M-6 2 Q-10 -18 4 -19 Q17 -19 14 1 L4 7 Z" fill="#cbb995" stroke="#776748" />
      <path d="M-5 -13 L13 -11 M-6 -9 L13 -14 M-5 -2 L13 1 M-5 2 L13 -2" stroke="#8f7a5e" strokeWidth="1.2" />
      <path d="M-6 -9 L14 -8 L13 -4 L-5 -2 Z" fill="#121a33" />
      <path d="M-3 -7 L3 -6 Q0 -2 -3 -7 M11 -7 L5 -6 Q9 -2 11 -7" fill="#7eeaff" />
      <path d="M-7 0 Q4 7 15 0 L17 6 Q6 13 -8 6 Z" fill="#1379ab" stroke="#223350" strokeWidth="1.4" />
      <path d="M-5 9 L12 17 M-5 14 L13 8 M-1 18 L11 13" stroke="#c9b790" strokeWidth="2.8" />
      <path d="M-12 17 L-14 -6" stroke="#dfc28c" strokeWidth="2.3" />
      <path d="M-14 0 Q-23 -7 -12 -18 L-10 -19 Q-13 -10 -10 -7 Z" fill="#334261" stroke="#94a3bb" />
      <path d="M-14 -3 Q-17 -9 -12 -15" stroke="#76ecff" strokeWidth="1.4" fill="none" />
      {[[4, 12, 1], [4, -13, 0.6], [-14, 0, 0.65]].map(([x, y, k]) => (
        <g key={y} transform={`translate(${x} ${y}) scale(${k})`}>
          <path d="M0 -8 L6 0 L0 8 L-6 0 Z" fill="#192335" stroke="#e7c77f" />
          <circle r="2.5" fill="none" stroke="#8cf1ff" strokeWidth="1.3" />
          <path d="M-2 4 L2 -4" stroke="#8cf1ff" strokeWidth="1.3" />
        </g>
      ))}
    </g>
  );
}

function Spellbane() {
  return (
    <g>
      <path d="M-16 13 Q-14 -3 1 -3 Q18 -3 19 12 L7 19 L3 22 L-9 20 Z" fill="#38445b" stroke="#151729" />
      <path d="M-9 5 L10 18 M12 5 L-6 18" stroke="#ecb967" strokeWidth="2.2" />
      <path d="M-7 -10 L11 -10 L10 1 L2 7 L-6 2 Z" fill="#171928" stroke="#506078" />
      <path d="M-6 -2 L2 0 L10 -2 L9 2 L2 7 L-5 2 Z" fill="#505e78" />
      <path d="M-3 -1 V2 M-1 0 V4 M5 0 V4 M7 -1 V2" stroke="#0c1120" />
      <path d="M-5 -7 L1 -4 Q-4 -2 -5 -7 M9 -7 L3 -4 Q8 -2 9 -7" fill="#ffb12e" stroke="#ffda78" />
      <path d="M9 -14 Q10 -22 16 -17 Q11 -17 10 -9 Z" fill="#ff5949" />
      <path d="M-13 -8 L-6 -12 L-3 -20 H7 L10 -12 L17 -8 Z" fill="#252938" stroke="#79869d" />
      <path d="M-5 -13 H9" stroke="#b52c46" strokeWidth="2.6" />
      <path d="M-13 -8 H17 M2 -8 V6" stroke="#dfa94e" strokeWidth="1.4" />
      <path d="M2 -15 L5 -11 L2 -8 L-1 -11 Z" fill="#ffcd62" />
      <path d="M10 0 Q18 -6 22 5 L17 10 L10 7 Z M-7 0 Q-14 -5 -18 4 L-13 10 L-7 7 Z" fill="#202237" stroke="#ca934a" strokeWidth="1.2" />
      <path d="M11 4 L19 7 M-8 4 L-15 7" stroke="#e7af62" strokeWidth="1.6" />
      <circle cx="2" cy="12" r="4.7" fill="#171726" stroke="#dfa94e" />
      <path d="M2 8 L4 12 L2 16 L0 12 Z" fill="#ffc253" />
      <path d="M-15 13 L-19 -7 L-17 -13 L-14 -7 L-12 13 Z" fill="#9eaec1" stroke="#24263a" />
      <path d="M-17 -7 L-14 9" stroke="#171726" strokeWidth="1.5" />
      <path d="M-19 9 L-14 12 L-9 9" stroke="#efb467" strokeWidth="2" fill="none" />
    </g>
  );
}

function Banshee() {
  return (
    <g>
      <path d="M-12 5 L-9 -4 L8 -4 L13 3 L8 12 L13 16 L5 15 L1 22 L-5 15 L-10 19 L-8 11 Z" fill="#176565" stroke="#328f94" />
      <path d="M-8 4 L0 9 L8 4 L6 12 L0 15 L-6 12 Z" fill="#162639" stroke="#93c9c5" />
      <path d="M0 6 L3 10 L0 15 L-3 10 Z" fill="#82fff0" />
      <path d="M-9 -2 Q-12 -15 0 -16 Q12 -15 9 -2 L5 5 L0 7 L-5 5 Z" fill="#c2e4db" stroke="#185255" />
      <ellipse cy="1.2" rx="3.6" ry="5" fill="#0a172b" />
      <path d="M-2 4 Q0 1 2 4" stroke="#2d8f88" strokeWidth="1.1" />
      {[-1, 1].map(s => (
        <g key={s} transform={`scale(${s} 1)`}>
          <path d="M0 -12 Q4 -21 10 -21 Q8 -15 15 -16 Q12 -10 21 -11 Q19 -2 11 -2 L14 5 Q6 2 8 -6 Q8 -11 0 -12" fill="#247d7d" />
          <path d="M2 -12 Q11 -12 12 -18 Q15 -14 10 -9 Q7 -4 13 3 Q5 0 8 -7 Q9 -10 2 -12 M12 -6 Q16 -7 18 -13 Q20 -7 12 -3" fill="#69e7d0" />
          <path d="M1 -6 Q4 -11 8 -6 Q7 0 2 -3 Z" fill="#11213a" />
          <path d="M2 -5 Q5 -8 7 -6 Q6 -3 2 -5" fill="#d8ffff" />
          <path d="M6 -3 L6 1 L5 -3" fill="#047378" />
          <path d="M10 4 Q19 -3 20 5 L19 12 L17 6 L15 14 L14 7 L11 11 L14 3 Z" fill="#c7fff0" />
        </g>
      ))}
      <path d="M0 -17 L3 -12 L0 -8 L-3 -12 Z" fill="#e9ffff" stroke="#6c92a8" />
    </g>
  );
}

function Wisp() {
  return (
    <g>
      <path d="M-4 -9 C-9 -16 5 -16 0 -24 Q11 -16 4 -8 L4 9 Q-1 14 1 22 Q-7 17 -4 9 Z" fill="#f2cdff" />
      {[-1, 1].map(s => (
        <g key={s} transform={`scale(${s} 1)`}>
          <path d="M6 9 C26 1 10 -8 10 -18 C3 -9 17 -6 6 9 Q4 14 8 20 Q7 13 13 9 Z" fill="#9932ef" />
          <path d="M9 6 Q18 0 11 -10 Q14 -2 9 6" fill="#efafff" />
          <path d="M17 6 L20 2 L22 6 L20 10 Z M15 -11 L16 -14 L17 -11 L16 -9 Z" fill="#c893ff" />
          <circle cx="13" cy="14" r="1.2" fill="#b9faff" />
        </g>
      ))}
      <circle r="11.3" fill="#1c103a" stroke="#c469ff" strokeWidth="1.7" />
      <path d="M-9 0 Q0 -12 9 0 Q0 12 -9 0 Z" fill="#f1ceff" stroke="#9b3afc" strokeWidth="1.3" />
      <path d="M0 -6 L3.4 0 L0 6 L-3.4 0 Z" fill="#180c3c" />
      <path d="M0 -3 L1 0 L0 3 L-1 0 Z" fill="#bfffff" />
      <circle cx="-4" cy="-2" r="1.1" fill="white" />
      <path d="M-5 7 L-3 8 M3 8 L5 7" stroke="#ebaaff" strokeWidth="1.3" />
    </g>
  );
}

function Cyclops() {
  return (
    <g strokeLinejoin="round" strokeLinecap="round">
      <path d="M-19 10Q-22 -5 -8 -6H10Q23 -2 19 11L12 20L0 23L-13 19Z" fill="#ae6041" stroke="#3f2025" strokeWidth="1.5" />
      <path d="M9 -5Q19 -10 23 3L21 10L18 6L16 13L13 7L10 10L6 3Z" fill="#50262a" stroke="#2a1822" />
      <path d="M12 -3L16 2L17 -2L21 3" fill="none" stroke="#8e4b37" strokeWidth="2"/>
      <path d="M-5 10L0 13L11 8" stroke="#42252b" strokeWidth="2" fill="none"/>
      <path d="M-4 10L-3 17L-1 11M-1 13L1 20L3 12M4 12L6 17L8 10M9 9L11 14L12 8" fill="#ffdea1"/>
      <path d="M-5 -14L-4 -21L-1 -19L2 -24L6 -15" fill="#be3b22" stroke="#632329"/>
      <path d="M-9 -9Q-7 -19 1 -18Q10 -17 11 -9L17 -12L11 -3L9 5Q1 12 -7 6L-10 -2L-15 -11Z" fill="#d58857" stroke="#552829" strokeWidth="1.4"/>
      <path d="M-6 3Q1 0 8 3Q2 8 -6 3" fill="#391924"/>
      <path d="M-7 -2Q-4 0 -3 5Q-8 6 -7 -2M9 -2Q6 0 5 5Q10 6 9 -2" fill="#fff0cc"/>
      <ellipse cx="1" cy="-7" rx="8.3" ry="7" fill="#fff1c8" stroke="#592623" strokeWidth="2"/>
      <circle cx="1" cy="-7" r="5.6" fill="#ffae17"/>
      <ellipse cx="1" cy="-7" rx="2.4" ry="4.6" fill="#241628"/>
      <circle cx="3" cy="-9" r="1.45" fill="white"/>
      <path d="M-8 -14L-1 -12M10 -14L4 -12" stroke="#75352c" strokeWidth="3"/>
      <g transform="rotate(-16 -15 6)">
        <path d="M-15 6V18" stroke="#553128" strokeWidth="4"/>
        <path d="M-22 8V-2L-16 -6L-9 -3L-8 7L-14 12Z" fill="#352a40" stroke="#1d1423"/>
        <path d="M-22 -1L-16 1L-9 -1M-22 6L-15 9L-8 6" stroke="#d59148" strokeWidth="1.6" fill="none"/>
        <path d="M-15 1L-12 5L-15 8L-18 5Z" fill="#ffbf41"/>
      </g>
    </g>
  );
}

function LootCarrier() {
  return (
    <g>
      <ellipse cx="9" cy="3" rx="13" ry="14" fill="#a93732" stroke="#4a2125" strokeWidth="1.5" />
      <path d="M14 -9 Q22 1 14 15" fill="none" stroke="#562329" strokeWidth="3" />
      <path d="M15 -5 L18 -6 M16 0 L20 -1 M16 5 L20 5 M15 10 H18" stroke="#f7bf66" />
      <path d="M3 -12 L3 -21 L8 -16 L12 -20 L13 -14 L18 -15 L15 -8 Z" fill="#ffbf33" stroke="#a55c1c" />
      <path d="M2 -9 L6 -16 L9 -10 L6 -5 Z" fill="#6fffe6" />
      <path d="M2 -10 L16 -7" stroke="#ffdc74" strokeWidth="2.3" />
      <path d="M-14 17 L-13 6 L3 4 L10 20 L-3 23 Z" fill="#39304b" />
      <path d="M-19 5 Q-19 -16 -6 -17 Q6 -16 7 4 L-4 11 Z" fill="#62374d" stroke="#2b1827" />
      <path d="M-16 2 Q-17 -8 -6 -12 Q4 -9 4 2 L-5 9 Z" stroke="#ffc45d" fill="#130e21" />
      <path d="M-6 -16 L-4 -12 L-6 -9 L-8 -12 Z" fill="#ffce69" />
      {[-10, -2].map(x => <ellipse key={x} cx={x} cy="-3" rx="1.75" ry="2.6" fill="#ffe17a" />)}
      <path d="M-17 0 Q-7 5 5 0 L8 7 Q-4 16 -17 8 Z" fill="#178b8b" stroke="#123e4e" />
      <path d="M-15 4 Q-6 9 6 4" fill="none" stroke="#56d6c6" strokeWidth="1.3" />
      <circle cy="15" r="3" stroke="#f6bc48" strokeWidth="1.6" fill="#592b29" />
      <path d="M-20 8 L-16 5 L-12 8 V15 L-16 17 L-20 14 Z" stroke="#bc792f" strokeWidth="1.5" fill="#ffef9b" />
      <path d="M-21 8 H-11 M-19 14 H-12" stroke="#ffbb36" strokeWidth="1.8" />
    </g>
  );
}

function CursedTotem() {
  return (
    <g strokeLinejoin="round" strokeLinecap="round">
      <path d="M-8 20L-4 15V-10H4V15L8 20L0 23Z" fill="#563023" stroke="#261924" strokeWidth="1.5" />
      <path d="M-18 -1H18" stroke="#7b4730" strokeWidth="5" />
      <path d="M-6 0L6 7M6 0L-6 7M-6 15H6" stroke="#d19d60" strokeWidth="1.6" />
      {[-1, 1].map(s => (
        <g key={s} transform={`scale(${s} 1)`}>
          <path d="M6 -12Q16 -11 13 -22Q23 -12 9 -7ZM5 -12L8 -20L9 -11Z" fill="#e3d1ab" stroke="#614133" />
          <path d="M10 0L8 20L12 16L14 19L14 0Z" fill="#be2e46" />
          <path d="M15 -4V4M18 -4V4" stroke="#dfac6f" strokeWidth="1.6" />
          <path d="M16 -3Q11 -6 17 -11L17 -8L20 -10Q22 -3 16 -3Z" fill="#c5fb4f" />
          <Skull x={16} y={7} s={.54} eye="#d2ff5b" />
          <path d="M14 11L15 17L17 11Z" fill="#ebd7b6" />
        </g>
      ))}
      <path d="M-3 -16L-4 -22L-1 -20L1 -26Q8 -20 2 -16Z" fill="#c5fb4f" />
      <Skull y={-9} s={1.04} eye="#c5ff34" />
      <path d="M0 -17L2 -14L0 -12L-2 -14Z" fill="#ba2830" stroke="#d89645" />
      <path d="M0 5L4 10L0 16L-4 10Z" fill="#ceff62" stroke="#20172a" strokeWidth="1.8" />
    </g>
  );
}

function CryptWeaver() {
  return (
    <g>
      {/* Spider legs */}
      <path
        d="M-6 2 L-19 -10 L-22 6 M-6 6 L-20 4 L-21 18 M6 2 L19 -10 L22 6 M6 6 L20 4 L21 18"
        stroke="#e7e2d6"
        strokeWidth="2.2"
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Brood abdomen */}
      <ellipse cx="0" cy="-9" rx="11" ry="9" fill="#27272a" stroke="#52525b" strokeWidth="1.2" />
      <circle cx="-4" cy="-11" r="2.8" fill="#a3e635" />
      <circle cx="4" cy="-9" r="3.2" fill="#84cc16" />
      <circle cx="0" cy="-5" r="2.2" fill="#bef264" />
      {/* Arachnid skull & fangs */}
      <ellipse cx="0" cy="5" rx="8" ry="6.5" fill="#e7e2d6" stroke="#3f3f46" strokeWidth="1.2" />
      <circle cx="-3.5" cy="4" r="1.8" fill="#a3e635" />
      <circle cx="3.5" cy="4" r="1.8" fill="#a3e635" />
      <circle cx="-6" cy="2" r="1.1" fill="#bef264" />
      <circle cx="6" cy="2" r="1.1" fill="#bef264" />
      <path d="M-4 10 L-2 17 M4 10 L2 17" stroke="#27272a" strokeWidth="2.4" strokeLinecap="round" />
    </g>
  );
}

function AshenHierophant() {
  return (
    <g>
      {/* Solar fire halo */}
      <circle cx="0" cy="-8" r="14" fill="none" stroke="#f97316" strokeWidth="1.6" strokeDasharray="3 2" />
      {/* Robes & miter */}
      <path d="M-16 21 L-10 -2 L10 -2 L16 21 Z" fill="#1c1917" stroke="#b45309" strokeWidth="1.2" />
      <path d="M-7 -6 L0 -24 L7 -6 Z" fill="#7c2d12" stroke="#f59e0b" strokeWidth="1.2" />
      {/* Skull face */}
      <circle cx="0" cy="-3" r="6" fill="#d6d3d1" stroke="#44403c" strokeWidth="1" />
      <circle cx="-2.3" cy="-3.5" r="1.5" fill="#fb923c" />
      <circle cx="2.3" cy="-3.5" r="1.5" fill="#fb923c" />
      {/* Blazing censer staff */}
      <path d="M14 -16 L14 20" stroke="#d97706" strokeWidth="2.2" />
      <polygon points="14,-23 18,-17 14,-11 10,-17" fill="#fdba74" stroke="#ea580c" strokeWidth="1" />
    </g>
  );
}

function BoneMonarch() {
  return (
    <g>
      {/* Royal mantle & armor */}
      <path d="M-18 21 Q-19 2 -8 -3 L8 -3 Q19 2 18 21 Z" fill="#7f1d1d" stroke="#eab308" strokeWidth="1.3" />
      <path d="M-11 21 L-9 0 L9 0 L11 21 Z" fill="#475569" stroke="#cbd5e1" strokeWidth="1" />
      {/* Skull & tall golden crown */}
      <circle cx="0" cy="-8" r="7" fill="#e7e2d6" stroke="#334155" strokeWidth="1.1" />
      <circle cx="-2.6" cy="-8" r="1.7" fill="#facc15" />
      <circle cx="2.6" cy="-8" r="1.7" fill="#facc15" />
      <polygon points="-7,-13 -5,-22 -2,-15 0,-24 2,-15 5,-22 7,-13" fill="#eab308" stroke="#713f12" strokeWidth="0.9" />
      {/* Shield & Greatsword */}
      <rect x="-19" y="1" width="9" height="16" rx="2" fill="#334155" stroke="#eab308" strokeWidth="1.3" />
      <path d="M15 -18 L15 16 M11 -6 L19 -6" stroke="#fde047" strokeWidth="2.2" strokeLinecap="round" />
    </g>
  );
}

function FallenSeraph() {
  return (
    <g>
      {/* Six eclipse wings */}
      <path d="M-4 -4 Q-21 -18 -22 -4 M-4 1 Q-22 -4 -20 9 M-4 6 Q-18 8 -15 18" stroke="#f43f5e" strokeWidth="2.4" fill="none" strokeLinecap="round" />
      <path d="M4 -4 Q21 -18 22 -4 M4 1 Q22 -4 20 9 M4 6 Q18 8 15 18" stroke="#f43f5e" strokeWidth="2.4" fill="none" strokeLinecap="round" />
      {/* Fractured halo */}
      <path d="M-9 -17 A10 5 0 1 1 9 -17" fill="none" stroke="#fda4af" strokeWidth="1.8" />
      {/* Robed torso & porcelain mask */}
      <path d="M-9 21 L-6 -2 L6 -2 L9 21 Z" fill="#18181b" stroke="#881337" strokeWidth="1.1" />
      <ellipse cx="0" cy="-9" rx="5.5" ry="6.8" fill="#f5f5f4" stroke="#94a3b8" strokeWidth="1" />
      <circle cx="-2" cy="-9.5" r="1.4" fill="#e11d48" />
      <circle cx="2" cy="-9.5" r="1.4" fill="#e11d48" />
    </g>
  );
}

function DreadCenturion() {
  return (
    <g>
      <path d="M-4 -23 Q0 -28 4 -23 L3 -13 H-3 Z" fill="#dc2626" />
      <path d="M-12 21 L-10 0 H10 L12 21 Z" fill="#475569" stroke="#94a3b8" strokeWidth="1.1" />
      <circle cx="0" cy="-9" r="7" fill="#64748b" stroke="#cbd5e1" strokeWidth="1.1" />
      <path d="M-4 -9 H4" stroke="#fbbf24" strokeWidth="1.8" />
      <rect x="-20" y="-1" width="9" height="19" rx="2" fill="#334155" stroke="#f59e0b" strokeWidth="1.2" />
      <path d="M15 -22 L15 20" stroke="#cbd5e1" strokeWidth="2" />
      <polygon points="15,-25 12,-18 18,-18" fill="#e2e8f0" />
    </g>
  );
}

function PyreExecutioner() {
  return (
    <g>
      <path d="M-16 21 Q-17 0 -7 -4 H7 Q17 0 16 21 Z" fill="#431407" stroke="#ea580c" strokeWidth="1.3" />
      <polygon points="-7,-16 0,-23 7,-16 5,-4 -5,-4" fill="#292524" stroke="#f97316" strokeWidth="1.1" />
      <circle cx="-2.5" cy="-11" r="1.5" fill="#fb923c" />
      <circle cx="2.5" cy="-11" r="1.5" fill="#fb923c" />
      <path d="M14 -20 L18 16" stroke="#78716c" strokeWidth="2.4" />
      <path d="M11 -20 Q23 -18 21 -6 L13 -9 Z" fill="#f97316" stroke="#fed7aa" strokeWidth="1" />
    </g>
  );
}

function Chainbinder() {
  return (
    <g>
      <path d="M-13 21 L-8 -3 H8 L13 21 Z" fill="#1e1b4b" stroke="#6366f1" strokeWidth="1.2" />
      <circle cx="0" cy="-10" r="6.5" fill="#312e81" stroke="#818cf8" strokeWidth="1.1" />
      <circle cx="-2.2" cy="-10" r="1.5" fill="#c7d2fe" />
      <circle cx="2.2" cy="-10" r="1.5" fill="#c7d2fe" />
      <path d="M-18 -8 Q-10 8 0 6 Q12 4 18 -12" fill="none" stroke="#a5b4fc" strokeWidth="2" strokeDasharray="3 2" />
      <path d="M18 -12 L21 -8 M18 -12 L14 -14" stroke="#e0e7ff" strokeWidth="1.8" strokeLinecap="round" />
    </g>
  );
}

function Gloomstalker() {
  return (
    <g>
      <path d="M0 -22 L-11 -4 L-15 21 H15 L11 -4 Z" fill="#1e1b4b" stroke="#4338ca" strokeWidth="1.2" />
      <circle cx="-2.5" cy="-9" r="1.6" fill="#a5b4fc" />
      <circle cx="2.5" cy="-9" r="1.6" fill="#a5b4fc" />
      <path d="M-18 8 L-10 -2 M18 8 L10 -2" stroke="#818cf8" strokeWidth="2.2" strokeLinecap="round" />
    </g>
  );
}

function PlagueCauldron() {
  return (
    <g>
      <ellipse cx="0" cy="7" rx="16" ry="12" fill="#27272a" stroke="#65a30d" strokeWidth="1.5" />
      <ellipse cx="0" cy="-2" rx="13" ry="4.5" fill="#84cc16" stroke="#365314" strokeWidth="1.2" />
      <circle cx="-4" cy="-9" r="2.5" fill="#bef264" opacity="0.85" />
      <circle cx="4" cy="-13" r="3" fill="#a3e635" opacity="0.75" />
      <circle cx="0" cy="-18" r="2" fill="#d9f99d" opacity="0.7" />
    </g>
  );
}

function ObsidianSentinel() {
  return (
    <g>
      <polygon points="0,-23 15,-8 13,21 -13,21 -15,-8" fill="#1e293b" stroke="#64748b" strokeWidth="1.4" />
      <polygon points="0,-12 5,-3 0,6 -5,-3" fill="#38bdf8" opacity="0.85" />
      <path d="M-15 -8 L-21 -14 M15 -8 L21 -14 M-14 4 L-20 2 M14 4 L20 2" stroke="#94a3b8" strokeWidth="2" strokeLinecap="round" />
    </g>
  );
}

function BlightHound() {
  return (
    <g>
      <path d="M-22 6 L-19 -8 L-11 -5 L-5 -18 L0 -12 L5 -18 L11 -5 L19 -8 L22 6 L12 16 L0 22 L-12 16 Z" fill="#892f36" stroke="#421d2a" />
      {[-1, 1].map(k => (
        <g key={k} transform={`scale(${k} 1)`}>
          <path d="M5 -9 L16 -17 L12 -1 Z" fill="#592536" stroke="#2b1825" strokeWidth="1.3" />
          <path d="M9 -8 L14 -14 L11 -4 Z" fill="#c35149" />
          <path d="M12 2 Q23 8 9 15 M10 7 Q17 12 6 18" fill="none" stroke="#ebcea4" strokeWidth="2.2" />
          <circle cx="16" cy="0" r="2.6" fill="#befe5c" stroke="#261622" strokeWidth="1.2" />
        </g>
      ))}
      <path d="M-8 2 L8 2 L6 15 L0 19 L-6 15 Z" fill="#250f20" stroke="#cd987c" />
      <path d="M-12 -5 Q0 -20 12 -5 L10 1 L7 4 L7 8 L0 10 L-7 8 L-7 4 L-10 1 Z" fill="#ebd1a9" stroke="#51312b" />
      <path d="M-11 -6 L-2 -2 L-4 2 Q-12 3 -11 -6 M11 -6 L2 -2 L4 2 Q12 3 11 -6" fill="#271622" />
      <path d="M-9 -3 L-4 -1 Q-8 2 -9 -3 M9 -3 L4 -1 Q8 2 9 -3" fill="#b2ff30" stroke="#b2ff30" />
      <path d="M-5 5 Q0 2 5 5 L3 8 L0 9 L-3 8 Z" fill="#321c25" />
      <path d="M-8 7 L-5 8 L-6 15 Z M8 7 L5 8 L6 15 Z M-4 9 H4 L2 12 L0 10 L-2 12 Z" fill="#fff3cd" />
    </g>
  );
}

function BonePikeman() {
  return (
    <g>
      <path d="M-11 18 L-9 3 L2 0 L14 5 L16 15 L5 21 L1 17 L-3 22 Z" fill="#811b2c" stroke="#461722" />
      <g transform="translate(1 0)"><Ribs y={11} w={8} /></g>
      <Skull x={1} y={-5} s={1.04} eye="#ffc131" />
      <path d="M-8 -10 Q-6 -20 1 -20 Q9 -20 10 -10 Z" fill="#b46639" stroke="#623827" />
      <path d="M-12 -8 L-8 -13 H10 L15 -8 Z" fill="#354158" stroke="#efb96f" strokeWidth="1.4" />
      <path d="M1 -20 V-12 M1 -12 L3 -9 L1 -6 L-1 -9 Z" fill="#ffce54" stroke="#ffce54" />
      <path d="M-9 1 Q2 6 11 1 L11 6 Q1 11 -10 5 Z" fill="#c33836" stroke="#7b1928" />
      <circle cx="12" cy="9" r="8" fill="#222c46" stroke="#efbd72" strokeWidth="1.7" />
      <path d="M12 2 L14 7 L19 9 L14 11 L12 16 L10 11 L5 9 L10 7 Z" fill="#c07848" />
      <circle cx="12" cy="9" r="2.6" fill="#ffd151" />
      <path d="M-13 17 L-15 -10" stroke="#ead5b5" strokeWidth="2.6" />
      <path d="M-14 -5 L-22 -2 L-21 4 L-14 0 Z" fill="#cf3737" />
      <path d="M-15 -17 L-19 -8 L-15 -5 L-11 -8 Z" fill="#283248" stroke="#ebb869" strokeWidth="1.5" />
      <path d="M-15 -12 L-16 -9 L-15 -7 L-14 -9 Z" fill="#ffd152" />
    </g>
  );
}

function AshInitiate() {
  return (
    <g>
      <path d="M-12 16 L-10 4 L3 -3 L17 5 L19 12 L12 18 L3 23 Z" fill="#30212a" stroke="#a04b29" />
      <path d="M-8 4 Q-10 -12 4 -22 Q17 -11 15 4 Z" fill="#3e3038" stroke="#180f1c" />
      <path d="M-7 1 Q-9 -10 4 -16 Q16 -11 14 2 L4 8 Z" fill="#1b1118" stroke="#b64029" strokeWidth="3.2" />
      <path d="M-5 -8 L4 -12 L12 -8 L11 0 L4 6 L-4 0 Z" fill="#dbc4a9" stroke="#633424" />
      <path d="M-4 -7 L3 -4 L1 -2 L-3 -3 Z M11 -7 L5 -4 L6 -2 L10 -3 Z" fill="#2c1824" />
      <path d="M-2 -5 L1 -4 M7 -4 L9 -5" stroke="#ffdd71" strokeWidth="1.4" />
      <path d="M1 -1 V2 M4 -1 V4 M7 -1 V2" stroke="#3c2631" strokeWidth="1.2" />
      <path d="M4 -16 L6 -12 L4 -9 L2 -12 Z M4 13 L7 17 L4 21 L1 17 Z" fill="#ffa13d" />
      <path d="M-7 3 Q3 11 14 3 L16 7 Q4 16 -9 7 Z" fill="#a3352c" stroke="#e7aa5b" strokeWidth="1.1" />
      <path d="M-13 16 L-14 -2" stroke="#d59853" strokeWidth="2.8" />
      <path d="M-20 -6 H-8 L-10 0 L-14 3 L-18 0 Z" fill="#483039" stroke="#de9242" />
      <path d="M-18 -5 Q-21 -9 -17 -12 L-16 -9 L-14 -17 L-11 -11 Q-7 -8 -11 -5 Z M14 14 Q12 11 16 6 Q22 12 18 14 Z" fill="#ff791d" />
      <path d="M-16 -5 L-14 -12 L-12 -5 Z M15 14 L16 9 L18 14 Z" fill="#fff4ac" />
    </g>
  );
}

function TombWarden() {
  return (
    <g>
      <rect x="-13" y="-18" width="26" height="36" rx="3" fill="#334155" stroke="#94a3b8" strokeWidth="1.4" />
      <path d="M-8 -18 V18 M0 -18 V18 M8 -18 V18" stroke="#0f172a" strokeWidth="1.5" />
      <circle cx="-3" cy="-6" r="1.8" fill="#38bdf8" />
      <circle cx="3" cy="-6" r="1.8" fill="#38bdf8" />
      <path d="M-13 2 L-20 14 M13 2 L20 14" stroke="#cbd5e1" strokeWidth="2" strokeDasharray="3 2" />
    </g>
  );
}

function OssuaryButcher() {
  return (
    <g>
      <path d="M-17 21 Q-18 -2 -7 -6 H7 Q18 -2 17 21 Z" fill="#7f1d1d" stroke="#dc2626" strokeWidth="1.3" />
      <circle cx="0" cy="-12" r="7" fill="#450a0a" stroke="#f87171" strokeWidth="1.1" />
      <circle cx="-2.5" cy="-12" r="1.6" fill="#fca5a5" />
      <circle cx="2.5" cy="-12" r="1.6" fill="#fca5a5" />
      <rect x="12" y="-18" width="9" height="16" rx="1" fill="#e2e8f0" stroke="#475569" strokeWidth="1" />
      <path d="M-15 -6 Q-22 2 -16 10" fill="none" stroke="#cbd5e1" strokeWidth="2.2" strokeLinecap="round" />
    </g>
  );
}

function DrownedTemplar() {
  return (
    <g strokeLinejoin="round" strokeLinecap="round">
      <path d="M-18 9L-8 20L0 23L11 19L18 9L9 -2H-9Z" fill="#12536a" stroke="#091828" strokeWidth="1.5"/>
      {[-1, 1].map(s => (
        <g key={s} transform={`scale(${s} 1)`}>
          <path d="M7 -11Q15 -11 14 -21Q21 -9 9 -5Z" fill="#b7e1d5" stroke="#416676"/>
          <path d="M12 1L16 -7L17 0L22 -4L20 4L25 2L21 9Z" fill="#7ed4dc" stroke="#234962"/>
          <path d="M8 10L7 0Q20 -4 22 8L20 13L16 16Z" fill="#127990" stroke="#112338" strokeWidth="1.4"/>
          <path d="M10 4L21 9M9 8L19 13" stroke="#edc37f" strokeWidth="1.6"/>
          <circle cx="15" cy="3" r="1.7" fill="#12233a" stroke="#cee1ca"/>
        </g>
      ))}
      <path d="M-11 -12Q0 -21 11 -12L9 2L0 6L-9 2Z" fill="#176885" stroke="#122134" strokeWidth="1.5"/>
      <path d="M-10 -8L0 -6L10 -8L8 1L0 5L-8 1Z" fill="#0c1c2d"/>
      <path d="M-10 -9L0 -7L10 -9M0 -16V-8" fill="none" stroke="#ebc588" strokeWidth="1.6"/>
      <path d="M-8 -5L0 -4L8 -5M0 -4V2" stroke="#82ffff" strokeWidth="2.3" fill="none"/>
      <path d="M0 -15L3 -11L0 -7L-3 -11Z" fill="#bfffff" stroke="#e8ac58"/>
      <path d="M-10 5L0 10L10 5M0 7V21" fill="none" stroke="#e8bc7b" strokeWidth="3"/>
      <path d="M-7 9L0 11L7 9M0 7V19" stroke="#94ffff" strokeWidth="1.9" fill="none"/>
    </g>
  );
}

function SanguinePriest() {
  return (
    <g strokeLinejoin="round" strokeLinecap="round">
      <path d="M-17 12L-19 -6L-12 0L-12 -9L0 3L12 -9L12 0L19 -6L17 12Z" fill="#d19a58"/>
      <path d="M-20 3L-10 -1H10L20 3L12 18L0 23L-12 18Z" fill="#911435" stroke="#3d1025" strokeWidth="1.5"/>
      <path d="M-14 3L0 20L14 3M-11 6L0 22L11 6" fill="none" stroke="#ffce77"/>
      <path d="M0 -23L10 -12L12 7L0 13L-12 7L-10 -12Z" fill="#b1173d" stroke="#efb868" strokeWidth="1.2"/>
      <path d="M-7 -7H7L8 4L0 8L-8 4Z" fill="#210f24"/>
      <path d="M-7 -5L-1 -3L-4 -1ZM7 -5L1 -3L4 -1Z" fill="#ff94a8"/>
      <path d="M-4 0V4M-2 1V5M0 1V6M2 1V5M4 0V4" stroke="#f3d6ac"/>
      <path d="M-10 -8H10M0 -22V-8" stroke="#ffd988" strokeWidth="1.5"/>
      <path d="M0 -17L4 -11L0 -5L-4 -11ZM0 7L5 12L0 18L-5 12Z" fill="#ff4765" stroke="#ffd483" strokeWidth="1.5"/>
      <path d="M-17 14V-3M-17 -3Q-25 -9 -17 -16Q-9 -10 -17 -3Z" stroke="#f6be69" strokeWidth="2" fill="#45162c"/>
      <path d="M-17 -13L-14 -9L-17 -6L-20 -9Z" fill="#ff647c"/>
      <path d="M18 -10Q25 0 18 0Q11 0 18 -10" fill="#ff4161"/>
      <path d="M12 2H23Q22 9 18 9V12H20L17 15L13 13L16 11V9Q12 7 12 2" fill="#eeba64" stroke="#703022"/>
      <path d="M13 2H22" stroke="#ff9da9" strokeWidth="2"/>
    </g>
  );
}

function SiegeArbalest() {
  return (
    <g strokeLinejoin="round" strokeLinecap="round">
      <path d="M-20 8Q-22 -6 -7 -4L14 -3L19 13L5 22L-9 20Z" fill="#394664" stroke="#11172a" strokeWidth="2"/>
      <path d="M-10 -14Q-9 -26 -1 -23L3 -18L0 -14Z" fill="#ce4227" stroke="#732527"/>
      <path d="M-16 -7Q-15 -18 -5 -18Q6 -18 7 -7L4 2L-4 6L-13 1Z" fill="#96a7c4" stroke="#1a2034" strokeWidth="1.5"/>
      <path d="M-15 -8H6L4 -3L-4 -2L-14 -4Z" fill="#15182a"/>
      <path d="M-12 -6L-6 -5M-2 -5L3 -6" stroke="#ffbf42" strokeWidth="1.9"/>
      <path d="M-8 -1V2M-5 -1V3M-2 -1V2" stroke="#1a2233" strokeWidth="1.6"/>
      <path d="M-17 -9H8M-5 -18V-9" stroke="#f9bd67" strokeWidth="2"/>
      <path d="M-15 2Q-6 9 6 3L5 9L-5 12L-15 8Z" fill="#c43721" stroke="#722431"/>
      <path d="M3 -1L13 -3L22 0L20 14L11 21L3 20Z" fill="#273552" stroke="#efb45f" strokeWidth="1.6"/>
      <path d="M12 -1L11 19" stroke="#b5382b" strokeWidth="4"/>
      <path d="M4 4L12 8L21 3M4 12L11 16L20 11" fill="none" stroke="#c6d7ed" strokeWidth="1.5"/>
      <circle cx="12" cy="9" r="4" fill="#161929" stroke="#f7bb5f" strokeWidth="1.4"/>
      <path d="M12 6L14 9L12 12L10 9Z" fill="#ffb632"/>
      <path d="M-22 8L-10 4L1 12L-12 17Z" fill="#17182d" stroke="#ebc388"/>
      <path d="M-22 8Q-14 19 1 12" fill="none" stroke="#99afcc" strokeWidth="2.6"/>
      <path d="M-10 6L-13 18M-16 14L-13 20L-9 15Z" stroke="#ffba44" fill="#ffc44e" strokeWidth="2"/>
    </g>
  );
}

function LanternWraith() {
  return (
    <g strokeLinejoin="round" strokeLinecap="round">
      <path d="M-15 5Q-12 -3 11 -3Q20 0 21 10L16 8L17 17L9 14L8 22L2 17L-2 23L-9 12Z" fill="#174972" stroke="#6cdcec" strokeWidth="1.3"/>
      <path d="M-6 4Q7 16 17 17L6 8L8 21L-4 10" fill="#102842" stroke="#289bcc"/>
      <path d="M-12 -2Q-13 -17 -2 -23L7 -19Q18 -14 16 -1L4 9L-6 6Z" fill="#17597a" stroke="#0c223d" strokeWidth="1.8"/>
      <ellipse cx="3" cy="-6" rx="11.2" ry="12" fill="#080d22" stroke="#83e4de" strokeWidth="1.5"/>
      <g transform="translate(3 -6) rotate(8)">
        <path d="M-8 1Q-10 -9 0 -9Q10 -9 8 1L5 4L4 7H-4L-5 4Z" fill="#e5d2ad"/>
        <path d="M-7 -3L-1 -1Q-6 5 -7 -3M7 -3L1 -1Q6 5 7 -3M0 0L-1 3H1Z" fill="#0a1322" stroke="#0a1322"/>
        <path d="M-5 -1H-4M4 -1H5" stroke="#64ffff" strokeWidth="2.3"/>
        <path d="M-2 7V5M0 7V5M2 7V5" stroke="#62493e"/>
      </g>
      <path d="M3 -22L6 -18L3 -15L0 -18ZM2 4L6 8L2 13L-2 8Z" fill="#acffff" stroke="#ffe0a3"/>
      <g transform="translate(-15 8) rotate(-13)">
        <path d="M0 -8V-13" stroke="#ffda90" strokeWidth="2"/>
        <path d="M0 -9L6 -5V5L0 10L-6 5V-5Z" fill="#12203b" stroke="#e5c58d" strokeWidth="1.6"/>
        <path d="M0 -5Q8 5 0 6Q-7 4 0 -5" fill="#43eaff"/>
        <path d="M-6 -5H6M-6 5H6" stroke="#ffe6a9" strokeWidth="1.6"/>
      </g>
    </g>
  );
}

function CrimsonMatriarch() {
  return (
    <g>
      <path d="M-4 -4 Q-22 -18 -20 6 L-10 4 Z M4 -4 Q22 -18 20 6 L10 4 Z" fill="#881337" stroke="#fb7185" strokeWidth="1.1" />
      <path d="M-11 21 L-6 -3 H6 L11 21 Z" fill="#18181b" stroke="#e11d48" strokeWidth="1.2" />
      <circle cx="0" cy="-10" r="6" fill="#ffe4e6" />
      <polygon points="-5,-15 -2,-21 0,-16 2,-21 5,-15" fill="#fbbf24" />
      <circle cx="-2" cy="-10" r="1.4" fill="#e11d48" />
      <circle cx="2" cy="-10" r="1.4" fill="#e11d48" />
    </g>
  );
}

function DrownedLeviathan() {
  return (
    <g>
      <path d="M-18 20 Q-20 -8 0 -18 Q18 -10 16 20 Z" fill="#083344" stroke="#06b6d4" strokeWidth="1.5" />
      <path d="M0 -18 Q8 -26 14 -20" fill="none" stroke="#67e8f9" strokeWidth="2" />
      <circle cx="15" cy="-19" r="3" fill="#a5f3fc" />
      <circle cx="-5" cy="-6" r="2.2" fill="#22d3ee" />
      <circle cx="5" cy="-6" r="2.2" fill="#22d3ee" />
      <path d="M-9 3 L-5 7 L0 3 L5 7 L9 3" fill="none" stroke="#ecfeff" strokeWidth="1.8" />
    </g>
  );
}

function VoidVanguard() {
  return (
    <g strokeLinejoin="round" strokeLinecap="round">
      <path d="M-22 8L-21 -7L-14 -2L-13 -10L13 -9L14 -2L21 -7L21 10L8 20L0 23L-13 18Z" fill="#29203d" stroke="#8e62cb" strokeWidth="1.4"/>
      <path d="M-17 5L0 14L16 5M-16 10L0 19L16 10" stroke="#c8bfe9" strokeWidth="2" fill="none"/>
      {[-1, 1].map(s => (
        <g key={s} transform={`scale(${s} 1)`}>
          <path d="M7 -11Q17 -10 12 -22Q22 -14 10 -4Z" fill="#7533ca" stroke="#bd89ff" strokeWidth="1.2"/>
          <path d="M8 -10L11 -8L8 -5L6 -8Z" fill="#e4dbff"/>
        </g>
      ))}
      <path d="M-11 -8L0 -17L11 -8L8 2L0 8L-8 2Z" fill="#171329" stroke="#443362" strokeWidth="1.6"/>
      <path d="M-10 -9L0 -4L10 -9M0 -15V6" fill="none" stroke="#d4c3f6" strokeWidth="1.8"/>
      <path d="M-7 -4L-2 -2M7 -4L2 -2" stroke="#ed91ff" strokeWidth="2"/>
      <path d="M0 -15L3 -10L0 -6L-3 -10Z" fill="#d993ff"/>
      <path d="M-21 4L-12 16" stroke="#aa9fcd" strokeWidth="2.6"/>
      <path d="M-24 0Q-15 1 -14 -7L-12 2L-20 10Z" fill="#3d2858" stroke="#ce90ff" strokeWidth="1.5"/>
      <path d="M3 4L12 -1L22 4L19 14L10 21L3 14Z" fill="#1c1833" stroke="#cec1f1" strokeWidth="1.4"/>
      <path d="M5 7L11 11L20 6M5 12L11 16L19 11" stroke="#8852de" strokeWidth="1.7" fill="none"/>
      <path d="M12 2L16 10L11 18L7 10Z" fill="#8334d4" stroke="#ded2ff"/>
      <path d="M12 6L14 10L11 14L9 10Z" fill="#f0adff"/>
    </g>
  );
}

function RiftStalker() {
  return (
    <g strokeLinejoin="round" strokeLinecap="round">
      <path d="M-18 12L-24 -3L-16 1L-18 -10L-7 -2H7L18 -10L16 1L24 -3L18 12L0 22Z" fill="#512082" stroke="#241631" strokeWidth="1.5"/>
      <path d="M-13 6L0 13L13 6M-10 12L0 18L10 12" stroke="#ad45f1" strokeWidth="2" fill="none"/>
      {[-1, 1].map(s => (
        <g key={s} transform={`scale(${s} 1)`}>
          <path d="M5 -11L14 -21L13 -4Z" fill="#342041" stroke="#aa57dc" strokeWidth="1.5"/>
          <path d="M17 3Q24 11 7 22Q16 11 13 7Z" fill="#e1bef3" stroke="#ff5cba" strokeWidth="1.6"/>
        </g>
      ))}
      <path d="M-14 -5Q-12 -18 0 -18Q12 -18 14 -5L9 6L0 12L-9 6Z" fill="#1b112b" stroke="#872fc7" strokeWidth="2"/>
      <path d="M-12 -9L-2 -13L-1 -4ZM12 -9L2 -13L1 -4ZM-10 -1L-5 0L-3 9ZM10 -1L5 0L3 9Z" fill="#ffe3c7"/>
      <path d="M-9 -5L-2 -2L-6 -1ZM9 -5L2 -2L6 -1Z" fill="#ff55bf"/>
      <path d="M0 -17L3 -10L0 -4L-3 -10Z" fill="#ff89d3" stroke="#24132b" strokeWidth="1.5"/>
      <path d="M-2 1L-1 4M2 1L1 4" stroke="#f174c5"/>
    </g>
  );
}

function StarshardArcher() {
  return (
    <g strokeLinejoin="round" strokeLinecap="round">
      <circle cx="-2" cy="-6" r="15" fill="none" stroke="#eabb67" strokeWidth="1.4"/>
      <path d="M-2 -24L-1 -22L2 -21L-1 -20L-2 -17L-3 -20L-6 -21L-3 -22Z" fill="#acffff"/>
      <path d="M-21 7L-18 1L-5 -3L11 1L16 12L1 22L-11 18Z" fill="#333487" stroke="#141737" strokeWidth="1.5"/>
      <path d="M-21 -2L-11 3L-2 12L-13 10L-19 6L-14 6ZM15 0L2 4L-2 12L8 10Z" fill="#c9d5ff"/>
      <path d="M-12 -8L-2 -15L8 -8L5 2L-2 7L-9 2Z" fill="#171b40"/>
      <path d="M-14 -17L-2 -8L-11 1ZM10 -17L-2 -8L7 1Z" fill="#eef2ff" stroke="#eac173" strokeWidth="1"/>
      <path d="M-8 -4L-4 -2M4 -4L0 -2" stroke="#69fffc" strokeWidth="2.1"/>
      <path d="M-2 -17L2 -10L-2 -4L-6 -10ZM-2 6L2 11L-2 17L-6 11Z" fill="#89ffff" stroke="#ffc965" strokeWidth="1.4"/>
      <path d="M11 -15L10 18" stroke="#83edff"/>
      <path d="M11 -15Q27 2 10 18Q35 2 11 -15" fill="#6563ea" stroke="#e6efff" strokeWidth="1.5"/>
      <path d="M16 -1L16 6" stroke="#edb451" strokeWidth="2.7"/>
      <path d="M6 3L22 2M18 -1L24 2L18 5" stroke="#a8ffff" strokeWidth="1.6" fill="none"/>
    </g>
  );
}

function AbyssalEvoker() {
  return (
    <g strokeLinejoin="round" strokeLinecap="round">
      <path d="M-16 13L-15 -10L-4 -3L19 -12L16 4L21 9L11 19L0 23Z" fill="#511978" stroke="#efaa5f" strokeWidth="1.3"/>
      <path d="M-11 4Q4 15 17 3M-12 8Q5 20 16 8" fill="none" stroke="#edb568" strokeWidth="1.4"/>
      <path d="M-6 -8L-9 -18L-2 -14L-1 -21L3 -16L6 -23L9 -15L15 -18L13 -7Z" fill="#dfa25d" stroke="#44243f"/>
      <circle cx="4" cy="-5" r="10.6" fill="#190c29" stroke="#ebb85f" strokeWidth="1.5"/>
      <circle cx="4" cy="-5" r="8" fill="none" stroke="#eb66ff" strokeWidth="1.2"/>
      <ellipse cx="4" cy="-5" rx="9" ry="2.9" transform="rotate(-25 4 -5)" fill="none" stroke="#ffb656" strokeWidth="1.6"/>
      <circle cx="4" cy="-5" r="3.8" fill="#10071f"/>
      <path d="M4 -21L7 -16L4 -12L1 -16ZM3 7L7 13L3 19L-1 13Z" fill="#ec76ff" stroke="#ffc26a" strokeWidth="1.3"/>
      <path d="M-15 -5L-12 18" stroke="#eaba77" strokeWidth="2"/>
      <circle cx="-15" cy="-4" r="6" fill="#0e091e" stroke="#ffa652" strokeWidth="1.3"/>
      <ellipse cx="-15" cy="-4" rx="9.5" ry="2.5" transform="rotate(-17 -15 -4)" fill="none" stroke="#f192ff" strokeWidth="1.5"/>
      <circle cx="16" cy="10" r="4.8" fill="#140f29" stroke="#ebb970"/>
      <path d="M16 6L19 10L16 14L13 10Z" fill="#ff91fa"/>
    </g>
  );
}

function NullAutomaton() {
  return (
    <g strokeLinejoin="round" strokeLinecap="round">
      <path d="M0 -24L9 -13L13 6L7 18H-7L-13 6L-9 -13Z" fill="#24324c" stroke="#0d1628" strokeWidth="1.6"/>
      {[-1, 1].map(s => (
        <g key={s} transform={`scale(${s} 1)`}>
          <path d="M5 14L13 12L16 18L10 21Z" fill="#405777" stroke="#c79556" strokeWidth="1.6"/>
          <path d="M11 -7L18 -11L22 -6L24 7L16 12L11 6Z" fill="#4b6181" stroke="#11192f" strokeWidth="1.5"/>
          <path d="M13 0L22 -4L24 6L16 9Z" fill="#18243a" stroke="#ecb86e" strokeWidth="1.4"/>
          <path d="M18 -1L21 2L20 6L17 3Z" fill="#72eeff"/>
          <path d="M5 -16L9 -8L7 -3L4 -8Z" fill="#7596ab"/>
        </g>
      ))}
      <ellipse cy="-13" rx="12" ry="3.2" fill="none" stroke="#e9b96f" strokeWidth="1.6"/>
      <path d="M-11 -17L-9 -13L-11 -9L-13 -13ZM11 -17L13 -13L11 -9L9 -13ZM0 -15L3 -10L0 -6L-3 -10Z" fill="#77f5ff"/>
      <path d="M-8 14L0 18L8 14" fill="none" stroke="#e5ac64" strokeWidth="1.6"/>
      <circle cy="3" r="10.5" fill="#0f1b2d" stroke="#efc080" strokeWidth="2"/>
      <circle cy="3" r="8" fill="none" stroke="#4acbff"/>
      <path d="M0 -4L7 3L0 10L-7 3Z" fill="#92fbff"/>
      <path d="M0 -3L2 3L0 9L-2 3Z" fill="#121729"/>
    </g>
  );
}

function EssenceDevourer() {
  return (
    <g strokeLinejoin="round" strokeLinecap="round">
      {[-1, 1].map(s => (
        <g key={s} transform={`scale(${s} 1)`}>
          <path d="M5 -6Q19 -4 21 -16Q26 -9 22 0L18 -1L17 7L12 5L9 13L6 9Z" fill="#881654" stroke="#ef4b99" strokeWidth="1.3"/>
          <path d="M10 -1Q20 -5 21 -12M11 -1L17 5M15 -4L22 -1" fill="none" stroke="#381542" strokeWidth="1.8"/>
          <path d="M3 -6L10 -16L11 -8L17 -10L12 0Z" fill="#59205f" stroke="#250c30"/>
        </g>
      ))}
      <path d="M0 -21L6 -11L0 -2L-6 -11Z" fill="#ff275d" stroke="#591342" strokeWidth="1.8"/>
      <path d="M0 -18L2 -12L0 -9L-2 -12Z" fill="#ffc1de"/>
      <path d="M-13 -7Q-6 -12 0 -5Q6 -12 13 -7L11 4L6 14H-6L-11 4Z" fill="#321339" stroke="#180d2c" strokeWidth="1.5"/>
      <path d="M-11 -6L-2 -3Q-9 2 -11 -6M11 -6L2 -3Q9 2 11 -6" fill="#ff68be"/>
      <circle cy="7" r="9.5" fill="#160e26" stroke="#ba2972" strokeWidth="1.7"/>
      <circle cy="7" r="3.6" fill="none" stroke="#ff4d9e" strokeWidth="1.7"/>
      {Array.from({ length: 10 }, (_, i) => (
        <path key={i} transform={`rotate(${36 * i} 0 7)`} d="M-1.6 -2H1.6L0 2.5Z" fill="#ffe8c7"/>
      ))}
      <path d="M-9 6Q-17 18 -3 21Q-12 16 -6 10ZM9 6Q17 18 3 21Q12 16 6 10Z" fill="#ffe3c3"/>
    </g>
  );
}

function EclipsedZealot() {
  return (
    <g strokeLinejoin="round" strokeLinecap="round">
      <circle cy="-8" r="13" fill="#190f1c" stroke="#ff881e" strokeWidth="1.8"/>
      {Array.from({ length: 12 }, (_, i) => (
        <path key={i} transform={`rotate(${30 * i} 0 -8)`} d="M-1.7 -20L0 -24L1.7 -20Z" fill="#ffb03c"/>
      ))}
      <path d="M-18 3L0 -2L18 3L11 19L0 23L-11 19Z" fill="#432836" stroke="#170f1d" strokeWidth="1.5"/>
      <path d="M-8 8L0 11L8 8M-7 13L0 16L7 13" fill="none" stroke="#ff9627" strokeWidth="1.8"/>
      {[-1, 1].map(s => (
        <g key={s} transform={`scale(${s} 1)`}>
          <path d="M12 7L10 -1L14 1L16 -10L19 -1L22 -4L19 8Z" fill="#1c131e" stroke="#ff6b18" strokeWidth="1.4"/>
          <path d="M16 -5L18 4L14 3Z" fill="#ffb42d"/>
          <path d="M7 20Q24 12 23 -7Q20 6 9 14Z" fill="#302535" stroke="#ffae47" strokeWidth="1.3"/>
          <path d="M6 -4Q14 -10 9 -18L8 -12L4 -8Z" fill="#251629" stroke="#ff9e2d" strokeWidth="1.3"/>
        </g>
      ))}
      <path d="M-12 0Q0 7 12 0L9 7L0 9L-9 7Z" fill="#ba2a24" stroke="#641726"/>
      <path d="M-9 -8L0 -15L9 -8L6 1L0 5L-6 1Z" fill="#211526" stroke="#714035"/>
      <path d="M-8 -8L-1 -5L-5 -4ZM8 -8L1 -5L5 -4ZM0 -14L2 -10L0 -7L-2 -10Z" fill="#ffb229"/>
      <path d="M-4 -2L-3 1M-1 -2V3M1 -2V3M4 -2L3 1" stroke="#e7ab62"/>
    </g>
  );
}

function ShatteredCantor() {
  return (
    <g strokeLinejoin="round" strokeLinecap="round">
      <circle cy="-5" r="14.5" fill="#2d1d4c" stroke="#ffbe60" strokeWidth="1.3"/>
      {Array.from({ length: 9 }, (_, i) => (
        <g key={i} transform={`rotate(${(i - 4) * 19} 0 -5)`}>
          <path d={`M0 -15V${i % 2 ? -20 : -23}`} stroke="#e3d6ff" strokeWidth="2.7"/>
          <circle cy={i % 2 ? -20 : -23} r="1.3" fill="#ef91ff"/>
        </g>
      ))}
      <path d="M-16 9L-9 2H9L19 9L11 18L5 16L0 23L-10 18Z" fill="#6636a1" stroke="#241333" strokeWidth="1.6"/>
      <path d="M-9 4L-5 18M9 4L5 18" stroke="#ffecd1" strokeWidth="3.4"/>
      <path d="M0 6L4 11L0 16L-4 11Z" fill="#e698ff" stroke="#fabb64" strokeWidth="1.5"/>
      <path d="M-10 -10L-6 -14H7L11 -8L8 1L2 6H-2L-9 0Z" fill="#fff3d8" stroke="#261934" strokeWidth="1.4"/>
      <path d="M-9 -8L-1 -5L-6 -4ZM9 -8L1 -5L6 -4Z" fill="#361f54"/>
      <path d="M0 -15L-2 -9L1 -6L-1 -2L2 2L0 5" fill="none" stroke="#8f5f37" strokeWidth="1.3"/>
      <ellipse cy="1" rx="1.7" ry="2.1" fill="#201330"/>
      <path d="M0 -19L3 -14L0 -9L-3 -14Z" fill="#d890fc" stroke="#e7ac5b"/>
      <path d="M-16 15L-17 4Q-21 4 -22 -3M-17 4Q-13 4 -14 -4" fill="none" stroke="#f1bd62" strokeWidth="2.2"/>
      <path d="M-18 -8L-15 -3L-18 1L-21 -3ZM17 1L21 6L17 11L13 6Z" fill="#f0b1ff"/>
    </g>
  );
}

function RiftbreakerHulk() {
  return (
    <g strokeLinejoin="round" strokeLinecap="round">
      <path d="M-18 -4H18L16 11L8 20L0 23L-9 19L-16 10Z" fill="#442a52" stroke="#251931" strokeWidth="1.7"/>
      <path d="M-11 5L-6 4L0 11L6 4L11 5M-9 10L-5 9L0 14L5 9L9 10" fill="none" stroke="#d364ff" strokeWidth="1.6"/>
      {[-1, 1].map(s => (
        <g key={s} transform={`scale(${s} 1)`}>
          <path d="M4 -12Q17 -7 12 -21Q23 -9 9 -6Z" fill="#806488" stroke="#291839" strokeWidth="1.3"/>
          <path d="M13 -15L16 -12" stroke="#ecb05c" strokeWidth="2.5"/>
          <path d="M10 -6L19 -12L18 -8L23 -7L21 -2L12 2Z" fill="#8b4cbb" stroke="#3c224d"/>
          {[0, 1].map(i => (
            <g key={i} transform={i ? 'translate(0 11) scale(.72)' : undefined}>
              <path d="M11 -2L20 -5L24 3L20 9L11 7Z" fill="#33203f" stroke="#190e27"/>
              <path d="M11 -2L20 -5L22 -1L12 2Z" fill="#2f173e" stroke="#dda056" strokeWidth="1.3"/>
              <path d="M14 3V7M17 3V7M20 2V6" stroke="#9574a8" strokeWidth="2.3"/>
              <path d="M14 -1L18 -2" stroke="#ed8fff" strokeWidth="2"/>
            </g>
          ))}
        </g>
      ))}
      <path d="M-11 -9L-6 -15L0 -17L8 -14L11 -8L7 3L0 5L-8 2Z" fill="#523867" stroke="#281535" strokeWidth="1.5"/>
      <path d="M-10 -10L-1 -7L-4 -4L-9 -6ZM10 -10L1 -7L4 -4L9 -6Z" fill="#200f2c"/>
      <path d="M-8 -8L-4 -6M8 -8L4 -6" stroke="#ff9bff" strokeWidth="2"/>
      <path d="M-7 -1H7" stroke="#25152e" strokeWidth="3"/>
      <path d="M-8 -5L-4 1L-8 2ZM8 -5L4 1L8 2Z" fill="#ffdfad"/>
      <path d="M0 -17L3 -12L0 -8L-3 -12ZM0 4L4 10L0 16L-4 10Z" fill="#f39cff" stroke="#321637"/>
      <path d="M-7 17L0 20L7 17M0 17V22" fill="none" stroke="#efad56" strokeWidth="2"/>
    </g>
  );
}

function MirrorSentinel() {
  return (
    <g strokeLinejoin="round" strokeLinecap="round">
      {[-1, 1].map(s => (
        <g key={s} transform={`scale(${s} 1)`}>
          <path d="M9 0L10 -10L18 -18L16 -5ZM9 2L16 -3L24 -4L18 3ZM8 5L17 5L22 11L13 10Z" fill="#228eab" stroke="#d6e8ff" strokeWidth="1.1"/>
          <path d="M12 -4L16 -13M14 1L21 -2M12 7L18 9" stroke="#89ffff" strokeWidth="1.7"/>
          <path d="M8 11L12 13L10 19L6 16Z" fill="#9e81ff"/>
        </g>
      ))}
      <path d="M0 -23L12 0L0 22L-12 0Z" fill="#124562" stroke="#d7ecff" strokeWidth="1.5"/>
      <path d="M0 -21L5 -10L0 -6L-5 -10ZM0 20L5 10L0 7L-5 10Z" fill="#5be3f2"/>
      <path d="M0 -19V-9M0 18V10" stroke="#edffff" strokeWidth="1.4"/>
      <circle r="10.2" fill="#101d35" stroke="#d5edff" strokeWidth="1.8"/>
      {Array.from({ length: 6 }, (_, i) => (
        <path key={i} transform={`rotate(${60 * i})`} d="M-7 -4L-1 -9L4 -6L-2 -4Z" fill={i % 2 ? '#9489fa' : '#28a9bd'}/>
      ))}
      <circle r="5.6" fill="#adffff"/>
      <path d="M0 -5L2.8 0L0 5L-2.8 0Z" fill="#10223d"/>
    </g>
  );
}

function VoidDreadnought() {
  return (
    <g>
      <rect x="-17" y="-14" width="34" height="34" rx="4" fill="#1e1b4b" stroke="#a855f7" strokeWidth="1.6" />
      <circle cx="0" cy="2" r="6" fill="#c084fc" stroke="#f3e8ff" strokeWidth="1.2" />
      <rect x="-7" y="-21" width="14" height="9" rx="2" fill="#3b0764" stroke="#d8b4fe" strokeWidth="1.2" />
      <path d="M-3 -17 H3" stroke="#f0abfc" strokeWidth="2" />
    </g>
  );
}

function RiftInquisitor() {
  return (
    <g>
      <polygon points="0,-24 -7,-9 7,-9" fill="#312e81" stroke="#818cf8" strokeWidth="1.2" />
      <path d="M-12 21 L-8 -4 H8 L12 21 Z" fill="#1e1b4b" stroke="#6366f1" strokeWidth="1.2" />
      <path d="M-16 14 L16 -18" stroke="#93c5fd" strokeWidth="2.4" strokeLinecap="round" />
    </g>
  );
}

function AbyssalChoirister() {
  return (
    <g>
      <path d="M-14 -18 V6 M-9 -22 V6 M9 -22 V6 M14 -18 V6" stroke="#e879f9" strokeWidth="2.2" strokeLinecap="round" />
      <path d="M-11 21 L-6 -3 H6 L11 21 Z" fill="#4a044e" stroke="#f0abfc" strokeWidth="1.2" />
      <circle cx="0" cy="-10" r="5.5" fill="#fae8ff" />
    </g>
  );
}

function StarWeaver() {
  return (
    <g>
      <path d="M-6 2 L-21 -8 M-6 5 L-22 4 M-6 8 L-19 16 M6 2 L21 -8 M6 5 L22 4 M6 8 L19 16" stroke="#38bdf8" strokeWidth="2" strokeLinecap="round" />
      <ellipse cx="0" cy="-6" rx="9" ry="11" fill="#0c4a6e" stroke="#7dd3fc" strokeWidth="1.3" />
      <circle cx="0" cy="6" r="6.5" fill="#0284c7" stroke="#bae6fd" strokeWidth="1.2" />
      <circle cx="-2.5" cy="6" r="1.4" fill="#e0f2fe" />
      <circle cx="2.5" cy="6" r="1.4" fill="#e0f2fe" />
    </g>
  );
}

function OblivionKnight() {
  return (
    <g>
      <path d="M-7 -14 L-14 -23 M7 -14 L14 -23" stroke="#f43f5e" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M-15 21 L-11 -4 H11 L15 21 Z" fill="#18181b" stroke="#be185d" strokeWidth="1.4" />
      <circle cx="0" cy="-11" r="6.5" fill="#27272a" stroke="#f43f5e" strokeWidth="1.2" />
      <path d="M16 -22 L16 20" stroke="#fda4af" strokeWidth="2.6" />
    </g>
  );
}

function ArchitectOfRuin() {
  return (
    <g>
      <circle cx="0" cy="-4" r="18" fill="none" stroke="#eab308" strokeWidth="1.4" strokeDasharray="5 3" />
      <polygon points="0,-22 13,-2 9,21 -9,21 -13,-2" fill="#0f172a" stroke="#fbbf24" strokeWidth="1.4" />
      <polygon points="0,-13 5,-4 0,5 -5,-4" fill="#fef08a" />
    </g>
  );
}

function AbyssalMaw() {
  return (
    <g>
      <path d="M-19 20 Q-21 -12 0 -20 Q21 -12 19 20 Z" fill="#3b0764" stroke="#ec4899" strokeWidth="1.5" />
      <ellipse cx="0" cy="3" rx="11" ry="12" fill="#09020a" stroke="#f472b6" strokeWidth="1.2" />
      <path d="M-8 -2 L-4 2 L0 -3 L4 2 L8 -2 M-8 8 L-4 4 L0 9 L4 4 L8 8" fill="none" stroke="#fbcfe8" strokeWidth="1.5" />
      <circle cx="-8" cy="-11" r="1.8" fill="#f43f5e" />
      <circle cx="8" cy="-11" r="1.8" fill="#f43f5e" />
      <circle cx="0" cy="-14" r="2" fill="#f43f5e" />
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
    case 'loot_carrier':
      return <LootCarrier />;
    case 'cursed_totem':
      return <CursedTotem />;
    case 'crypt_weaver':
      return <CryptWeaver />;
    case 'ashen_hierophant':
      return <AshenHierophant />;
    case 'bone_monarch':
      return <BoneMonarch />;
    case 'fallen_seraph':
      return <FallenSeraph />;
    case 'dread_centurion':
      return <DreadCenturion />;
    case 'pyre_executioner':
      return <PyreExecutioner />;
    case 'chainbinder':
      return <Chainbinder />;
    case 'gloomstalker':
      return <Gloomstalker />;
    case 'plague_cauldron':
      return <PlagueCauldron />;
    case 'obsidian_sentinel':
      return <ObsidianSentinel />;
    case 'blight_hound':
      return <BlightHound />;
    case 'bone_pikeman':
      return <BonePikeman />;
    case 'ash_initiate':
      return <AshInitiate />;
    case 'tomb_warden':
      return <TombWarden />;
    case 'ossuary_butcher':
      return <OssuaryButcher />;
    case 'drowned_templar':
      return <DrownedTemplar />;
    case 'sanguine_priest':
      return <SanguinePriest />;
    case 'siege_arbalest':
      return <SiegeArbalest />;
    case 'lantern_wraith':
      return <LanternWraith />;
    case 'crimson_matriarch':
      return <CrimsonMatriarch />;
    case 'drowned_leviathan':
      return <DrownedLeviathan />;
    case 'void_vanguard':
      return <VoidVanguard />;
    case 'rift_stalker':
      return <RiftStalker />;
    case 'starshard_archer':
      return <StarshardArcher />;
    case 'abyssal_evoker':
      return <AbyssalEvoker />;
    case 'null_automaton':
      return <NullAutomaton />;
    case 'essence_devourer':
      return <EssenceDevourer />;
    case 'eclipsed_zealot':
      return <EclipsedZealot />;
    case 'shattered_cantor':
      return <ShatteredCantor />;
    case 'riftbreaker_hulk':
      return <RiftbreakerHulk />;
    case 'mirror_sentinel':
      return <MirrorSentinel />;
    case 'void_dreadnought':
      return <VoidDreadnought />;
    case 'rift_inquisitor':
      return <RiftInquisitor />;
    case 'abyssal_choirister':
      return <AbyssalChoirister />;
    case 'star_weaver':
      return <StarWeaver />;
    case 'oblivion_knight':
      return <OblivionKnight />;
    case 'architect_of_ruin':
      return <ArchitectOfRuin />;
    case 'abyssal_maw':
      return <AbyssalMaw />;
    default:
      return <Skull s={1.6} />;
  }
}
