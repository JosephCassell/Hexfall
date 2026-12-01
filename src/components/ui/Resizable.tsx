import { useRef, useState, type CSSProperties, type ReactNode } from 'react';

interface HandleProps {
  /** 'x' = vertical bar dragged sideways; 'y' = horizontal bar dragged up/down. */
  axis: 'x' | 'y';
  /** Called with the pointer's movement (px) since the drag began. */
  onDrag: (delta: number) => void;
  /** Called once when a drag starts, so the caller can snapshot its starting size. */
  onStart: () => void;
  /** Double-click restores the default size. */
  onReset?: () => void;
  title: string;
  className?: string;
}

/** A thin grab bar between panels. Drag to resize; double-click to reset. */
export function ResizeHandle({ axis, onDrag, onStart, onReset, title, className = '' }: HandleProps) {
  const origin = useRef<number | null>(null);
  const [active, setActive] = useState(false);
  const horizontal = axis === 'x';
  return (
    <div
      role="separator"
      aria-orientation={horizontal ? 'vertical' : 'horizontal'}
      title={title}
      onPointerDown={(e) => {
        if (e.button !== 0) return;
        e.preventDefault();
        e.currentTarget.setPointerCapture(e.pointerId);
        origin.current = horizontal ? e.clientX : e.clientY;
        setActive(true);
        onStart();
      }}
      onPointerMove={(e) => {
        if (origin.current === null) return;
        onDrag((horizontal ? e.clientX : e.clientY) - origin.current);
      }}
      onPointerUp={(e) => {
        origin.current = null;
        setActive(false);
        e.currentTarget.releasePointerCapture(e.pointerId);
      }}
      onPointerCancel={() => {
        origin.current = null;
        setActive(false);
      }}
      onDoubleClick={onReset}
      className={`group relative z-20 flex shrink-0 touch-none items-center justify-center ${
        horizontal ? 'w-3 cursor-col-resize self-stretch' : 'h-3 cursor-row-resize'
      } ${className}`}
    >
      <div
        className={`rounded-full transition-colors ${horizontal ? 'h-10 w-1' : 'h-1 w-10'} ${
          active ? 'bg-violet-400' : 'bg-white/10 group-hover:bg-violet-400/70'
        }`}
      />
    </div>
  );
}

/** Thin strip shown in place of a hidden sidebar; click to bring it back. */
export function CollapsedStrip({ label, side, onOpen, hotkey }: { label: string; side: 'left' | 'right'; onOpen: () => void; hotkey: string }) {
  return (
    <button
      type="button"
      onClick={onOpen}
      title={`Show ${label} (${hotkey})`}
      className="panel flex w-7 shrink-0 flex-col items-center gap-2 py-3 text-slate-500 transition-colors hover:text-violet-200"
    >
      <span className="text-xs">{side === 'left' ? '▸' : '◂'}</span>
      <span className="panel-title [writing-mode:vertical-rl]" style={side === 'left' ? { transform: 'rotate(180deg)' } : undefined}>
        {label}
      </span>
    </button>
  );
}

/** Small "hide this panel" chevron for a panel header. */
export function CollapseButton({ side, label, onClick, hotkey }: { side: 'left' | 'right' | 'down'; label: string; onClick: () => void; hotkey: string }) {
  const glyph = side === 'left' ? '◂' : side === 'right' ? '▸' : '▾';
  return (
    <button
      type="button"
      onClick={onClick}
      title={`Hide ${label} (${hotkey})`}
      aria-label={`Hide ${label}`}
      className="rounded px-1 text-[11px] leading-none text-slate-500 transition-colors hover:bg-white/10 hover:text-slate-200"
    >
      {glyph}
    </button>
  );
}

/** Applies CSS zoom to its contents; the box itself still fills its parent. */
export function Zoom({ scale, children, className = '', style }: { scale: number; children: ReactNode; className?: string; style?: CSSProperties }) {
  return (
    <div className={className} style={{ ...style, zoom: scale }}>
      {children}
    </div>
  );
}
