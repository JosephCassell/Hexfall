import { MeshStandardMaterial, Vector3 } from 'three';
import { shared } from '../resources';
import { model, polar, STEP } from './model';

const iron = '#333341';
const steel = '#818597';
const brass = '#bd793a';
const gold = '#ffcb6d';
const dark = '#171421';

export const paintedMetal = () => shared('mat:painted-metal', () =>
  new MeshStandardMaterial({ vertexColors: true, metalness: 0.24, roughness: 0.54 }));

/** A single mesh for the standing, sliding and falling oil cask. */
export const barrelGeometry = () => model('barrel', m => {
  const wood = ['#d25623', '#a63717', '#ec6d30', '#bf411b', '#db5722'];
  m.profile([[0.345, 0, dark], [0.408, 0.44, dark], [0.345, 0.86, '#672316'], [0, 0.86, dark]], 14);
  for (let i = 0; i < 14; i++) {
    const a = i * Math.PI / 7 + 0.018;
    const b = (i + 1) * Math.PI / 7 - 0.018;
    const color = wood[i % wood.length];
    const levels = [[0.365, 0.01], [0.416, 0.22], [0.435, 0.44], [0.416, 0.66], [0.365, 0.89]];
    for (let j = 1; j < levels.length; j++) {
      const [r, y] = levels[j - 1], [s, h] = levels[j];
      m.quad(polar(r, y, a), polar(r, y, b), polar(s, h, b), polar(s, h, a), color);
    }
    m.quad(polar(0.365, 0.89, a), polar(0.365, 0.89, b), polar(0.324, 0.89, b), polar(0.324, 0.89, a), '#f2994f');
    m.quad(polar(0.324, 0.89, a), polar(0.324, 0.89, b), polar(0.324, 0.86, b), polar(0.324, 0.86, a), '#773623');
    if (i % 2 === 0) {
      for (const y of [0.172, 0.708]) {
        m.profile([[0.032, -0.024, gold], [0.032, 0.014, brass], [0, 0.034, brass]], 5, polar(0.424, y, (a + b) / 2));
      }
    }
  }
  for (const y of [0.172, 0.708]) {
    m.profile([[0.4, y - 0.072, steel], [0.434, y - 0.052, iron], [0.434, y + 0.05, '#b6af9d'],
      [0.416, y + 0.072, iron], [0.38, y + 0.072, iron]], 14);
  }
  m.profile([[0.377, 0.82, iron], [0.377, 0.88, '#db9650'], [0.348, 0.9, brass], [0.328, 0.89, iron]], 14);
  // Crossed paint on the recessed lid and an offset brass bung.
  for (const a of [0, Math.PI / 2]) {
    const p = (x: number, z: number) => new Vector3(x, 0.864 + a * 0.002, z).applyAxisAngle(new Vector3(0, 1, 0), a);
    m.quad(p(-0.255, 0.047), p(0.255, 0.047), p(0.255, -0.047), p(-0.255, -0.047), '#ffcf72');
  }
  m.profile([[0.061, 0.856, brass], [0.061, 0.89, gold], [0.04, 0.89, dark], [0, 0.89, dark]], 8, new Vector3(0.16, 0, 0.16));
});

export const spikesGeometry = () => model('spikes', m => {
  m.profile([[0.78, 0, iron], [0.76, 0.022, '#c57a45'], [0.71, 0.037, '#632829'],
    [0.61, 0.037, dark], [0.58, 0.03, '#303040'], [0, 0.03, dark]]);
  for (let i = 0; i < 7; i++) {
    const a = i * STEP;
    const at = polar(i === 6 ? 0 : 0.427, 0, a);
    const height = i === 6 ? 0.49 : 0.36 + (i % 2) * 0.06;
    m.profile([[0.173, 0.03, '#11121f'], [0.139, 0.072, '#ac5838'], [0.113, 0.072, iron],
      [0.103, 0.115, steel], [0.062, 0.218, '#f4f5ff'], [0, height, steel]], 5, at, a);
    if (i !== 6) {
      m.triangle(polar(0.696, 0.04, a - 0.15), polar(0.696, 0.04, a + 0.15), polar(0.59, 0.04, a), '#ffb55e');
    }
  }
});

