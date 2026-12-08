import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';

interface Props {
  content: ReactNode;
  children: ReactNode;
  side?: 'top' | 'bottom';
  className?: string;
  width?: string;
  /** Render an inline trigger span instead of a block div (for keywords inside prose). */
  inline?: boolean;
  /** Keep tooltip open when the pointer moves onto it so nested terms inside can be hovered. */
  interactive?: boolean;
}

const GAP = 8;
const MARGIN = 8;
const LEAVE_DELAY_MS = 140;

const TooltipDepthContext = createContext(0);

/** Ensures at most one root-level tooltip is open when sweeping across sibling triggers. */
let activeRootClose: (() => void) | null = null;

/**
 * Hover tooltip rendered into document.body, so scrolling/clipped panels (like Inspect)
 * can't cut it off. Flips to the other side and clamps to the viewport when needed.
 * Supports moving the cursor inside root tooltips so nested keyword tooltips can open on top.
 */
export function Tooltip({ content, children, side = 'top', className = '', width = 'w-72', inline = false, interactive }: Props) {
  const depth = useContext(TooltipDepthContext);
  const isInteractive = interactive ?? depth === 0;
  const anchorRef = useRef<HTMLDivElement & HTMLSpanElement>(null);
  const tipRef = useRef<HTMLDivElement>(null);
  const closeTimer = useRef<number | null>(null);
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState<{ left: number; top: number } | null>(null);

  const clearTimer = useCallback(() => {
    if (closeTimer.current !== null) {
      window.clearTimeout(closeTimer.current);
      closeTimer.current = null;
    }
  }, []);

  const closeNow = useCallback(() => {
    clearTimer();
    setOpen(false);
    setPos(null);
  }, [clearTimer]);

  const scheduleClose = useCallback(() => {
    clearTimer();
    if (!isInteractive) {
      closeNow();
      return;
    }
    closeTimer.current = window.setTimeout(closeNow, LEAVE_DELAY_MS);
  }, [clearTimer, closeNow, isInteractive]);

  const handleOpen = useCallback(() => {
    clearTimer();
    if (depth === 0) {
      if (activeRootClose && activeRootClose !== closeNow) activeRootClose();
      activeRootClose = closeNow;
    }
    setOpen(true);
  }, [clearTimer, closeNow, depth]);

  useEffect(() => {
    return () => {
      clearTimer();
      if (activeRootClose === closeNow) activeRootClose = null;
    };
  }, [clearTimer, closeNow]);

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

  const Trigger = inline ? 'span' : 'div';
  const zIndex = 1000 + depth * 100;

  return (
    <Trigger
      ref={anchorRef}
      className={`relative ${inline ? 'inline' : ''} ${className}`}
      onMouseEnter={handleOpen}
      onMouseLeave={scheduleClose}
    >
      {children}
      {open &&
        createPortal(
          <TooltipDepthContext.Provider value={depth + 1}>
            <div
              ref={tipRef}
              onMouseEnter={isInteractive ? clearTimer : undefined}
              onMouseLeave={isInteractive ? scheduleClose : undefined}
              className={`${isInteractive ? 'pointer-events-auto' : 'pointer-events-none'} fixed ${width} transition-opacity duration-150`}
              style={{ left: pos?.left ?? -9999, top: pos?.top ?? -9999, opacity: pos ? 1 : 0, zIndex }}
            >
              <div className="rounded-lg border border-violet-400/30 bg-[#0d0f1a]/95 p-3 text-left shadow-[0_12px_40px_-8px_rgba(0,0,0,0.9),0_0_24px_-10px_rgba(139,92,246,0.6)] backdrop-blur">
                {content}
              </div>
            </div>
          </TooltipDepthContext.Provider>,
          document.body,
        )}
    </Trigger>
  );
}
