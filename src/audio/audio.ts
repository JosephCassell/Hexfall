/**
 * Procedural audio: everything is synthesized live with the Web Audio API, so there are no asset files.
 * - Music: four tracks (menu, calm, battle, boss), each with its own scale, chord progression,
 *   tempo, arpeggio pattern, lead line and drum kit. Mood changes crossfade at the next bar.
 * - SFX: synthesized one-shots triggered from combat playback and UI actions.
 * Settings (on/off + volume per bus) persist per browser in localStorage (best effort).
 */

export type Sfx =
  | 'ui'
  | 'select'
  | 'error'
  | 'place'
  | 'undo'
  | 'step'
  | 'stomp'
  | 'wings'
  | 'slash'
  | 'smash'
  | 'hit'
  | 'heavy'
  | 'backstab'
  | 'whoosh'
  | 'fire'
  | 'frost'
  | 'lightning'
  | 'holy'
  | 'heal'
  | 'shield'
  | 'shadow'
  | 'arcane'
  | 'poison'
  | 'status'
  | 'burn'
  | 'freeze'
  | 'stun'
  | 'bleed'
  | 'buff'
  | 'curse'
  | 'roar'
  | 'growl'
  | 'cackle'
  | 'sizzle'
  | 'death'
  | 'summon'
  | 'trap'
  | 'bump'
  | 'blink'
  | 'pit'
  | 'mana'
  | 'turn'
  | 'round'
  | 'door'
  | 'levelup'
  | 'battle'
  | 'victory'
  | 'defeat';

export type MusicMood = 'menu' | 'calm' | 'battle' | 'boss';

interface Settings {
  music: boolean;
  sfx: boolean;
  /** 0–1 */
  musicVolume: number;
  /** 0–1 */
  sfxVolume: number;
}

const STORE_KEY = 'hexfall.audio';
const DEFAULTS: Settings = { music: true, sfx: true, musicVolume: 0.6, sfxVolume: 0.8 };
/** Bus gain at volume 1.0 (keeps the mix balanced at full slider). */
const MUSIC_MAX = 0.5;
const SFX_MAX = 0.7;

function loadSettings(): Settings {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (raw) return { ...DEFAULTS, ...(JSON.parse(raw) as Partial<Settings>) };
  } catch {
    /* storage unavailable */
  }
  return { ...DEFAULTS };
}

let settings = loadSettings();
const listeners = new Set<() => void>();

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let musicBus: GainNode | null = null;
let sfxBus: GainNode | null = null;
let noiseBuffer: AudioBuffer | null = null;

const musicGain = () => (settings.music ? MUSIC_MAX * settings.musicVolume ** 1.5 : 0);
const sfxGain = () => (settings.sfx ? SFX_MAX * settings.sfxVolume ** 1.5 : 0);

function ensureContext(): AudioContext | null {
  if (ctx) return ctx;
  const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  ctx = new Ctor();
  master = ctx.createGain();
  master.gain.value = 0.85;
  const comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -14;
  comp.ratio.value = 4;
  master.connect(comp).connect(ctx.destination);
  musicBus = ctx.createGain();
  musicBus.gain.value = musicGain();
  musicBus.connect(master);
  sfxBus = ctx.createGain();
  sfxBus.gain.value = sfxGain();
  sfxBus.connect(master);
  noiseBuffer = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
  const data = noiseBuffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  return ctx;
}

/** Browsers only allow audio after a user gesture; call this from click/key handlers. */
export function unlockAudio(): void {
  const c = ensureContext();
  if (c && c.state === 'suspended') void c.resume();
}

export function getAudioSettings(): Settings {
  return settings;
}

export function subscribeAudio(fn: () => void): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

function saveSettings(next: Settings): void {
  settings = next;
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify(next));
  } catch {
    /* ignore */
  }
  if (ctx && musicBus && sfxBus) {
    musicBus.gain.setTargetAtTime(musicGain(), ctx.currentTime, 0.08);
    sfxBus.gain.setTargetAtTime(sfxGain(), ctx.currentTime, 0.03);
  }
  if (next.music) startMusic();
  listeners.forEach((fn) => fn());
}