export const rubbleGeometry = () => model('rubble', m => {
  const stones = [
    [0, 0, 0.34, 0.27], [0.45, 0.16, 0.225, 0.16], [-0.27, 0.38, 0.23, 0.17],
    [-0.49, -0.09, 0.19, 0.13], [0.2, -0.34, 0.24, 0.2], [0.1, 0.46, 0.145, 0.11],
    [-0.2, -0.47, 0.12, 0.1], [0.46, -0.18, 0.115, 0.08], [0.36, 0.49, 0.08, 0.06],
    [-0.61, 0.24, 0.085, 0.06], [0.52, -0.44, 0.07, 0.055], [-0.51, -0.39, 0.11, 0.06],
  ];
  stones.forEach(([x, z, r, h], i) => {
    const corners = Array.from({ length: 5 }, (_, k) => {
      const v = polar(r * (k === 2 ? 0.61 : 1.08), 0, i + k * 2 * Math.PI / 5);
      return v.add(new Vector3(x, 0, z));
    });
    m.block(corners, 0, h, h * 0.65, '#4a4250', i % 2 ? '#817573' : '#726e77', ['#b5a79a', '#afa292', '#918995'][i % 3]);
  });
});

export const conduitGeometry = () => model('conduit', m => {
  m.profile([[0.75, 0, brass], [0.7, 0.018, '#414965'], [0.6, 0.018, '#111d36'],
    [0.38, 0.018, '#594277'], [0.31, 0.018, '#141b32'], [0, 0.018, dark]]);
  for (let i = 0; i < 6; i++) {
    const a = i * STEP;
    m.quad(polar(0.36, 0.023, a), polar(0.55, 0.023, a - 0.12),
      polar(0.72, 0.023, a), polar(0.55, 0.023, a + 0.12), gold);
  }
});

export const pylonGeometry = () => model('pylon', m => {
  m.profile([[0.47, 0, iron], [0.43, 0.11, steel], [0.34, 0.17, brass], [0.34, 0.22, gold],
    [0.216, 0.26, '#203451'], [0.154, 0.94, brass], [0.32, 1.01, gold],
    [0.32, 1.06, iron], [0.18, 1.09, dark], [0, 1.09, dark]]);
  for (let i = 0; i < 3; i++) {
    const a = 2 * STEP * i;
    m.profile([[0.108, 0.99, brass], [0.078, 1.21, gold], [0, 1.43, gold]], 5, polar(0.276, 0, a));
  }
});

export const brazierGeometry = () => model('brazier', m => {
  m.profile([[0.38, 0, iron], [0.36, 0.08, brass], [0.32, 0.13, gold], [0.19, 0.17, iron],
    [0.14, 0.58, brass], [0.19, 0.62, gold], [0.19, 0.69, iron], [0.43, 0.87, brass],
    [0.44, 0.93, gold], [0.405, 0.96, dark], [0.33, 0.96, dark], [0, 0.8, dark]], 10);
  for (let i = 0; i < 5; i++) {
    m.profile([[0.058, 0.862, iron], [0.045, 1.04, brass], [0, 1.135, gold]], 4, polar(0.395, 0, i * 2 * Math.PI / 5));
  }
});

export const flameGeometry = () => model('flame', m => {
  m.profile([[0.29, 0, '#fff6a1'], [0.192, 0.22, '#ffab40'], [0.095, 0.44, '#ff6419'], [0, 0.71, gold]], 8);
  for (let i = 0; i < 5; i++) {
    m.profile([[0.124, 0, '#ffb825'], [0.086, 0.17, '#ff671b'], [0, 0.29 + i * 0.046, gold]], 5, polar(0.196, 0, i * 2 * Math.PI / 5));
  }
});
