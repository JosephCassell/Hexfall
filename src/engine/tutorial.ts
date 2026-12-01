/**
 * Tutorial fight: a fixed, hand-built arena so the guided steps always describe what's on the board.
 *
 * A Mage and a Guardian (adjacent in initiative, so they share a turn) face:
 * - two Risen Thralls flanking an oil barrel: one Fireball on the barrel teaches the environment;
 * - a sleeping (dormant), unkillable (immortal) Bone Brute on the lip of a pit: the only way to win
 *   is a Shield Bash that knocks it in;
 * - a weakened Spellbane Slayer further back: it shrugs off the Mage's Entangle but not the Guardian's
 *   Shield Bash, teaching magical vs physical damage (it acts after both heroes, so their shared turn stays whole).
 * Pure helpers over CombatState, like the rest of the engine.
 */

import { initiativeOrder, makeEnemyUnit, makeHeroUnit } from './combat';
import { BOARD_RADIUS } from './data/constants';
import { hex, hexDistance, hexesInRange, hexKey, ORIGIN, type Hex } from './hex';
import { createParty } from './run';
import { facingToward } from './state';
import type { CombatState, HeroRunState, Terrain, Tile } from './types';

export const TUTORIAL_BARREL = hex(-1, -1);
/** Where the Bone Brute dozes, at the edge of the pit. */
export const TUTORIAL_BRUTE = hex(2, 0);
/**
 * The pit wraps the Brute on four sides (behind and both flanks), leaving only the two hexes in front open:
 * wherever the Guardian stands beside it, a Shield Bash knocks it into a pit, never off to the side.
 */
const PITS = [hex(2, -1), hex(3, -1), hex(3, -2), hex(1, 0), hex(3, 0)];
const isPitHex = (h: Hex) => PITS.some((p) => p.q === h.q && p.r === h.r);
/** Hexes from which a Shield Bash knocks the Brute straight into a pit (the pit hex mirrored through the Brute). */
export const TUTORIAL_PUSH_SPOTS: Hex[] = PITS.filter((p) => hexDistance(p, TUTORIAL_BRUTE) === 1)
  .map((p) => hex(2 * TUTORIAL_BRUTE.q - p.q, 2 * TUTORIAL_BRUTE.r - p.r))
  .filter((h) => !isPitHex(h));
const PILLARS = [hex(-3, 1)];
/** Mage first, then Guardian; inside the deploy zone (bottom two rows), the Mage out of Fireball range of the barrel. */
const HERO_SPAWNS = [hex(-3, 4), hex(1, 3)];
const THRALLS = [hex(-1, -2), hex(-2, -1)];
/**
 * Near the pit, so on its way to the Mage it ends up within the Guardian's reach; one hex left of the pit's
 * edge, so its round-1 move doesn't stop beside a pit (a Shield Bash would drop it in and skip the lesson).
 */
const SPELLBANE = hex(2, -3);
const SPELLBANE_HP = 15;
/** Enough Mana for one Fireball on turn 1 (a fresh Mage starts empty and gains 1 per turn). */
const MAGE_START_MANA = 2;
/**
 * Guardian move range (3 normally): enough to reach a push spot from any deploy hex in one move
 * (the far corner, (-4, 4), is exactly 5 from (1, 1)), so the pit lesson works wherever it's placed.
 */
const GUARDIAN_MP = 5;

/** The tutorial party: Mage first, then Guardian. */
export function tutorialParty(seed = 1): HeroRunState[] {
  return createParty(['mage', 'guardian'], { rng: seed });
}

export function createTutorialCombat(party: HeroRunState[], seed = 1): CombatState {
  const radius = BOARD_RADIUS;
  const tiles: Record<string, Tile> = {};
  const put = (h: Hex, terrain: Terrain) => (tiles[hexKey(h)] = { hex: h, terrain });
  for (const h of hexesInRange(ORIGIN, radius)) put(h, 'floor');
  for (const p of PILLARS) put(p, 'pillar');
  for (const p of PITS) put(p, 'pit');
  put(TUTORIAL_BARREL, 'barrel');
  const s: CombatState = {
    room: 1,
    radius,
    tiles,
    edges: {},
    units: [],
    traps: [],
    phase: 'DEPLOY',
    turn: 0,
    order: [],
    activeIndex: -1,
    group: [],
    groupEnd: -1,
    undo: [],
    rng: seed,
    seed,
    nextId: 1,
    scaling: { hp: 1, dmg: 1 },
    theme: 'standard',
    sureHits: true,
  };
  party.forEach((h, i) => {
    const u = makeHeroUnit(h, HERO_SPAWNS[i]);
    if (u.maxMana > 0) u.mana = Math.min(u.maxMana, Math.max(u.mana, MAGE_START_MANA));
    // Each turn refills MP from maxMp, so this holds for the whole fight.
    if (u.defId === 'guardian') {
      u.maxMp = GUARDIAN_MP;
      u.mp = GUARDIAN_MP;
    }
    s.units.push(u);
  });
  for (const pos of THRALLS) s.units.push(makeEnemyUnit(s, 'thrall', pos));
  const brute = makeEnemyUnit(s, 'brute', TUTORIAL_BRUTE);
  brute.dormant = true;
  brute.immortal = true;
  s.units.push(brute);
  const slayer = makeEnemyUnit(s, 'spellbane', SPELLBANE);
  slayer.maxHp = SPELLBANE_HP;
  slayer.hp = SPELLBANE_HP;
  // Its real initiative (3) would split the Mage and Guardian's shared turn.
  slayer.initiative = 1;
  // Where it stops depends on where the player put both heroes, and it can end beside a pit; the pit edge
  // holds it like a wall so a Shield Bash can't drop it in and skip the Uproot lesson.
  slayer.noFall = true;
  s.units.push(slayer);
  // Everyone starts facing the middle of the board.
  for (const u of s.units) u.facing = facingToward(u.pos, ORIGIN, u.team === 'hero' ? 1 : 4);
  s.order = initiativeOrder(s.units);
  return s;
}