export function toggleMusic(): void {
  unlockAudio();
  saveSettings({ ...settings, music: !settings.music });
}

export function toggleSfx(): void {
  unlockAudio();
  saveSettings({ ...settings, sfx: !settings.sfx });
}

export function setMusicVolume(v: number): void {
  unlockAudio();
  saveSettings({ ...settings, musicVolume: Math.max(0, Math.min(1, v)), music: v > 0 ? true : settings.music });
}

export function setSfxVolume(v: number): void {
  unlockAudio();
  saveSettings({ ...settings, sfxVolume: Math.max(0, Math.min(1, v)), sfx: v > 0 ? true : settings.sfx });
}

// ------------------------------------------------------------------ synthesis helpers

function env(g: GainNode, t: number, attack: number, peak: number, decay: number): void {
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t + attack + decay);
}

interface ToneOpts {
  type?: OscillatorType;
  attack?: number;
  decay?: number;
  peak?: number;
  slideTo?: number;
  detune?: number;
  /** Optional lowpass cutoff (Hz) for softer timbres. */
  cutoff?: number;
}

function tone(out: AudioNode, t: number, freq: number, opts: ToneOpts = {}): void {
  const c = ctx!;
  const attack = opts.attack ?? 0.01;
  const decay = opts.decay ?? 0.2;
  const osc = c.createOscillator();
  osc.type = opts.type ?? 'sine';
  osc.frequency.setValueAtTime(freq, t);
  if (opts.slideTo) osc.frequency.exponentialRampToValueAtTime(opts.slideTo, t + attack + decay);
  if (opts.detune) osc.detune.value = opts.detune;
  const g = c.createGain();
  env(g, t, attack, opts.peak ?? 0.3, decay);
  if (opts.cutoff) {
    const f = c.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = opts.cutoff;
    osc.connect(f).connect(g).connect(out);
  } else {
    osc.connect(g).connect(out);
  }
  osc.start(t);
  osc.stop(t + attack + decay + 0.05);
}

interface NoiseOpts {
  filter?: BiquadFilterType;
  freq?: number;
  freqTo?: number;
  q?: number;
  attack?: number;
  decay?: number;
  peak?: number;
}

function noise(out: AudioNode, t: number, opts: NoiseOpts = {}): void {
  const c = ctx!;
  const attack = opts.attack ?? 0.005;
  const decay = opts.decay ?? 0.2;
  const src = c.createBufferSource();
  src.buffer = noiseBuffer;
  const f = c.createBiquadFilter();
  f.type = opts.filter ?? 'lowpass';
  f.frequency.setValueAtTime(opts.freq ?? 1200, t);
  if (opts.freqTo) f.frequency.exponentialRampToValueAtTime(opts.freqTo, t + attack + decay);
  f.Q.value = opts.q ?? 0.8;
  const g = c.createGain();
  env(g, t, attack, opts.peak ?? 0.4, decay);
  src.connect(f).connect(g).connect(out);
  src.start(t, Math.random() * 0.5);
  src.stop(t + attack + decay + 0.05);
}

/** Small random pitch variation so repeated sounds don't feel robotic. */
const vary = (f: number, amount = 0.06) => f * (1 + (Math.random() * 2 - 1) * amount);

const lastPlayed = new Map<Sfx, number>();

