/**
 * The guided first fight, one coach card at a time. A step ends when the player does what it asks
 * (`on`: an action reported by the store), when the game reaches a state (`until`), or, with neither,
 * when they press Next. Steps can be skipped, and Back re-reads earlier cards, so a missed card or
 * action never strands the player. Text uses **bold** for the words that match on-screen labels.
 */

import { hexEquals, hexKey, type Hex } from '../engine/hex';
import { activeUnit } from '../engine/state';
import { abilityAt, isValidTarget } from '../engine/targeting';
import type { CombatState, Unit } from '../engine/types';
import { TUTORIAL_BARREL, TUTORIAL_PUSH_SPOTS } from '../engine/tutorial';
import type { GameState, TutorialProgress } from '../store/gameStore';

/** Player actions (and their results) the store reports to the tutorial. */
export type TutorialEvent =
  | 'deploy'
  | 'facing'
  | 'move'
  | 'ability'
  | 'endTurn'
  | 'guard'
  | 'barrel'
  | 'pitKill'
  /** The Mage's spell hit the Spellbane Slayer. */
  | 'slayerMagic'
  /** The Guardian's ability hit the Spellbane Slayer. */
  | 'slayerPhysical';

/** UI regions a step can spotlight; matched by `data-tutorial` attributes. */
export type TutorialTarget = 'board' | 'end-turn' | 'turn-order' | 'action-bar' | 'intel';

export interface TutorialStep {
  id: string;
  title: string;
  /**
   * `{magic}` / `{physical}` / `{uproot}` / `{bump}` are replaced with the damage the Slayer took (see TutorialProgress.notes);
   * `{combo}` stands for nothing but needs an Uproot or bump to have happened. A paragraph whose number hasn't
   * happened is left out (e.g. no Uproot if the push was blocked before the Slayer moved).
   */
  body: string[];
  target?: TutorialTarget;
  /** Board hexes ringed in gold while the card shows. */
  hexes?: Hex[];
  on?: TutorialEvent[];
  until?: (s: GameState) => boolean;
  /** Shown instead of a Next button while the step waits on the game. */
  waiting?: string;
  /** No Skip link: the fight can't be won without doing this. */
  required?: boolean;
}

/** Deploy-phase steps stop waiting once the battle is underway (the player may skip ahead with Enter). */
const battleStarted = (s: GameState) => !!s.combat && s.combat.phase !== 'DEPLOY';

const heroTurn = (s: GameState) => {
  if (!s.combat || s.isAnimating) return false;
  if (s.combat.phase !== 'COMBAT') return true;
  return activeUnit(s.combat)?.team === 'hero';
};

const controlling = (classId: string) => (s: GameState) => {
  if (!s.combat || s.isAnimating || s.combat.phase !== 'COMBAT') return false;
  return activeUnit(s.combat)?.defId === classId;
};

