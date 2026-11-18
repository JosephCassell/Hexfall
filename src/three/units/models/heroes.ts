/** Hero model registry: one detailed procedural model per class, built once and cloned per unit. */

import { getHeroClass } from '../../../engine/data/heroes';
import type { HeroClassId } from '../../../engine/types';
import { fromTemplate, type ModelSpec } from './kit';
import { archer } from './heroes/archer';
import { cleric } from './heroes/cleric';
import { guardian } from './heroes/guardian';
import { mage } from './heroes/mage';
import { rogue } from './heroes/rogue';
import type { UnitModel } from './types';

const BUILDERS: Record<HeroClassId, (color: string, accent: string) => ModelSpec> = { guardian, archer, mage, rogue, cleric };

export function buildHeroModel(classId: HeroClassId): UnitModel {
  const cls = getHeroClass(classId);
  return fromTemplate(`hero:${classId}`, () => BUILDERS[classId](cls.color, cls.accent));
}