export function playSfx(name: Sfx): void {
  if (!settings.sfx) return;
  const c = ensureContext();
  if (!c || !sfxBus || c.state !== 'running') return;
  const now = performance.now();
  if (now - (lastPlayed.get(name) ?? 0) < 35) return;
  lastPlayed.set(name, now);
  const t = c.currentTime + 0.005;
  const o = sfxBus;
  switch (name) {
    // ---------------- UI
    case 'ui':
      tone(o, t, vary(880, 0.02), { type: 'triangle', decay: 0.05, peak: 0.1 });
      break;
    case 'select':
      tone(o, t, 660, { type: 'triangle', decay: 0.06, peak: 0.1 });
      tone(o, t + 0.05, 990, { type: 'triangle', decay: 0.09, peak: 0.09 });
      break;
    case 'error':
      tone(o, t, 140, { type: 'square', decay: 0.12, peak: 0.08, cutoff: 900 });
      tone(o, t + 0.1, 110, { type: 'square', decay: 0.14, peak: 0.08, cutoff: 900 });
      break;
    case 'place':
      noise(o, t, { filter: 'lowpass', freq: 500, decay: 0.09, peak: 0.25 });
      tone(o, t, 220, { type: 'triangle', decay: 0.1, peak: 0.12 });
      break;
    case 'undo':
      tone(o, t, 900, { type: 'sine', decay: 0.2, peak: 0.12, slideTo: 300 });
      noise(o, t, { filter: 'bandpass', freq: 3000, freqTo: 600, q: 2, decay: 0.2, peak: 0.08 });
      break;
    case 'door':
      noise(o, t, { filter: 'lowpass', freq: 300, freqTo: 120, attack: 0.08, decay: 0.9, peak: 0.35 });
      tone(o, t, 55, { type: 'sawtooth', attack: 0.1, decay: 0.8, peak: 0.08, cutoff: 300 });
      tone(o, t + 0.7, 80, { type: 'sine', decay: 0.4, peak: 0.3, slideTo: 40 });
      break;
    case 'levelup':
      [523, 659, 784, 1047, 1319].forEach((f, i) => tone(o, t + i * 0.07, f, { type: 'triangle', decay: 0.45, peak: 0.1 }));
      noise(o, t + 0.3, { filter: 'highpass', freq: 7000, decay: 0.5, peak: 0.06 });
      break;
    // ---------------- movement
    case 'step':
      noise(o, t, { filter: 'lowpass', freq: vary(380, 0.15), decay: 0.07, peak: 0.16 });
      break;
    case 'stomp':
      tone(o, t, vary(70), { type: 'sine', decay: 0.22, peak: 0.45, slideTo: 35 });
      noise(o, t, { filter: 'lowpass', freq: 260, decay: 0.15, peak: 0.35 });
      break;
    case 'wings':
      noise(o, t, { filter: 'bandpass', freq: vary(900, 0.2), freqTo: 400, q: 1.5, attack: 0.03, decay: 0.12, peak: 0.18 });
      break;
    // ---------------- attacks
    case 'slash':
      noise(o, t, { filter: 'bandpass', freq: vary(5000, 0.1), freqTo: 1400, q: 1.2, decay: 0.16, peak: 0.45 });
      break;
    case 'smash':
      noise(o, t, { filter: 'lowpass', freq: 900, freqTo: 120, decay: 0.3, peak: 0.6 });
      tone(o, t, 110, { type: 'sine', decay: 0.25, peak: 0.5, slideTo: 45 });
      break;
    case 'hit':
      noise(o, t, { filter: 'lowpass', freq: vary(1600, 0.15), decay: 0.08, peak: 0.35 });
      tone(o, t, vary(160), { type: 'sine', decay: 0.12, peak: 0.35, slideTo: 70 });
      break;
    case 'heavy':
      noise(o, t, { filter: 'lowpass', freq: 1200, freqTo: 100, decay: 0.35, peak: 0.6 });
      tone(o, t, 90, { type: 'sine', decay: 0.4, peak: 0.6, slideTo: 35 });
      break;
    case 'backstab':
      noise(o, t, { filter: 'highpass', freq: 4000, decay: 0.06, peak: 0.4 });
      tone(o, t + 0.02, 1400, { type: 'sawtooth', decay: 0.18, peak: 0.08, slideTo: 300, cutoff: 3000 });
      tone(o, t + 0.05, 220, { type: 'sine', decay: 0.25, peak: 0.35, slideTo: 60 });
      break;
    case 'whoosh':
      noise(o, t, { filter: 'bandpass', freq: 600, freqTo: 3200, q: 2, attack: 0.04, decay: 0.16, peak: 0.25 });
      break;
    // ---------------- schools
    case 'fire':
      noise(o, t, { filter: 'lowpass', freq: 2400, freqTo: 300, attack: 0.02, decay: 0.45, peak: 0.5 });
      tone(o, t, 70, { type: 'sawtooth', decay: 0.3, peak: 0.12, slideTo: 40, cutoff: 600 });
      break;
    case 'frost':
      [1568, 2093, 2637].forEach((f, i) => tone(o, t + i * 0.04, vary(f, 0.02), { type: 'sine', decay: 0.35, peak: 0.1 }));
      noise(o, t, { filter: 'highpass', freq: 6000, decay: 0.25, peak: 0.12 });
      break;
    case 'lightning':
      for (let i = 0; i < 4; i++) noise(o, t + i * 0.035, { filter: 'highpass', freq: 2500, decay: 0.05, peak: 0.4 });
      tone(o, t, 60, { type: 'square', decay: 0.2, peak: 0.12, cutoff: 800 });
      break;
    case 'holy':
      [523, 659, 784, 1047].forEach((f, i) => tone(o, t + i * 0.05, f, { type: 'triangle', decay: 0.5, peak: 0.1 }));
      break;
    case 'heal':
      [440, 554, 659, 880].forEach((f, i) => tone(o, t + i * 0.06, f, { type: 'sine', decay: 0.35, peak: 0.12 }));
      break;
    case 'shield':
      tone(o, t, 1320, { type: 'triangle', decay: 0.4, peak: 0.15 });
      tone(o, t, 1980, { type: 'sine', decay: 0.25, peak: 0.07 });
      break;
    case 'shadow':
      tone(o, t, 220, { type: 'sawtooth', attack: 0.03, decay: 0.3, peak: 0.12, slideTo: 90, cutoff: 1200 });
      noise(o, t, { filter: 'bandpass', freq: 800, freqTo: 300, q: 4, decay: 0.3, peak: 0.25 });
      break;
    case 'arcane':
      tone(o, t, 660, { type: 'sine', attack: 0.02, decay: 0.3, peak: 0.14, slideTo: 1320 });
      tone(o, t + 0.05, 990, { type: 'triangle', decay: 0.25, peak: 0.08 });
      break;
    case 'poison':
      for (let i = 0; i < 3; i++) tone(o, t + i * 0.06, vary(300 + i * 80, 0.1), { type: 'sine', decay: 0.08, peak: 0.1, slideTo: 500 });
      break;
    // ---------------- statuses
    case 'status':
      tone(o, t, 520, { type: 'square', decay: 0.08, peak: 0.05, cutoff: 2000 });
      tone(o, t + 0.07, 390, { type: 'square', decay: 0.1, peak: 0.05, cutoff: 2000 });
      break;
    case 'burn':
      noise(o, t, { filter: 'bandpass', freq: 1800, freqTo: 600, q: 0.8, attack: 0.02, decay: 0.3, peak: 0.25 });
      break;
    case 'freeze':
      tone(o, t, 2400, { type: 'sine', decay: 0.4, peak: 0.08, slideTo: 1800 });
      noise(o, t, { filter: 'highpass', freq: 5000, decay: 0.3, peak: 0.15 });
      break;
    case 'stun':
      [1175, 1568, 1175, 1568].forEach((f, i) => tone(o, t + i * 0.07, f, { type: 'triangle', decay: 0.07, peak: 0.07 }));
      break;
    case 'bleed':
      tone(o, t, 300, { type: 'sine', decay: 0.15, peak: 0.12, slideTo: 150 });
      tone(o, t + 0.1, 260, { type: 'sine', decay: 0.12, peak: 0.08, slideTo: 140 });
      break;
    case 'buff':
      tone(o, t, 440, { type: 'triangle', decay: 0.25, peak: 0.1, slideTo: 880 });
      tone(o, t + 0.08, 660, { type: 'sine', decay: 0.3, peak: 0.08 });
      break;
    case 'curse':
      tone(o, t, 330, { type: 'sawtooth', decay: 0.35, peak: 0.07, slideTo: 165, cutoff: 1500 });
      tone(o, t, 349, { type: 'sawtooth', decay: 0.35, peak: 0.06, slideTo: 175, cutoff: 1500 });
      break;
    // ---------------- creatures
    case 'roar':
      tone(o, t, 95, { type: 'sawtooth', attack: 0.05, decay: 0.6, peak: 0.16, slideTo: 60, cutoff: 700 });
      noise(o, t, { filter: 'bandpass', freq: 400, freqTo: 200, q: 1.5, attack: 0.05, decay: 0.6, peak: 0.3 });
      break;
    case 'growl':
      tone(o, t, vary(120, 0.15), { type: 'sawtooth', attack: 0.04, decay: 0.3, peak: 0.08, slideTo: 85, cutoff: 600 });
      noise(o, t, { filter: 'bandpass', freq: 350, q: 3, attack: 0.04, decay: 0.3, peak: 0.12 });
      break;
    case 'cackle':
      for (let i = 0; i < 3; i++) tone(o, t + i * 0.09, vary(520 - i * 40, 0.05), { type: 'square', decay: 0.07, peak: 0.05, cutoff: 1800 });
      break;
    case 'sizzle':
      noise(o, t, { filter: 'highpass', freq: 3000, attack: 0.01, decay: 0.35, peak: 0.2 });
      tone(o, t, 90, { type: 'sine', decay: 0.2, peak: 0.2, slideTo: 50 });
      break;
    case 'death':
      tone(o, t, 330, { type: 'sawtooth', attack: 0.01, decay: 0.55, peak: 0.14, slideTo: 55, cutoff: 1500 });
      noise(o, t, { filter: 'lowpass', freq: 800, freqTo: 100, decay: 0.5, peak: 0.25 });
      break;
    case 'summon':
      tone(o, t, 110, { type: 'sawtooth', attack: 0.15, decay: 0.5, peak: 0.12, slideTo: 220, cutoff: 1200 });
      tone(o, t, 116, { type: 'sawtooth', attack: 0.15, decay: 0.5, peak: 0.1, slideTo: 233, cutoff: 1200 });
      break;
    // ---------------- world
    case 'trap':
      tone(o, t, 1800, { type: 'square', decay: 0.03, peak: 0.12 });
      tone(o, t + 0.05, 1200, { type: 'square', decay: 0.04, peak: 0.1 });
      break;
    case 'bump':
      tone(o, t, 140, { type: 'sine', decay: 0.18, peak: 0.45, slideTo: 60 });
      noise(o, t, { filter: 'lowpass', freq: 500, decay: 0.12, peak: 0.4 });
      break;
    case 'blink':
      tone(o, t, 400, { type: 'sine', decay: 0.18, peak: 0.15, slideTo: 1600 });
      break;
    case 'pit':
      tone(o, t, 600, { type: 'triangle', attack: 0.02, decay: 1.1, peak: 0.2, slideTo: 40 });
      noise(o, t + 0.2, { filter: 'bandpass', freq: 400, freqTo: 80, q: 3, decay: 0.9, peak: 0.2 });
      break;
    case 'mana':
      tone(o, t, 1047, { type: 'sine', decay: 0.25, peak: 0.07 });
      tone(o, t + 0.06, 1568, { type: 'sine', decay: 0.3, peak: 0.05 });
      break;
    // ---------------- flow
    case 'turn':
      tone(o, t, 784, { type: 'triangle', decay: 0.18, peak: 0.1 });
      tone(o, t + 0.08, 1175, { type: 'triangle', decay: 0.25, peak: 0.08 });
      break;
    case 'round':
      tone(o, t, 98, { type: 'sine', attack: 0.01, decay: 1.4, peak: 0.35 });
      tone(o, t, 196, { type: 'triangle', attack: 0.01, decay: 1.0, peak: 0.12, detune: 8 });
      tone(o, t, 294, { type: 'sine', attack: 0.01, decay: 0.8, peak: 0.06 });
      break;
    case 'battle':
      [147, 220, 294].forEach((f, i) => tone(o, t + i * 0.12, f, { type: 'sawtooth', attack: 0.04, decay: 0.7, peak: 0.1, cutoff: 1800 }));
      noise(o, t, { filter: 'lowpass', freq: 300, decay: 0.6, peak: 0.4 });
      break;
    case 'victory':
      [392, 523, 659, 784].forEach((f, i) => tone(o, t + i * 0.12, f, { type: 'triangle', decay: 0.7, peak: 0.13 }));
      [523, 659, 784].forEach((f) => tone(o, t + 0.55, f, { type: 'sine', attack: 0.05, decay: 1.4, peak: 0.07 }));
      break;
    case 'defeat':
      [220, 208, 196, 147].forEach((f, i) => tone(o, t + i * 0.28, f, { type: 'sawtooth', attack: 0.05, decay: 0.8, peak: 0.1, cutoff: 1200 }));
      break;
  }
}

