import { getEnemy } from '../../engine/data/enemies';
import { getHeroClass, isHeroClassId } from '../../engine/data/heroes';
import { EnemyArt } from '../art/EnemyArt';
import { HeroArt } from '../art/HeroArt';

interface Props {
  defId: string;
  size?: number;
  dim?: boolean;
  animated?: boolean;
}

/** HTML-embeddable token portrait (ring + art). */
export function Portrait({ defId, size = 48, dim = false, animated = true }: Props) {
  const hero = isHeroClassId(defId);
  const color = hero ? getHeroClass(defId).color : getEnemy(defId).color;
  return (
    <svg width={size} height={size} viewBox="-30 -30 60 60" className={dim ? 'opacity-40 grayscale' : undefined} aria-hidden>
      <circle r="28" fill="url(#tokenBase)" stroke={color} strokeWidth="2" />
      <circle r="24.5" fill="none" stroke={color} strokeWidth="0.6" opacity="0.4" />
      <g className={animated ? 'anim-bob' : undefined}>{hero ? <HeroArt classId={defId} /> : <EnemyArt defId={defId} />}</g>
    </svg>
  );
}
