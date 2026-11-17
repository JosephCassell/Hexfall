import { useGame, type Banner } from '../../store/gameStore';

const TONES: Record<Banner['tone'], string> = {
  player: 'from-cyan-500/0 via-cyan-500/25 to-cyan-500/0 text-cyan-100 border-cyan-300/40',
  enemy: 'from-rose-600/0 via-rose-600/30 to-rose-600/0 text-rose-100 border-rose-400/40',
  victory: 'from-amber-500/0 via-amber-500/30 to-amber-500/0 text-amber-100 border-amber-300/50',
  defeat: 'from-red-900/0 via-red-900/50 to-red-900/0 text-red-200 border-red-500/50',
  room: 'from-violet-600/0 via-violet-600/30 to-violet-600/0 text-violet-100 border-violet-300/40',
};

export function PhaseBanner() {
  const banner = useGame((s) => s.banner);
  if (!banner) return null;
  return (
    <div className="pointer-events-none absolute inset-x-0 top-[38%] z-20 flex justify-center">
      <div key={banner.tick} className={`anim-banner w-[70%] border-y bg-gradient-to-r py-3 text-center ${TONES[banner.tone]}`}>
        <div className="font-display text-3xl uppercase tracking-[0.28em] [text-shadow:0_0_18px_rgba(0,0,0,0.9)]">{banner.text}</div>
        {banner.sub && <div className="mt-1 text-xs uppercase tracking-[0.3em] opacity-80">{banner.sub}</div>}
      </div>
    </div>
  );
}
