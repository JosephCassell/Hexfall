import {
  BASTION_ARMOR,
  BASTION_END_SHIELD,
  BASTION_EXIT_AP,
  BASTION_EXIT_MP,
  SENTINEL_END_GUARD,
  SENTINEL_EXIT_FREE_MOVES,
  VANGUARD_EXIT_HEAL,
  VANGUARD_EXIT_TAUNT_DURATION,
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
    summary: `Auto-Guard +${SENTINEL_END_GUARD} at turn end · Leave: +${SENTINEL_EXIT_FREE_MOVES} free move`,
    description: `Balanced frontline stance. Ending your turn in Sentinel automatically grants +${SENTINEL_END_GUARD} Guard reaction. Shifting out of Sentinel grants +${SENTINEL_EXIT_FREE_MOVES} free move (0 AP) this turn.`,
  },
  bastion: {
    id: 'bastion',
    name: 'Bastion',
    color: '#2dd4bf',
    icon: 'shield',
    short: 'BAS',
    summary: `+${BASTION_ARMOR} Armor, +${BASTION_END_SHIELD} Shield on turn end · -25% Attack dmg · Leave: +${BASTION_EXIT_AP} AP & +${BASTION_EXIT_MP} MP`,
    description: `Defensive brace: +${BASTION_ARMOR} Armor while in Bastion and +${BASTION_END_SHIELD} Shield at the end of your turn, but attacks deal 25% less damage. Shifting out of Bastion grants +${BASTION_EXIT_AP} AP and +${BASTION_EXIT_MP} MP.`,
  },
  vanguard: {
    id: 'vanguard',
    name: 'Vanguard',
    color: '#f97316',
    icon: 'sword',
    short: 'VAN',
    summary: `+50% Attack dmg & +${VANGUARD_PUSH_BONUS} Push · Take +50% dmg & half Shield · Leave: Heal ${VANGUARD_EXIT_HEAL} & Taunt adjacent`,
    description: `Aggressive wrath: attacks deal +50% damage and pushes knock foes +${VANGUARD_PUSH_BONUS} extra hex, but you take +50% damage and Shield gained is halved. Shifting out of Vanguard heals ${VANGUARD_EXIT_HEAL} HP and Taunts adjacent foes (${VANGUARD_EXIT_TAUNT_DURATION} turn).`,
  },
};

export const STANCE_ORDER: StanceId[] = ['sentinel', 'bastion', 'vanguard'];

export function getStance(id: StanceId): StanceDef {
  return STANCES[id];
}
