import { useState } from 'react';
import { loadPref, savePref } from '../../store/prefs';
import { useViewSettings } from '../../store/viewSettings';
import { LIMITS, useLayout } from '../../store/layoutSettings';
import { useCamera } from '../../three/camera/cameraStore';
import { QUALITIES, type Quality } from '../../three/quality';

const OPEN_KEY = 'hexfall.controlsOpen';

const QUALITY_HINT: Record<Quality, string> = {
  low: 'No shadows, fewer particles, 1× pixel ratio — for older laptops',
  medium: 'Soft shadows, full particles, a few dynamic lights — aims for 60 fps',
  high: 'Sharper shadows, bloom and vignette, every brazier lit, high-DPI',
};

function Row({ keys, label }: { keys: string; label: string }) {
  return (
    <div className="flex items-baseline justify-between gap-3">
      <span className="text-slate-400">{label}</span>
      <span className="whitespace-nowrap font-mono text-[10px] text-slate-200">{keys}</span>
    </div>
  );
}

/** Every key binding in one place, plus the camera/graphics preferences. */
export function ControlsCard() {
  const [open, setOpen] = useState(() => loadPref(OPEN_KEY, ['1', '0'], '1') === '1');
  const edgeScroll = useViewSettings((s) => s.edgeScroll);
  const setEdgeScroll = useViewSettings((s) => s.setEdgeScroll);
  const tactical = useCamera((s) => s.tactical);
  const quality = useViewSettings((s) => s.quality);
  const setQuality = useViewSettings((s) => s.setQuality);
  const showFps = useViewSettings((s) => s.showFps);
  const setShowFps = useViewSettings((s) => s.setShowFps);
  const toggle = () => {
    savePref(OPEN_KEY, open ? '0' : '1');
    setOpen(!open);
  };
  return (
    <div className="scroll-thin absolute right-2 top-2 z-10 max-h-[calc(100%-1rem)] w-52 overflow-y-auto rounded-md border border-white/10 bg-black/60 text-[10.5px] backdrop-blur">
      <button type="button" onClick={toggle} className="flex w-full items-center justify-between px-2 py-1 text-left">
        <span className="panel-title">Controls</span>
        <span className="text-slate-500">{open ? '▾' : '▸'}</span>
      </button>
      {open && (
        <div className="space-y-0.5 px-2 pb-2">
          <Row label="Orbit" keys="Right/Middle drag" />
          <Row label="Rotate" keys="Q / E" />
          <Row label="Pan" keys="WASD / Arrows" />
          <Row label="Zoom" keys="Wheel" />
          <Row label={`Tactical view${tactical ? ' (on)' : ''}`} keys="T" />
          <Row label="Frame unit" keys="C / Double-click" />
          <Row label="Reset view" keys="R" />
          <div className="my-1 border-t border-white/5" />
          <Row label="End turn / start battle" keys="Enter" />
          <Row label="Abilities" keys="1 – 5" />
          <Row label="Cancel" keys="Esc / Right click" />
          <Row label="Undo move / miss" keys="Z" />
          <Row label="Guard (end turn, react with leftover AP)" keys="G" />
          <Row label="Meditate (2 AP → +1 Mana, round 2+)" keys="X" />
          <Row label="Next hero" keys="Tab" />
          <Row label="Anim speed" keys="F" />
          <Row label="Music" keys="M" />
          <Row label="Hide party / inspect panel" keys="[ / ]" />
          <Row label="Hide ability bar" keys="B" />
          <Row label="Hide all panels" keys="H" />
          <div className="my-1 border-t border-white/5" />
          <div className="flex items-center justify-between gap-2">
            <span className="text-slate-400">Graphics</span>
            <div className="flex overflow-hidden rounded border border-violet-400/40" role="group" aria-label="Graphics quality">
              {QUALITIES.map((q) => (
                <button
                  key={q}
                  type="button"
                  aria-pressed={quality === q}
                  onClick={() => setQuality(q)}
                  title={QUALITY_HINT[q]}
                  className={`px-1.5 py-0.5 text-[10px] font-semibold ${quality === q ? 'bg-violet-500/40 text-white' : 'text-violet-200/70 hover:bg-violet-500/20'}`}
                >
                  {q === 'medium' ? 'Med' : q === 'low' ? 'Low' : 'High'}
                </button>
              ))}
            </div>
          </div>
          <label className="mt-1 flex cursor-pointer items-center gap-1.5 text-slate-400">
            <input type="checkbox" checked={edgeScroll} onChange={(e) => setEdgeScroll(e.target.checked)} className="accent-violet-500" />
            Edge-scroll the camera
          </label>
          <label className="flex cursor-pointer items-center gap-1.5 text-slate-400">
            <input type="checkbox" checked={showFps} onChange={(e) => setShowFps(e.target.checked)} className="accent-violet-500" />
            Show FPS
          </label>
          <LayoutControls />
        </div>
      )}
    </div>
  );
}

function ScaleSlider({ label, value, limits, onChange }: { label: string; value: number; limits: readonly [number, number]; onChange: (v: number) => void }) {
  return (
    <label className="block text-slate-400">
      <span className="flex justify-between">
        {label}
        <span className="font-mono text-[10px] text-slate-200">{Math.round(value * 100)}%</span>
      </span>
      <input
        type="range"
        min={limits[0]}
        max={limits[1]}
        step={0.05}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full accent-violet-500"
      />
    </label>
  );
}

/** Panel visibility and sizing. Panels can also be dragged by their edges. */
function LayoutControls() {
  const l = useLayout();
  const check = (k: 'partyOpen' | 'intelOpen' | 'actionOpen' | 'showLegend', label: string) => (
    <label className="flex cursor-pointer items-center gap-1.5 text-slate-400">
      <input type="checkbox" checked={l[k]} onChange={() => l.toggle(k)} className="accent-violet-500" />
      {label}
    </label>
  );
  return (
    <>
      <div className="my-1 border-t border-white/5" />
      <div className="flex items-center justify-between">
        <span className="text-slate-400">Layout</span>
        <button type="button" onClick={l.reset} className="rounded border border-white/10 px-1.5 py-0.5 text-[10px] text-slate-300 hover:bg-white/10">
          Reset
        </button>
      </div>
      <ScaleSlider label="Panel text size" value={l.uiScale} limits={LIMITS.uiScale} onChange={(v) => l.set({ uiScale: v })} />
      <ScaleSlider label="Ability bar size" value={l.actionScale} limits={LIMITS.actionScale} onChange={(v) => l.set({ actionScale: v })} />
      {check('partyOpen', 'Party panel')}
      {check('intelOpen', 'Inspect panel')}
      {check('actionOpen', 'Ability bar')}
      {check('showLegend', 'Tile legend')}
      <p className="text-[10px] leading-snug text-slate-500">Drag the grips between panels to resize them. Double-click a grip to reset it.</p>
    </>
  );
}