// ------------------------------------------------------------------ music

interface Song {
  /** Scale in Hz (8 notes). */
  scale: number[];
  /** Chords as scale-degree indexes; each lasts 16 steps. */
  progression: number[][];
  /** Seconds per step. */
  step: number;
  /** Arpeggio: chord-tone index per step (-1 = rest), cycled. */
  arp: number[];
  arpWave: OscillatorType;
  /** Slow lead melody: scale index per 4 steps (-1 = rest), cycled. */
  lead: number[];
  drums: 'none' | 'soft' | 'battle' | 'boss';
  /** Drone root (Hz). */
  root: number;
  bright: number;
}

const D_MINOR = [146.83, 164.81, 174.61, 196.0, 220.0, 233.08, 261.63, 293.66];
const A_DORIAN = [110.0, 123.47, 130.81, 146.83, 164.81, 185.0, 196.0, 220.0];
const E_PHRYGIAN = [164.81, 174.61, 196.0, 220.0, 246.94, 261.63, 293.66, 329.63];
const C_HARMONIC = [130.81, 146.83, 155.56, 174.61, 196.0, 207.65, 246.94, 261.63];

const SONGS: Record<MusicMood, Song> = {
  // Title screen: slow, wide and mournful.
  menu: {
    scale: D_MINOR,
    progression: [
      [0, 2, 4, 7],
      [5, 0, 2, 5],
      [3, 5, 0, 3],
      [4, 6, 1, 4],
    ],
    step: 0.46,
    arp: [0, -1, 2, -1, 1, -1, 3, -1],
    arpWave: 'triangle',
    lead: [4, -1, 3, 2, -1, 0, -1, -1, 5, -1, 4, 3, -1, 4, -1, -1],
    drums: 'none',
    root: 73.42,
    bright: 0.9,
  },
  // Deployment and drafting: gentle, a little hopeful.
  calm: {
    scale: A_DORIAN,
    progression: [
      [0, 2, 4, 7],
      [3, 5, 0, 3],
      [6, 1, 3, 6],
      [4, 6, 1, 4],
    ],
    step: 0.38,
    arp: [0, 2, 1, 3, 0, 2, 1, 3],
    arpWave: 'sine',
    lead: [-1, -1, 7, 6, -1, 4, -1, -1, -1, -1, 5, 4, -1, 2, -1, -1],
    drums: 'soft',
    root: 55,
    bright: 1.1,
  },
  // Regular fights: driving phrygian ostinato with a war drum.
  battle: {
    scale: E_PHRYGIAN,
    progression: [
      [0, 2, 4, 7],
      [1, 3, 5, 1],
      [0, 2, 4, 7],
      [6, 1, 3, 6],
    ],
    step: 0.17,
    arp: [0, 0, 2, 0, 1, 0, 3, 2, 0, 0, 2, 0, 1, 3, 2, 1],
    arpWave: 'sawtooth',
    lead: [4, -1, 5, 4, 2, -1, 1, 0, 4, -1, 5, 7, 6, -1, 5, -1],
    drums: 'battle',
    root: 82.41,
    bright: 1.3,
  },
  // Boss chambers: harmonic minor, heavy toms and dissonant stabs.
  boss: {
    scale: C_HARMONIC,
    progression: [
      [0, 2, 4, 7],
      [5, 0, 2, 5],
      [6, 1, 3, 6],
      [4, 6, 1, 4],
    ],
    step: 0.155,
    arp: [0, 2, 1, 2, 3, 2, 1, 2, 0, 2, 1, 2, 3, 1, 2, 3],
    arpWave: 'sawtooth',
    lead: [0, -1, 2, 1, -1, 6, 5, -1, 0, -1, 2, 3, 4, -1, 6, 7],
    drums: 'boss',
    root: 65.41,
    bright: 1.5,
  },
};

