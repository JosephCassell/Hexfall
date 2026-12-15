import {
  bumpDamageForRoom, LAVA_DAMAGE, LEY_CONDUIT_RESOURCE, LEY_CONDUIT_SHIELD, RUBBLE_EXTRA_MP, SPIKE_DAMAGE,
} from '../../engine/data/constants';
import { BARREL_TEXT, BRAZIER_TEXT, STORM_PYLON_TEXT } from '../../engine/combos';
import type { EdgeKind, Terrain, Tile } from '../../engine/types';

type Feature = Exclude<Terrain, 'floor'> | EdgeKind;

const marks = {
  brazier: <><path d="M16 18q-3-4 3-11 1 5 4 4l2 7z" fill="#ff7224" /><path d="M9 21h22l-7 5h-8zM20 26v5m-4 0h8" /></>,
  wall: <path d="M5 14h30M5 24h30M17 14v10M25 5v9m0 10v9" />,
  pillar: <path d="M20 5l3 10 10-2-7 7 7 7-10-2-3 10-3-10-10 2 7-7-7-7 10 2z" fill="currentColor" />,
  pit: <path d="M8 15l5-4 6 1 3-3 10 7-3 9-9 6-10-6z" fill="#090617" />,
  chasm: <path d="M7 14l6 4 7-5 6 4 7-4v9l-13 9-13-9zM20 6v15m-4-4 4 4 4-4" />,
  lava: <path d="M19 5c4 9-6 10-4 16l-4-3c-4 10 6 14 9 14 9 0 13-9 9-18l-3 5c-1-7-3-11-7-14z" fill="#f45116" />,
  barrel: <><circle cx="20" cy="20" r="12" fill="#843521" /><path d="M14 14l12 12m0-12L14 26" strokeWidth="3" /></>,
  rubble: <path d="M8 24l4-9 8-3 5 9-7 6zM21 27l6-6 5 5-6 3z" fill="#756e70" />,
  spikes: <path d="M9 25l3-12 3 12zm7 2 4-19 4 19zm9-2 3-12 3 12z" fill="currentColor" />,
  ley_conduit: <><circle cx="20" cy="20" r="11" stroke="#c686fc" /><path d="M20 12l5 8-5 8-5-8z" fill="currentColor" /></>,
  storm_pylon: <path d="M24 6L11 22h8l-3 12 13-17h-8z" fill="currentColor" />,
};

function describe(kind: Feature, room: number, turns?: number): [string, string, string] {
  switch (kind) {
    case 'wall': return ['Stone wall', '#cbd5e1', `Stops a push at the board edge. A unit slammed into this wall takes ${bumpDamageForRoom(room)} base damage.`];
    case 'pillar': return ['Stone pillar', '#f3d195', `Blocks movement and line of sight. A collision deals ${bumpDamageForRoom(room)} base damage. Aim an area spell here to hit nearby units.`];
    case 'chasm': return ['Open chasm', '#c4b5fd', 'Push a unit over this edge to defeat it instantly. Big and flying units stop at the edge.'];
    case 'pit': return ['Bottomless pit', '#c4b5fd', 'A unit pushed into the pit is lost instantly. Big units stop at the rim. Flying units pass over it safely.'];
    case 'lava': return [turns === undefined ? 'Lava' : 'Burning embers', '#ffb56b',
      `Entering deals ${LAVA_DAMAGE} magical damage and inflicts Burn. Flying units pass safely.` +
      (turns === undefined ? '' : ` Cools in ${turns} ${turns === 1 ? 'round' : 'rounds'}.`)];
    case 'barrel': return ['Oil barrel', '#ffce78', BARREL_TEXT];
    case 'brazier': return ['Toppleable brazier', '#ffae6a', BRAZIER_TEXT];
    case 'rubble': return ['Rubble', '#e1d4c8', `Entering costs ${1 + RUBBLE_EXTRA_MP} MP. Flying units ignore the extra cost.`];
    case 'spikes': return ['Spikes', '#f9ae92', `Walking or being pushed onto the spikes deals ${SPIKE_DAMAGE} damage. Flying units pass safely.`];
    case 'ley_conduit': return ['Ley conduit', '#7dd3fc', `End a turn here for +${LEY_CONDUIT_SHIELD} Shield and +${LEY_CONDUIT_RESOURCE} class resource, or +1 Empower for units without a resource.`];
    case 'storm_pylon': return ['Storm pylon', '#8be1ff', STORM_PYLON_TEXT];
  }
}

export function TerrainDetails({ kind, room, temporary }: { kind: Feature; room: number; temporary?: Tile['tempTerrain'] }) {
  const [name, color, description] = describe(kind, room, temporary?.turnsLeft);
  return (
    <div className="space-y-1.5">
      <div className="flex items-center gap-2" style={{ color }}>
        <svg className="size-9 shrink-0" viewBox="0 0 40 40" fill="none" stroke="currentColor" strokeWidth="1.7"
          strokeLinejoin="round" strokeLinecap="round" aria-hidden="true">
          <path d="M20 1L36.45 10.5v19L20 39 3.55 29.5v-19z" fill="currentColor" fillOpacity="0.1" strokeOpacity="0.55" />
          {marks[kind]}
        </svg>
        <b className="font-display text-sm">{name}</b>
      </div>
      <p className="text-[11px] leading-relaxed text-slate-200">{description}</p>
    </div>
  );
}
