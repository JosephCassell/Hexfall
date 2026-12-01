import {
  BASTION_ARMOR,
  BASTION_END_SHIELD,
  BASTION_EXIT_AP,
  BASTION_EXIT_MP,
  SENTINEL_END_GUARD,
  VANGUARD_PUSH_BONUS,
} from './constants';
import type { IconId, StanceId } from '../types';

export interface StanceDef {
  id: StanceId;
  name: string;
  color: string;
  icon: IconId;
  short: string;
  summary: string;
  description: string;
}

export const STANCES: Record<StanceId, StanceDef> = {
  sentinel: {
    id: 'sentinel',
    name: 'Sentinel',
    color: '#93c5fd',
    icon: 'target',
    short: 'SEN',
    summary: `Auto-Guard +${SENTINEL_END_GUARD} at turn end`,
    description: `Balanced frontline stance. Ending your turn in Sentinel automatically grants +${SENTINEL_END_GUARD} Guard reaction.`,
  },
  bastion: {
    id: 'bastion',
    name: 'Bastion',
    color: '#2dd4bf',
    icon: 'shield',
    short: 'BAS',
    summary: `+${BASTION_ARMOR} Armor, +${BASTION_END_SHIELD} Shield on turn end · Leave: +${BASTION_EXIT_AP} AP & +${BASTION_EXIT_MP} MP`,
    description: `Defensive brace: +${BASTION_ARMOR} Armor while in Bastion and +${BASTION_END_SHIELD} Shield at the end of your turn. Shifting out of Bastion grants +${BASTION_EXIT_AP} AP and +${BASTION_EXIT_MP} MP.`,
  },
  vanguard: {
    id: 'vanguard',
    name: 'Vanguard',
    color: '#f97316',
    icon: 'sword',
    short: 'VAN',
    summary: `+50% Attack dmg & +${VANGUARD_PUSH_BONUS} Push · Take +50% dmg & half Shield`,
    description: `Aggressive wrath: attacks deal +50% damage and pushes knock foes +${VANGUARD_PUSH_BONUS} extra hex, but you take +50% damage and Shield gained is halved.`,
  },
};

export const STANCE_ORDER: StanceId[] = ['sentinel', 'bastion', 'vanguard'];

export function getStance(id: StanceId): StanceDef {
  return STANCES[id];
}