let musicStarted = false;
let mood: MusicMood = 'menu';
let pendingMood: MusicMood | null = null;
let schedulerId: number | null = null;
let nextNoteTime = 0;
let step = 0;
let droneOscs: OscillatorNode[] = [];
let droneFilter: BiquadFilterNode | null = null;

export function setMusicMood(next: MusicMood): void {
  if (next === mood && pendingMood === null) return;
  pendingMood = next;
}

export function getMusicMood(): MusicMood {
  return pendingMood ?? mood;
}

function retuneDrone(song: Song, t: number): void {
  const c = ctx!;
  const freqs = [song.root, song.root, song.root * 1.5];
  droneOscs.forEach((osc, i) => osc.frequency.setTargetAtTime(freqs[i], t, 1.2));
  droneFilter?.frequency.setTargetAtTime(380 * song.bright, c.currentTime, 1.5);
}

function startDrone(c: AudioContext, out: AudioNode, song: Song): void {
  droneFilter = c.createBiquadFilter();
  droneFilter.type = 'lowpass';
  droneFilter.frequency.value = 380 * song.bright;
  droneFilter.Q.value = 2;
  const lfo = c.createOscillator();
  lfo.frequency.value = 0.07;
  const lfoGain = c.createGain();
  lfoGain.gain.value = 160;
  lfo.connect(lfoGain).connect(droneFilter.frequency);
  lfo.start();
  const g = c.createGain();
  g.gain.value = 0.0001;
  g.gain.setTargetAtTime(0.18, c.currentTime, 2.5);
  droneFilter.connect(g).connect(out);
  const freqs = [song.root, song.root, song.root * 1.5];
  droneOscs = freqs.map((f, i) => {
    const osc = c.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.value = f;
    osc.detune.value = [-7, 7, 0][i];
    osc.connect(droneFilter!);
    osc.start();
    return osc;
  });
}

