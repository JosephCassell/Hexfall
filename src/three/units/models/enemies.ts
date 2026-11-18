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
};

/** Enemy ids with a dedicated model (anything else falls back to the thrall). */
export const ENEMY_MODEL_IDS = Object.keys(BUILDERS);

export function buildEnemyModel(enemyId: string): UnitModel {
  const def = getEnemy(enemyId);
  const build = BUILDERS[enemyId] ?? thrall;
  return fromTemplate(`enemy:${enemyId}`, () => build(def.color));
}
