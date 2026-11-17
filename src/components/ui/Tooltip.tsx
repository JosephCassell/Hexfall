import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';

interface Props {
  content: ReactNode;
  children: ReactNode;
  side?: 'top' | 'bottom';
  className?: string;
  width?: string;
}

const GAP = 8;
const MARGIN = 8;

/**
 * Hover tooltip rendered into document.body, so scrolling/clipped panels (like Inspect)
 * can't cut it off. Flips to the other side and clamps to the viewport when needed.
 */
export function Tooltip({ content, children, side = 'top', className = '', width = 'w-72' }: Props) {
  const anchorRef = useRef<HTMLDivElement>(null);
  const tipRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState<{ left: number; top: number } | null>(null);

  useLayoutEffect(() => {
    if (!open || !anchorRef.current || !tipRef.current) return;
    const a = anchorRef.current.getBoundingClientRect();
    const t = tipRef.current.getBoundingClientRect();
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    let top = side === 'top' ? a.top - t.height - GAP : a.bottom + GAP;
    if (side === 'top' && top < MARGIN) top = a.bottom + GAP;
    if (side === 'bottom' && top + t.height > vh - MARGIN) top = a.top - t.height - GAP;
    top = Math.max(MARGIN, Math.min(top, vh - t.height - MARGIN));
    const left = Math.max(MARGIN, Math.min(a.left + a.width / 2 - t.width / 2, vw - t.width - MARGIN));
    setPos({ left, top });
  }, [open, side]);

  return (
    <div
      ref={anchorRef}
      className={`relative ${className}`}
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => {
        setOpen(false);
        setPos(null);
      }}
    >
      {children}
      {open &&
        createPortal(
          <div
            ref={tipRef}
            className={`pointer-events-none fixed z-[1000] ${width} transition-opacity duration-150`}
            style={{ left: pos?.left ?? -9999, top: pos?.top ?? -9999, opacity: pos ? 1 : 0 }}
          >
            <div className="rounded-lg border border-violet-400/30 bg-[#0d0f1a]/95 p-3 text-left shadow-[0_12px_40px_-8px_rgba(0,0,0,0.9),0_0_24px_-10px_rgba(139,92,246,0.6)] backdrop-blur">
              {content}
            </div>
          </div>,
          document.body,
        )}
    </div>
  );
}
