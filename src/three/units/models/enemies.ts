/** Enemy model registry: one detailed procedural model per enemy type, built once and cloned per unit. */

import { getEnemy } from '../../../engine/data/enemies';
import { fromTemplate, type ModelSpec } from './kit';
import { acolyte } from './enemies/acolyte';
import { bloater } from './enemies/bloater';
import { brute } from './enemies/brute';
import { colossus } from './enemies/colossus';
import { ghoul } from './enemies/ghoul';
import { hexCaster } from './enemies/hexCaster';
import { lich } from './enemies/lich';
import { necromancer } from './enemies/necromancer';
import { phylactery } from './enemies/phylactery';
import { shade } from './enemies/shade';
import { shieldbearer } from './enemies/shieldbearer';
import { skeletonArcher } from './enemies/skeletonArcher';
import { thrall } from './enemies/thrall';
import { vampire } from './enemies/vampire';
import { zombie } from './enemies/zombie';
import { golem } from './enemies/golem';
import { nullWight } from './enemies/nullWight';
import { spellbane } from './enemies/spellbane';
import { banshee } from './enemies/banshee';
import { wisp } from './enemies/wisp';
import { cyclops } from './enemies/cyclops';
import { dreadCenturion } from './enemies/dreadCenturion';
import { pyreExecutioner } from './enemies/pyreExecutioner';
import { chainbinder } from './enemies/chainbinder';
import { gloomstalker } from './enemies/gloomstalker';
import { plagueCauldron } from './enemies/plagueCauldron';
import { obsidianSentinel } from './enemies/obsidianSentinel';
import { lootCarrier } from './enemies/lootCarrier';
import { cursedTotem } from './enemies/cursedTotem';
import { cryptWeaver } from './enemies/cryptWeaver';
import { ashenHierophant } from './enemies/ashenHierophant';
import { boneMonarch } from './enemies/boneMonarch';
import { fallenSeraph } from './enemies/fallenSeraph';
import { blightHound } from './enemies/blightHound';
import { bonePikeman } from './enemies/bonePikeman';
import { ashInitiate } from './enemies/ashInitiate';
import { tombWarden } from './enemies/tombWarden';
import { ossuaryButcher } from './enemies/ossuaryButcher';
import { drownedTemplar } from './enemies/drownedTemplar';
import { sanguinePriest } from './enemies/sanguinePriest';
import { siegeArbalest } from './enemies/siegeArbalest';
import { lanternWraith } from './enemies/lanternWraith';
import { crimsonMatriarch } from './enemies/crimsonMatriarch';
import { drownedLeviathan } from './enemies/drownedLeviathan';
import { voidVanguard } from './enemies/voidVanguard';
import { riftStalker } from './enemies/riftStalker';
import { starshardArcher } from './enemies/starshardArcher';
import { abyssalEvoker } from './enemies/abyssalEvoker';
import { nullAutomaton } from './enemies/nullAutomaton';
import { essenceDevourer } from './enemies/essenceDevourer';
import { eclipsedZealot } from './enemies/eclipsedZealot';
import { shatteredCantor } from './enemies/shatteredCantor';
import { riftbreakerHulk } from './enemies/riftbreakerHulk';
import { mirrorSentinel } from './enemies/mirrorSentinel';
import { voidDreadnought } from './enemies/voidDreadnought';
import { riftInquisitor } from './enemies/riftInquisitor';
import { abyssalChoirister } from './enemies/abyssalChoirister';
import { starWeaver } from './enemies/starWeaver';
import { oblivionKnight } from './enemies/oblivionKnight';
import { architectOfRuin } from './enemies/architectOfRuin';
import { abyssalMaw } from './enemies/abyssalMaw';
import type { UnitModel } from './types';

const BUILDERS: Record<string, (color: string) => ModelSpec> = {
  thrall,
  ghoul,
  skeleton_archer: skeletonArcher,
  shade,
  brute,
  hex_caster: hexCaster,
  necromancer,
  zombie,
  vampire,
  bloater,
  shieldbearer,
  acolyte,
  phylactery,
  colossus,
  lich,
  golem,
  null_wight: nullWight,
  spellbane,
  banshee,
  wisp,
  cyclops,
  dread_centurion: dreadCenturion,
  pyre_executioner: pyreExecutioner,
  chainbinder,
  gloomstalker,
  plague_cauldron: plagueCauldron,
  obsidian_sentinel: obsidianSentinel,
  loot_carrier: lootCarrier,
  cursed_totem: cursedTotem,
  crypt_weaver: cryptWeaver,
  ashen_hierophant: ashenHierophant,
  bone_monarch: boneMonarch,
  fallen_seraph: fallenSeraph,
  blight_hound: blightHound,
  bone_pikeman: bonePikeman,
  ash_initiate: ashInitiate,
  tomb_warden: tombWarden,
  ossuary_butcher: ossuaryButcher,
  drowned_templar: drownedTemplar,
  sanguine_priest: sanguinePriest,
  siege_arbalest: siegeArbalest,
  lantern_wraith: lanternWraith,
  crimson_matriarch: crimsonMatriarch,
  drowned_leviathan: drownedLeviathan,
  void_vanguard: voidVanguard,
  rift_stalker: riftStalker,
  starshard_archer: starshardArcher,
  abyssal_evoker: abyssalEvoker,
  null_automaton: nullAutomaton,
  essence_devourer: essenceDevourer,
  eclipsed_zealot: eclipsedZealot,
  shattered_cantor: shatteredCantor,
  riftbreaker_hulk: riftbreakerHulk,
  mirror_sentinel: mirrorSentinel,
  void_dreadnought: voidDreadnought,
  rift_inquisitor: riftInquisitor,
  abyssal_choirister: abyssalChoirister,
  star_weaver: starWeaver,
  oblivion_knight: oblivionKnight,
  architect_of_ruin: architectOfRuin,
  abyssal_maw: abyssalMaw,
};

/** Enemy ids with a dedicated model (anything else falls back to the thrall). */
export const ENEMY_MODEL_IDS = Object.keys(BUILDERS);

export function buildEnemyModel(enemyId: string): UnitModel {
  const def = getEnemy(enemyId);
  const build = BUILDERS[enemyId] ?? thrall;
  return fromTemplate(`enemy:${enemyId}`, () => build(def.color));
}
