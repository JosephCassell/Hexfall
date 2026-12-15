import { Vector3 } from 'three';
import { EDGE_WALL_HEIGHT } from '../../ui/layout';
import { model, polar, STEP } from './model';

export const TILE_DEPTH = 0.5;
export const PLINTH_Y = -TILE_DEPTH - 0.1;

export const tileGeometry = () => model('slab', m => {
  m.profile([
    [0.96, -TILE_DEPTH, '#25263a'], [0.96, -0.14, '#424659'],
    [0.978, -0.11, '#333649'], [0.978, -0.051, '#666a7d'],
    [0.928, -0.008, '#898e9b'], [0.904, 0, '#585e72'], [0.87, 0, '#5b6278'],
    [0.7, 0, '#707689'], [0, 0, '#707689'],
  ]);
});

export const wallGeometry = () => model('wall', m => {
  const h = EDGE_WALL_HEIGHT;
  // Dark mortar core, stepped footing and offset joints under the coping stones.
  m.profile([
    [0.98, -0.44, '#35364a'], [0.98, 0.09, '#747589'], [0.93, 0.15, '#35394c'],
    [0.93, 0.39, '#8d704f'], [0.965, 0.42, '#c69b61'], [0.965, 0.46, '#413e49'],
    [0.93, 0.49, '#292936'], [0.93, 0.56, '#212231'], [0, 0.56, '#212231'],
  ]);
  for (let i = 0; i < 6; i++) {
    const a = STEP * i;
    const left = polar(0.969, 0, a), right = polar(0.969, 0, a + STEP);
    m.block([left, left.clone().lerp(right, 0.48), polar(0.38, 0, a + STEP / 2), polar(0.38, 0, a)],
      0.145, 0.39, 0.022, '#626478', '#898a94', '#505369');
    m.block([left.clone().lerp(right, 0.52), right, polar(0.38, 0, a + STEP), polar(0.38, 0, a + STEP / 2)],
      0.145, 0.39, 0.022, '#737381', '#90919d', '#55586a');
  }
  const cap = (outline: [number, number][], top: number, color: string) =>
    m.block(outline.map(([x, z]) => new Vector3(x, 0, z)), 0.508, top, 0.044, '#595d71', '#989aa6', color);
  cap([[0, 0.983], [0.852, 0.492], [0.852, 0.17], [-0.852, 0.17], [-0.852, 0.492]], h, '#797d91');
  cap([[-0.852, 0.143], [0.14, 0.143], [0.14, -0.901], [0, -0.983], [-0.852, -0.492]], h - 0.018, '#6b7184');
  cap([[0.166, 0.143], [0.852, 0.143], [0.852, -0.492], [0.166, -0.887]], h - 0.006, '#797e8d');
});

export const PILLAR_HEIGHT = 1.95;
export const pillarGeometry = () => model('pillar', m => {
  m.profile([
    [0.91, 0, '#424357'], [0.91, 0.13, '#a8a7a8'], [0.83, 0.21, '#645b56'],
    [0.8, 0.23, '#c2945a'], [0.8, 0.29, '#ffdb8b'], [0.73, 0.33, '#646477'],
    [0.69, 0.4, '#818394'], [0.65, 1.45, '#4a4d62'], [0.7, 1.51, '#bc864f'],
    [0.73, 1.54, '#fed28a'], [0.73, 1.61, '#4e5060'], [0.86, 1.72, '#313344'],
    [0.86, 1.76, '#818294'], [0.915, 1.77, '#8a8b98'], [0.915, 1.9, '#cecad0'],
    [0.865, PILLAR_HEIGHT, '#9898a2'], [0.708, PILLAR_HEIGHT, '#554947'], [0.675, 1.92, '#eeb977'],
    [0.62, 1.92, '#393847'], [0.57, 1.9, '#585c70'], [0, 1.9, '#585c70'],
  ]);
  for (let i = 0; i < 6; i++) {
    const a = i * STEP;
    const at = (u: number, y: number, offset = 0) => new Vector3(u, y, 0.615 - 0.032 * y + offset).applyAxisAngle(new Vector3(0, 1, 0), a + STEP / 2);
    m.quad(at(0, 0.43), at(0.19, 0.61), at(0, 1.43), at(-0.19, 0.61), '#363847', '#59596d');
    m.quad(at(0, 0.62, 0.008), at(0.09, 1.12, 0.008), at(0, 1.31, 0.008), at(-0.09, 1.12, 0.008), '#b17e49', '#ffdc91');
    const p = polar(0.54, 1.91, a);
    const center = polar(0, 1.94, a);
    m.triangle(center, polar(0.2, 1.91, a - STEP / 2), p, '#bc8047');
    m.triangle(center, p, polar(0.2, 1.91, a + STEP / 2), '#fbd28b');
  }
});

/** Fractured basalt. The dark end of the shaft stays just above the board base, even at oblique angles. */
export const wellGeometry = (lava: boolean) => model(lava ? 'basalt' : 'shaft', m => {
  const steps = 4;
  const n = 6 * steps;
  const bottom = lava ? -0.18 : PLINTH_Y + 0.025;
  const rim = Array.from({ length: n }, (_, i) => {
    const a = Math.floor(i / steps) * STEP;
    const p = polar(0.985, 0, a).lerp(polar(0.985, 0, a + STEP), (i % steps) / steps);
    const notch = (i * 17 % 13) / 13;
    const outer = p.clone().setY(-0.025 * notch);
    const inner = p.clone().multiplyScalar(lava ? 0.94 + notch * 0.04 : 0.77 + 0.15 * notch);
    inner.y = -0.018 - notch * 0.044;
    const lip = inner.clone().multiplyScalar(lava ? 0.99 : 0.94).setY(-0.086 - notch * 0.032);
    const base = lip.clone().multiplyScalar(lava ? 1 : 0.9).setY(bottom);
    return { outer, inner, lip, base };
  });
  rim.forEach((p, i) => {
    const q = rim[(i + 1) % n];
    const foot = (v: Vector3) => v.clone().setY(PLINTH_Y);
    m.quad(foot(p.outer), foot(q.outer), q.outer, p.outer, '#0d0c17', '#292536');
    m.quad(p.outer, q.outer, q.inner, p.inner, lava ? '#2e1a22' : ['#54546c', '#36354c', '#464457'][i % 3],
      lava ? '#932d15' : '#7d7891');
    m.quad(p.inner, q.inner, q.lip, p.lip, lava ? '#ff6816' : '#383048', lava ? '#fc3703' : '#251d37');
    m.quad(p.lip, q.lip, q.base, p.base, lava ? '#b31902' : ['#423254', '#241934', '#312145'][i % 3], '#03020b');
    m.triangle(p.base, q.base, new Vector3(0, bottom, 0), '#020109');
  });
});

export const boardBaseGeometry = (r: number) => model('base:' + r, m => {
  m.profile([
    [r + 0.28, -0.72, '#2a2837'], [r + 0.28, -0.58, '#78604a'],
    [r + 0.16, -0.49, '#222130'], [r + 0.16, -0.26, '#7c6149'],
    [r + 0.1, -0.21, '#3b3c4c'], [r + 0.1, -0.07, '#696778'],
    [r, 0, '#454554'], [r - 0.12, 0, '#b78c58'], [r - 0.17, 0, '#282938'],
    [r - 0.25, 0, '#755a44'], [r - 0.28, 0, '#323344'], [r - 0.9, 0, '#191a26'],
    [0, 0, '#191a26'],
  ], 6, undefined, STEP / 2);
});
