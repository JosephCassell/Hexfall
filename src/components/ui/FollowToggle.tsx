import { useCamera } from '../../three/camera/cameraStore';

/** Auto-follow camera on/off. */
export function FollowToggle() {
  const follow = useCamera((s) => s.follow);
  const setFollow = useCamera((s) => s.setFollow);
  return (
    <button
      type="button"
      aria-pressed={follow}
      onClick={() => setFollow(!follow)}
      title="Camera glides to the acting unit and to enemy targets"
      className={`flex h-8 items-center gap-1.5 rounded-md border px-2.5 text-[11px] font-semibold transition-colors ${
        follow ? 'border-violet-300 bg-violet-500/35 text-white' : 'border-violet-400/40 bg-violet-500/10 text-violet-200/70 hover:bg-violet-500/20'
      }`}
    >
      <span aria-hidden className={`h-2 w-2 rounded-full ${follow ? 'bg-emerald-400' : 'bg-slate-600'}`} />
      Follow
    </button>
  );
}
