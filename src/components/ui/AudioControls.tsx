import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { getAudioSettings, setMusicVolume, setSfxVolume, subscribeAudio, toggleMusic, toggleSfx } from '../../audio/audio';

function VolumeRow({
  label,
  icon,
  on,
  value,
  onToggle,
  onChange,
}: {
  label: string;
  icon: string;
  on: boolean;
  value: number;
  onToggle: () => void;
  onChange: (v: number) => void;
}) {
  return (
    <div className="flex items-center gap-2">
      <button
        type="button"
        onClick={onToggle}
        title={on ? `Mute ${label.toLowerCase()}` : `Unmute ${label.toLowerCase()}`}
        className={`flex h-7 w-16 shrink-0 items-center justify-center gap-1 rounded-md border text-[10px] font-semibold ${
          on ? 'border-violet-400/40 bg-violet-500/15 text-violet-100' : 'border-white/10 bg-white/[0.03] text-slate-500 line-through'
        }`}
      >
        <span className="text-xs no-underline">{icon}</span>
        {label}
      </button>
      <input
        type="range"
        min={0}
        max={100}
        value={Math.round(value * 100)}
        onChange={(e) => onChange(Number(e.target.value) / 100)}
        aria-label={`${label} volume`}
        className={`h-1.5 w-32 cursor-pointer accent-violet-400 ${on ? '' : 'opacity-40'}`}
      />
      <span className="w-8 text-right text-[10px] tabular-nums text-slate-400">{Math.round(value * 100)}%</span>
    </div>
  );
}

/** Audio button that opens a small panel with music / SFX toggles and volume sliders. */
export function AudioControls({ className = '' }: { className?: string }) {
  const settings = useSyncExternalStore(subscribeAudio, getAudioSettings);
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    window.addEventListener('pointerdown', onDown);
    return () => window.removeEventListener('pointerdown', onDown);
  }, [open]);

  const muted = !settings.music && !settings.sfx;
  return (
    <div ref={ref} className={`relative ${className}`}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        title="Audio settings (M toggles music)"
        className={`flex h-8 items-center gap-1.5 rounded-md border px-2.5 text-[11px] font-semibold transition-colors ${
          open ? 'border-violet-300 bg-violet-500/25 text-white' : 'border-violet-400/40 bg-violet-500/10 text-violet-100 hover:bg-violet-500/20'
        }`}
      >
        <span className="text-sm leading-none">{muted ? '🔇' : '🔊'}</span>
        Audio
      </button>
      {open && (
        <div className="absolute right-0 top-full z-[60] mt-2 space-y-2 rounded-lg border border-violet-400/30 bg-[#0d0f1a]/95 p-3 shadow-[0_12px_40px_-8px_rgba(0,0,0,0.9)] backdrop-blur">
          <div className="panel-title">Audio</div>
          <VolumeRow label="Music" icon="♪" on={settings.music} value={settings.musicVolume} onToggle={toggleMusic} onChange={setMusicVolume} />
          <VolumeRow label="SFX" icon="✦" on={settings.sfx} value={settings.sfxVolume} onToggle={toggleSfx} onChange={setSfxVolume} />
        </div>
      )}
    </div>
  );
}