export const TUTORIAL_STEPS: TutorialStep[] = [
  {
    id: 'welcome',
    title: 'Welcome to Hexfall',
    body: [
      'This short fight teaches the basics: deploying, moving, casting, using the battlefield and reading the turn order.',
      'Your Mage and Guardian face a few of the restless dead.',
    ],
  },
  {
    id: 'deploy',
    title: 'Place your party',
    body: [
      'Before every fight you deploy your heroes on the **violet hexes** in the bottom two rows. The enemy stays hidden until the battle starts.',
      'Click a hero to select it, then click a violet hex to move it there. Clicking another hero swaps them.',
    ],
    target: 'board',
    on: ['deploy'],
    until: battleStarted,
    waiting: 'Move a hero to another violet hex',
  },
  {
    id: 'facing',
    title: 'Face the fight',
    body: [
      'Every unit faces one way. A blow from **directly behind** is a **Backstab** and hits harder, for you and for them.',
      "Click one of the small arrows at the edge of the selected hero's hex to turn it. The enemy waits to the north.",
    ],
    target: 'board',
    on: ['facing'],
    until: battleStarted,
    waiting: 'Click an arrow around a hero',
  },
  {
    id: 'start',
    title: 'Start the battle',
    body: ['Press **Start Battle** in the top right corner (or Enter) when your party is ready.'],
    target: 'end-turn',
    until: battleStarted,
    waiting: 'Press Start Battle',
  },
  {
    id: 'initiative',
    title: 'Initiative',
    body: [
      'Everyone acts once per round in **initiative** order, shown here from left to right. Faster units go first.',
      'Your Mage and Guardian sit side by side, so they **share a turn**: act with either of them, in any order. The dead move after them.',
    ],
    target: 'turn-order',
  },
  {
    id: 'bar',
    title: 'Your turn',
    body: [
      'This bar belongs to the hero you are controlling. **AP** pays for abilities and moves; **Move** is how many hexes one move can cover.',
      'Mages also spend **Mana** on their big spells and gain 1 Mana each turn. Hover an ability to read exactly what it does.',
    ],
    target: 'action-bar',
  },
  {
    id: 'move',
    title: 'Move',
    body: [
      'The **cyan hexes** show where the Mage can go. Click one to move there; a move costs 1 AP.',
      'Head toward the barrel up ahead. The Mage\'s spells stay locked until the barrel is within Fireball\'s reach (4 hexes). Changed your mind? **Undo** (Z) takes a move back.',
    ],
    target: 'board',
    on: ['move'],
    waiting: 'Click a cyan hex',
  },
  {
    id: 'barrel',
    title: 'Use the battlefield',
    body: [
      'That **oil barrel** between the two Thralls explodes when fire touches it, hurting everything around it.',
      'Pick **Fireball** (press 2), hover the barrel to preview the blast, then click to cast. For now Fireball can only be aimed at the barrel. Out of reach? Move closer first.',
    ],
    target: 'board',
    hexes: [TUTORIAL_BARREL],
    on: ['barrel'],
    waiting: 'Fireball the barrel',
  },
  {
    id: 'switch',
    title: 'Next hero',
    body: [
      "Fireball used up the Mage's AP. Press **End Turn** to finish the Mage's part of the turn; the Guardian, who shares it, takes over.",
      'You can also switch heroes any time by clicking one, or with Tab.',
    ],
    target: 'end-turn',
    until: controlling('guardian'),
    waiting: 'Hand over to the Guardian',
  },
  {
    id: 'pit',
    title: 'Into the pit',
    body: [
      'The **Bone Brute** dozes at the edge of a pit, and it is far too tough to beat with blows. But anything pushed into a pit falls to its death.',
      '**Shield Bash** knocks a foe one hex straight away from the Guardian. Move to a **gold-ringed hex**, then Shield Bash (press 1) the Brute to knock it in.',
    ],
    target: 'board',
    hexes: TUTORIAL_PUSH_SPOTS,
    on: ['pitKill'],
    waiting: 'Knock the Brute into the pit',
    required: true,
  },
  {
    id: 'end',
    title: 'End the turn',
    body: [
      'When you are done, press **End Turn** (Enter).',
      '(note you will need to click **End Turn** for EACH hero to end their respective turns)'
    ],
    target: 'end-turn',
    on: ['endTurn'],
    waiting: 'End Turn',
  },
  {
    id: 'enemy',
    title: 'The enemy acts',
    body: [
      'The red frame means an enemy is moving. Afterwards, hover any enemy to see its **threat zone** in red: everywhere it can reach and strike next turn.',
    ],
    until: heroTurn,
    waiting: 'Watching the enemy',
  },
  {
    id: 'entangle',
    title: 'The Spellbane Slayer',
    body: [
      'One foe is left: the armoured **Spellbane Slayer**. Pick **Entangle** (press 1) and cast it on the Slayer to bind it in place.',
      'For now the Mage can only Entangle the Slayer. Out of reach? Move closer first.',
    ],
    target: 'board',
    on: ['slayerMagic'],
    waiting: 'Entangle the Slayer',
    required: true,
  },
  {
    id: 'resist',
    title: 'Barely a scratch',
    body: [
      'Entangle dealt just **{magic}** damage. The Slayer **resists 90% of magical damage**, and every magical hit makes its blade hit harder.',
      'Before you attack, click an enemy and read its strengths and weaknesses here. **Mages** and **Clerics** deal mostly **magical** damage; **Guardians**, **Archers** and **Rogues** deal mostly **physical** damage.',
    ],
    target: 'intel',
  },
  {
    id: 'physical',
    title: 'Try cold steel',
    body: [
      "Press **End Turn** to finish the Mage's part of the turn, then move the Guardian next to the Slayer and **Shield Bash** it.",
      'Watch how much more a physical blow does. Too far to reach this turn? Move closer and end the turn: Entangle keeps the Slayer Rooted, so it can\'t chase your Mage.',
    ],
    target: 'board',
    on: ['slayerPhysical'],
    waiting: 'Shield Bash the Slayer',
  },
  {
    id: 'difference',
    title: 'Pick the right hero',
    body: [
      'Shield Bash dealt **{physical}** damage, against **{magic}** from Entangle. Same foe, very different results. Match each enemy with the hero who can actually hurt it.',
      'It also took **{uproot}** extra damage: shoving a **Rooted** foe tears it free (**Uproot**), so Entangle set up the Guardian\'s blow.',
      'Slamming it into something it couldn\'t be pushed past dealt **{bump}** more.',
      '{combo}Hexfall is full of combos like that. Experiment and find them!',
    ],
  },
  {
    id: 'finish',
    title: 'Finish the fight',
    body: [
      'Defeat the Slayer to win. It carves through magic users, so keep the Guardian between it and your fragile Mage.',
    ],
    until: (s) => s.combat?.phase === 'VICTORY' || s.combat?.phase === 'DEFEAT',
    waiting: 'Defeat every enemy',
  },
];

