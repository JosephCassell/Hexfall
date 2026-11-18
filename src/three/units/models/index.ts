import { isHeroClassId } from '../../../engine/data/heroes';
import { buildEnemyModel } from './enemies';
import { buildHeroModel } from './heroes';
import type { UnitModel } from './types';

export type { UnitModel } from './types';
export { buildEnemyModel, ENEMY_MODEL_IDS } from './enemies';
export { buildHeroModel } from './heroes';

/** The model for any unit definition id (hero class or enemy id). */
export function buildUnitModel(defId: string): UnitModel {
  return isHeroClassId(defId) ? buildHeroModel(defId) : buildEnemyModel(defId);
}
