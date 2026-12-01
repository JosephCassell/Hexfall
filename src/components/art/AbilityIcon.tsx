import type { ReactNode } from 'react';
import type { IconId } from '../../engine/types';

const ICONS: Record<IconId, ReactNode> = {
  // Equipment-slot glyphs.
  helm: (
    <>
      <path d="M4 16a8 8 0 0 1 16 0v4h-5v-4.5H9V20H4Z" />
      <path d="M12 4v5" />
    </>
  ),
  amulet: (
    <>
      <path d="M5 3l7 9 7-9" />
      <path d="M12 12l3.5 4.5L12 21l-3.5-4.5Z" />
    </>
  ),
  cloak: (
    <>
      <path d="M8 3h8l1 3 3 15H4L7 6Z" />
      <path d="M10 3.5c.5 1.5 1.2 2.5 2 2.5s1.5-1 2-2.5M9.5 21l1-10M14.5 21l-1-10" />
    </>
  ),
  armor: (
    <>
      <path d="M8 3 4 5v6l2 1v9h12v-9l2-1V5l-4-2c-1 2-2.3 3-4 3S9 5 8 3Z" />
      <path d="M9 13h6M9 17h6" />
    </>
  ),
  ring: (
    <>
      <circle cx="12" cy="15" r="6" />
      <path d="M9.5 6.5 12 3l2.5 3.5L12 9Z" />
    </>
  ),
  sword: (
    <>
      <path d="M14.5 3.5 20.5 3.5 20.5 9.5 9 21 3 15Z" />
      <path d="M6 12l6 6M4 20l3-3" />
    </>
  ),
  shield: (
    <>
      <path d="M12 2.5 20 5.5V11c0 5-3.5 8.5-8 10.5C7.5 19.5 4 16 4 11V5.5Z" />
      <path d="M12 6v11M8 10.5h8" />
    </>
  ),
  wall: (
    <>
      <path d="M3 6h18v13H3z" />
      <path d="M3 10.5h18M3 15h18M8 6v4.5M15 6v4.5M11.5 10.5V15M5.5 15v4M18 15v4M11.5 15v4" />
    </>
  ),
  bow: (
    <>
      <path d="M6 3c8 2 12 8 15 15" />
      <path d="M6 3 21 18" strokeDasharray="1.5 1.5" />
      <path d="M3 14l9-4M10 7l2 3 3-1" />
    </>
  ),
  arrow: (
    <>
      <path d="M3 21 19 5" />
      <path d="M14 4h6v6" />
      <path d="M3 17v4h4M6 21l-3-3" />
    </>
  ),
  fire: (
    <path d="M12 2.5c1 4 5 5.5 5 11a5 5 0 0 1-10 0c0-2.5 1.2-3.8 2.2-5 .3 1.6 1 2.6 2 3 0-3.5-.5-6 .8-9ZM12 21a2.2 2.2 0 0 1-2.2-2.2c0-1.5 1.3-2.3 2.2-3.8.9 1.5 2.2 2.3 2.2 3.8A2.2 2.2 0 0 1 12 21Z" />
  ),
  frost: (
    <>
      <path d="M12 2v20M3.3 7l17.4 10M3.3 17 20.7 7" />
      <path d="M9.5 3.5 12 6l2.5-2.5M9.5 20.5 12 18l2.5 2.5M4 10.5l3.3-.5L6 7M20 13.5l-3.3.5L18 17M4 13.5l3.3.5L6 17M20 10.5l-3.3-.5L18 7" />
    </>
  ),
  bolt: <path d="M13.5 2 5 13.5h6L9.5 22 19 9.5h-6Z" />,
  dagger: (
    <>
      <path d="M14 3h7v7L11 20l-7-7Z" />
      <path d="M8 16l-5 5M6.5 10.5l7 7" />
    </>
  ),
  heal: (
    <>
      <path d="M12 21s-8.5-5-8.5-11A4.5 4.5 0 0 1 12 7.5 4.5 4.5 0 0 1 20.5 10c0 6-8.5 11-8.5 11Z" />
      <path d="M12 10.5v6M9 13.5h6" />
    </>
  ),
  holy: (
    <>
      <circle cx="12" cy="12" r="3.5" />
      <path d="M12 2v4M12 18v4M2 12h4M18 12h4M5 5l2.8 2.8M16.2 16.2 19 19M5 19l2.8-2.8M16.2 7.8 19 5" />
    </>
  ),
  trap: (
    <>
      <path d="M3 15h18" />
      <path d="M4 15 6 9l2 6 2-6 2 6 2-6 2 6 2-6 2 6" />
      <circle cx="12" cy="18.5" r="1.5" />
    </>
  ),
  boot: (
    <>
      <path d="M7 3h6v8l6 3.5c1.2.7 2 1.7 2 3V20H4v-4l3-2Z" />
      <path d="M4 17h17M9 7h4M9 10h4" />
    </>
  ),
  skull: (
    <>
      <path d="M12 2.5c-4.7 0-8 3.2-8 7.7 0 2.6 1.2 4.3 3 5.3V19h10v-3.5c1.8-1 3-2.7 3-5.3 0-4.5-3.3-7.7-8-7.7Z" />
      <circle cx="8.8" cy="10.5" r="1.8" />
      <circle cx="15.2" cy="10.5" r="1.8" />
      <path d="M10 19v2.5M14 19v2.5M12 13.5l-1 2h2Z" />
    </>
  ),
  eye: (
    <>
      <path d="M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12Z" />
      <circle cx="12" cy="12" r="3.2" />
      <circle cx="12" cy="12" r="0.8" />
    </>
  ),
  nova: (
    <>
      <circle cx="12" cy="12" r="2.5" />
      <circle cx="12" cy="12" r="6.5" strokeDasharray="2.5 2" />
      <path d="M12 1.5v3M12 19.5v3M1.5 12h3M19.5 12h3M4.6 4.6l2 2M17.4 17.4l2 2M4.6 19.4l2-2M17.4 6.6l2-2" />
    </>
  ),
  smoke: (
    <>
      <path d="M6 17a4 4 0 0 1 .5-8 5.5 5.5 0 0 1 10.6 1.4A3.4 3.4 0 0 1 17 17Z" />
      <path d="M5 20.5h14M8 13h6" />
    </>
  ),
  meteor: (
    <>
      <circle cx="15.5" cy="15.5" r="5" />
      <path d="M12 12 3 3M14 10 7 3M10 14 3 7" />
      <path d="M14 15.5a1.5 1.5 0 0 0 3 0" />
    </>
  ),
  roar: (
    <>
      <path d="M4 9.5h3l5-4.5v14l-5-4.5H4Z" />
      <path d="M15.5 8.5a5 5 0 0 1 0 7M18 6a8.5 8.5 0 0 1 0 12" />
    </>
  ),
  hook: (
    <>
      <path d="M12 2.5v9a4.5 4.5 0 1 1-9 0V10" />
      <path d="M1.5 12 3 9.5 4.5 12" />
      <path d="M12 2.5 15 5.5M15 5.5h3.5l3 3M18.5 5.5 21 3" />
    </>
  ),
  star: <path d="M12 2.5 14.6 9 21.5 9.3 16.1 13.6 18 20.5 12 16.6 6 20.5 7.9 13.6 2.5 9.3 9.4 9Z" />,
  hammer: (
    <>
      <path d="M13 3.5 20.5 11 17.5 14 10 6.5Z" />
      <path d="M12.5 9.5 3 19l2 2 9.5-9.5" />
      <path d="M17 2l5 5" />
    </>
  ),
  blood: (
    <>
      <path d="M12 2.5S6 10 6 14.5a6 6 0 0 0 12 0C18 10 12 2.5 12 2.5Z" />
      <path d="M9.5 15a2.5 2.5 0 0 0 2.5 2.5" />
    </>
  ),
  vortex: (
    <>
      <path d="M12 12m-1 0a1 1 0 1 0 2 0 3 3 0 1 0-6 0 5 5 0 1 0 10 0 7 7 0 1 0-14 0 9 9 0 0 0 9 9" />
    </>
  ),
  claw: (
    <>
      <path d="M5 21C5 13 7 7 10 3M10 21c0-7 1.5-12 5-16M15 21c0-6 1.8-10 5-12.5" />
    </>
  ),
  summon: (
    <>
      <path d="M3 21h18" />
      <path d="M7 21v-4l-2-3M17 21v-4l2-3M12 21v-6" />
      <circle cx="12" cy="8" r="4" />
      <path d="M10.5 7.5h.01M13.5 7.5h.01" />
    </>
  ),
  beam: (
    <>
      <circle cx="5" cy="12" r="3" />
      <path d="M8 10h14M8 14h14M10 12h12" />
    </>
  ),
  quake: (
    <>
      <path d="M2 18h20" />
      <path d="M12 18l-2-4 3-3-2-4 1.5-4" />
      <path d="M4 14l2-3M20 14l-2-3M7 21l1-3M17 21l-1-3" />
    </>
  ),
  target: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <circle cx="12" cy="12" r="4" />
      <path d="M12 1.5v5M12 17.5v5M1.5 12h5M17.5 12h5" />
    </>
  ),
  sun: (
    <>
      <circle cx="12" cy="12" r="4.5" />
      <path d="M12 1.5v3M12 19.5v3M1.5 12h3M19.5 12h3M4.6 4.6l2.1 2.1M17.3 17.3l2.1 2.1M4.6 19.4l2.1-2.1M17.3 6.7l2.1-2.1" />
    </>
  ),
  fist: (
    <>
      <path d="M6 10V7.5a1.5 1.5 0 0 1 3 0V6a1.5 1.5 0 0 1 3 0v.5a1.5 1.5 0 0 1 3 0V8a1.5 1.5 0 0 1 3 0v5.5A7.5 7.5 0 0 1 10.5 21 5 5 0 0 1 5.5 16v-3a3 3 0 0 1 3-3h2" />
    </>
  ),
  wind: (
    <>
      <path d="M3 8h10a3 3 0 1 0-3-3" />
      <path d="M3 12h15a3 3 0 1 1-3 3" />
      <path d="M3 16h7" />
    </>
  ),
  blink: (
    <>
      <circle cx="6" cy="17" r="3" strokeDasharray="2 1.6" />
      <circle cx="18" cy="7" r="3" />
      <path d="M8.5 14.5 15.5 9.5" strokeDasharray="1.5 2" />
    </>
  ),
  chain: (
    <>
      <rect x="2.5" y="9" width="8" height="6" rx="3" />
      <rect x="13.5" y="9" width="8" height="6" rx="3" />
      <path d="M8 12h8" />
    </>
  ),
  weak: (
    <>
      <path d="M4 4l16 16" />
      <path d="M8 3.5h8v5a4 4 0 0 1-8 0Z" />
      <path d="M12 12.5V20M8.5 20h7" />
    </>
  ),
  staff: (
    <>
      <path d="M6 21 15.5 8.5" />
      <circle cx="17.5" cy="6" r="3" />
      <path d="M17.5 1.5v1.5M22 6h-1.5M20.7 2.8l-1 1" />
    </>
  ),
  mace: (
    <>
      <path d="M4 20 12 12" />
      <path d="M15 5.5a3.5 3.5 0 1 1 3.5 3.5" />
      <path d="M14.5 9.5a3.5 3.5 0 1 0 0-.1Z" />
      <path d="M17 3l1-1.5M21 7l1.5-1M13 12.5l-1 1.5" />
    </>
  ),
  gem: (
    <>
      <path d="M7 3h10l4 6-9 12L3 9Z" />
      <path d="M3 9h18M9.5 3 8 9l4 12 4-12-1.5-6" />
    </>
  ),
};

interface Props {
  icon: IconId;
  size?: number;
  className?: string;
  strokeWidth?: number;
}

export function AbilityIcon({ icon, size = 24, className, strokeWidth = 1.7 }: Props) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden
    >
      {ICONS[icon]}
    </svg>
  );
}