function kick(out: AudioNode, t: number, peak: number): void {
  tone(out, t, 85, { type: 'sine', decay: 0.28, peak, slideTo: 38 });
}
function snare(out: AudioNode, t: number, peak: number): void {
  noise(out, t, { filter: 'bandpass', freq: 1800, q: 0.7, decay: 0.14, peak });
  tone(out, t, 190, { type: 'triangle', decay: 0.08, peak: peak * 0.5 });
}
function hat(out: AudioNode, t: number, peak: number): void {
  noise(out, t, { filter: 'highpass', freq: 8000, decay: 0.03, peak });
}
function tom(out: AudioNode, t: number, f: number, peak: number): void {
  tone(out, t, f, { type: 'sine', decay: 0.3, peak, slideTo: f * 0.55 });
}

function scheduleMusic(): void {
  const c = ctx;
  if (!c || !musicBus) return;
  while (nextNoteTime < c.currentTime + 0.35) {
    // Switch tracks on a bar boundary so changes land musically.
    if (pendingMood && step % 16 === 0) {
      mood = pendingMood;
      pendingMood = null;
      step = 0;
      retuneDrone(SONGS[mood], nextNoteTime);
    }
    const song = SONGS[mood];
    const t = nextNoteTime;
    const bar = Math.floor(step / 16);
    const chord = song.progression[bar % song.progression.length];
    const out = musicBus;

    // Arpeggio
    const a = song.arp[step % song.arp.length];
    if (a >= 0) {
      const idx = chord[a % chord.length];
      const octave = song.drums === 'battle' || song.drums === 'boss' ? 1 : step % 8 >= 4 ? 2 : 1;
      tone(out, t, song.scale[idx] * octave, {
        type: song.arpWave,
        attack: 0.005,
        decay: song.step * (song.drums === 'none' ? 4 : 1.6),
        peak: (step % 4 === 0 ? 0.11 : 0.07) * (song.arpWave === 'sawtooth' ? 0.55 : 1),
        cutoff: song.arpWave === 'sawtooth' ? 900 * song.bright : undefined,
      });
    }

    // Lead melody every 4 steps, an octave up, soft and long.
    if (step % 4 === 0) {
      const li = song.lead[(step / 4) % song.lead.length];
      if (li >= 0) {
        tone(out, t, song.scale[li] * 2, { type: 'triangle', attack: 0.04, decay: song.step * 5, peak: 0.06, detune: 4 });
      }
    }

    // Pad swell on each chord change.
    if (step % 16 === 0) {
      for (const n of chord.slice(0, 3)) {
        tone(out, t, song.scale[n] / 2, { type: 'sine', attack: 1, decay: song.step * 15, peak: 0.05 });
      }
      if (song.drums === 'boss') {
        // Dissonant brass stab.
        tone(out, t, song.scale[chord[0]], { type: 'sawtooth', attack: 0.02, decay: 0.6, peak: 0.08, cutoff: 1400 });
        tone(out, t, song.scale[chord[0]] * 1.06, { type: 'sawtooth', attack: 0.02, decay: 0.6, peak: 0.06, cutoff: 1400 });
      }
    }

    // Drums
    const s16 = step % 16;
    switch (song.drums) {
      case 'soft':
        if (s16 % 8 === 0) kick(out, t, 0.18);
        if (s16 % 2 === 1) hat(out, t, 0.025);
        break;
      case 'battle':
        if (s16 === 0 || s16 === 6 || s16 === 8 || s16 === 11) kick(out, t, 0.32);
        if (s16 === 4 || s16 === 12) snare(out, t, 0.16);
        if (s16 % 2 === 0) hat(out, t, 0.04);
        break;
      case 'boss':
        if (s16 % 4 === 0) kick(out, t, 0.38);
        if (s16 === 4 || s16 === 12) snare(out, t, 0.2);
        if (s16 === 14) tom(out, t, 140, 0.25);
        if (s16 === 15) tom(out, t, 100, 0.25);
        hat(out, t, s16 % 2 === 0 ? 0.05 : 0.02);
        break;
      default:
        if (s16 === 0 && bar % 2 === 0) tom(out, t, 60, 0.12);
        break;
    }

    nextNoteTime += song.step;
    step++;
  }
}

/** Start the background loop (idempotent). Must follow a user gesture to be audible. */
export function startMusic(): void {
  const c = ensureContext();
  if (!c || !musicBus || musicStarted || !settings.music) return;
  musicStarted = true;
  if (pendingMood) {
    mood = pendingMood;
    pendingMood = null;
  }
  startDrone(c, musicBus, SONGS[mood]);
  nextNoteTime = c.currentTime + 0.3;
  schedulerId = window.setInterval(scheduleMusic, 100);
}

export function isMusicRunning(): boolean {
  return schedulerId !== null;
}