export const TUTORIAL_DONE_KEY = 'hexfall.tutorialDone';

const stepIndex = (id: string) => TUTORIAL_STEPS.findIndex((st) => st.id === id);
const BARREL_STEP = stepIndex('barrel');
const ENTANGLE_STEP = stepIndex('entangle');

/** The tutorial's Spellbane Slayer, while it stands. */
export function tutorialSlayer(combat: CombatState | null): Unit | undefined {
  return combat?.units.find((u) => u.defId === 'spellbane' && u.alive);
}

interface CastLock {
  ability: string;
  target: Hex;
  /** Slot label for every other ability. */
  only: string;
  /** Click label for any other hex. */
  aim: string;
}

/**
 * Lessons that hinge on one spell lock the Mage to it, so a misclick can't waste the turn:
 * until the barrel goes up (or its step is skipped) only Fireball at the barrel; on the Slayer step
 * only Entangle at the Slayer. Null when the Mage may cast freely.
 */
function castLock(t: TutorialProgress | null, combat: CombatState | null, unit: Unit | undefined): CastLock | null {
  if (!t || !combat || !unit || unit.defId !== 'mage') return null;
  if (t.furthest <= BARREL_STEP && combat.tiles[hexKey(TUTORIAL_BARREL)]?.terrain === 'barrel') {
    return { ability: 'm_fireball', target: TUTORIAL_BARREL, only: 'Fireball only', aim: 'Aim at barrel' };
  }
  const slayer = tutorialSlayer(combat);
  if (t.furthest === ENTANGLE_STEP && slayer) {
    return { ability: 'm_entangle', target: slayer.pos, only: 'Entangle only', aim: 'Aim at Slayer' };
  }
  return null;
}

/** The one hex the Mage may target right now, or null when it's free to cast. */
export function tutorialCastOnly(t: TutorialProgress | null, combat: CombatState | null, unit: Unit | undefined): Hex | null {
  return castLock(t, combat, unit)?.target ?? null;
}

/**
 * Abilities that stay locked for the whole tutorial. Bulwark swaps the Guardian into Bastion stance,
 * a mechanic the lessons don't cover (and its shields blur the damage lessons).
 */
const TUTORIAL_BANNED = ['g_bulwark'];

/** Why the tutorial won't let `unit` pick ability `index` (or cast it at `target`), as a short slot label, or null if it may. */
export function tutorialCastIssue(
  t: TutorialProgress | null,
  combat: CombatState | null,
  unit: Unit,
  index: number,
  target?: Hex,
): string | null {
  const entry = abilityAt(unit, index);
  if (t && entry && TUTORIAL_BANNED.includes(entry.inst.id)) return 'Locked';
  const lock = castLock(t, combat, unit);
  if (!lock || !combat || !entry) return null;
  if (entry.inst.id !== lock.ability) return lock.only;
  if (!isValidTarget(combat, unit, entry.def, lock.target)) return 'Get in range';
  if (target && !hexEquals(target, lock.target)) return lock.aim;
  return null;
}
