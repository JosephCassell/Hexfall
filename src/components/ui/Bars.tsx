interface HpBarProps {
  hp: number;
  maxHp: number;
  shield?: number;
  preview?: number;
  className?: string;
}

export function HpBar({ hp, maxHp, shield = 0, preview = 0, className = '' }: HpBarProps) {
  const pct = Math.max(0, Math.min(1, hp / maxHp));
  const after = Math.max(0, Math.min(1, (hp - preview) / maxHp));
  const tone = pct > 0.6 ? 'from-emerald-500 to-emerald-400' : pct > 0.3 ? 'from-amber-500 to-amber-400' : 'from-rose-600 to-rose-500';
  return (
    <div className={`relative h-3 overflow-hidden rounded-sm border border-black/60 bg-slate-900 ${className}`}>
      <div className={`absolute inset-y-0 left-0 bg-gradient-to-r ${tone} transition-[width] duration-300`} style={{ width: `${pct * 100}%` }} />
      {preview > 0 && (
        <div
          className="absolute inset-y-0 animate-pulse bg-rose-300/70"
          style={{ left: `${after * 100}%`, width: `${(pct - after) * 100}%` }}
        />
      )}
      {shield > 0 && (
        <div
          className="absolute inset-y-0 left-0 border-r-2 border-sky-200 bg-sky-400/40"
          style={{ width: `${Math.min(1, shield / maxHp) * 100}%` }}
        />
      )}
      <span className="absolute inset-0 flex items-center justify-center text-[9px] font-bold leading-none text-white [text-shadow:0_1px_2px_#000]">
        {hp}/{maxHp}
        {shield > 0 ? ` +${shield}` : ''}
      </span>
    </div>
  );
}

export function Pips({ value, max, color, label }: { value: number; max: number; color: string; label: string }) {
  const total = Math.max(max, value);
  return (
    <div className="flex items-center gap-1" title={`${label}: ${value}/${max}`}>
      <span className="min-w-5 shrink-0 text-[9px] font-bold tracking-wider text-slate-500">{label}</span>
      <div className="flex gap-0.5">
        {Array.from({ length: total }, (_, i) => (
          <span
            key={i}
            className="h-2 w-2 rounded-full border border-black/50"
            style={{
              background: i < value ? color : '#1e2235',
              boxShadow: i < value ? `0 0 5px ${color}` : undefined,
            }}
          />
        ))}
      </div>
    </div>
  );
}
