import { useLayoutEffect, useRef, type ReactNode } from 'react';
import { labels, type V3 } from './registry';

let seq = 0;

/**
 * A DOM label pinned to a 3D anchor or world position. Rendered by the normal React tree;
 * LabelProjector positions it (centred on the point) every frame and hides it behind the camera.
 */
export function ScreenLabel({ anchor, at, lift = 0, children }: { anchor?: string; at?: V3; lift?: number; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const id = useRef(`l${++seq}`);
  const ax = at?.[0];
  const ay = at?.[1];
  const az = at?.[2];
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const key = id.current;
    labels.set(key, { el, anchor, at: ax !== undefined && ay !== undefined && az !== undefined ? [ax, ay, az] : undefined, lift });
    return () => {
      labels.delete(key);
    };
  }, [anchor, ax, ay, az, lift]);
  return (
    <div ref={ref} className="pointer-events-none absolute left-0 top-0 select-none" style={{ visibility: 'hidden', willChange: 'transform' }}>
      {children}
    </div>
  );
}
