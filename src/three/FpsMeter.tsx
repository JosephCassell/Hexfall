import { useFrame } from '@react-three/fiber';
import { useRef } from 'react';

/** Writes frames-per-second (averaged over half a second) into a DOM element, without React state. */
export function FpsSampler({ target }: { target: React.RefObject<HTMLElement | null> }) {
  const acc = useRef({ frames: 0, time: 0 });
  useFrame((_, dt) => {
    const a = acc.current;
    a.frames++;
    a.time += dt;
    if (a.time >= 0.5) {
      const fps = Math.round(a.frames / a.time);
      const el = target.current;
      if (el) {
        el.textContent = `${fps} fps`;
        el.style.color = fps >= 55 ? '#86efac' : fps >= 40 ? '#fcd34d' : '#fca5a5';
      }
      a.frames = 0;
      a.time = 0;
    }
  });
  return null;
}
