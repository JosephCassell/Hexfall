/* Headless engine smoke test: a greedy auto-player plays full runs. */
import {
  createCombat,
  endHeroTurn,
  startBattle,
  heroMoveOptions,
  moveUnit,
  previewAbility,
  useAbility,
  validTargets,
} from '../src/engine/combat';
import { getAbility } from '../src/engine/data/abilities';
import { FINAL_ROOM } from '../src/engine/data/constants';
import { hexDistance, keyToHex } from '../src/engine/hex';
import { random } from '../src/engine/rng';
import {
  applyDraftChoice,
  createParty,
  generateDraftOffers,
  isKitFull,
  recoverParty,
  syncPartyFromCombat,
} from '../src/engine/run';
import { activeUnit, getUnit, livingUnits } from '../src/engine/state';
import type { CombatState, HeroClassId } from '../src/engine/types';

function bestCast(s: CombatState, heroId: string) {
  const hero = getUnit(s, heroId);
  if (!hero) return null;
  let best: { index: number; target: { q: number; r: number }; score: number } | null = null;
  hero.abilities.forEach((inst, index) => {
    const def = getAbility(inst.id);
    for (const t of validTargets(s, hero, def)) {
      const p = previewAbility(s, heroId, index, t);
      if (!p.valid) continue;
      let score = 0;
      for (const [id, o] of Object.entries(p.outcomes)) {
        const u = getUnit(s, id);
        if (!u) continue;
        if (u.team === 'enemy') score += o.damage + o.absorbed + (o.killed ? 8 : 0) + o.statuses.length * 2;
        else score += o.heal * 0.8 + o.shield * 0.5 - o.damage * 2;
      }
      if (p.trapAt) score += 2;
      if (score > 0 && (!best || score > best.score)) best = { index, target: t, score };
    }
  });
  return best;
}

function playHero(s: CombatState, heroId: string, events: { n: number }): CombatState {
  for (let guard = 0; guard < 8; guard++) {
    const cast = bestCast(s, heroId);
    if (cast) {
      const r = useAbility(s, heroId, cast.index, cast.target);
      if (!r.ok) throw new Error(`cast failed: ${r.error}`);
      events.n += r.events.length;
      s = r.state;
      if (activeUnit(s)?.id !== heroId) return s;
      continue;
    }
    const hero = getUnit(s, heroId);
    if (!hero || !hero.alive) return s;
    const { destinations } = heroMoveOptions(s, heroId);
    if (destinations.size === 0) return s;
    const enemies = livingUnits(s, 'enemy');
    let bestKey: string | null = null;
    let bestD = Math.min(...enemies.map((e) => hexDistance(e.pos, hero.pos)));
    for (const k of destinations) {
      const h = keyToHex(k);
      const d = Math.min(...enemies.map((e) => hexDistance(e.pos, h)));
      if (d < bestD) {
        bestD = d;
        bestKey = k;
      }
    }
    if (!bestKey) return s;
    const r = moveUnit(s, heroId, keyToHex(bestKey));
    if (!r.ok) throw new Error(`move failed: ${r.error}`);
    events.n += r.events.length;
    s = r.state;
    if (activeUnit(s)?.id !== heroId) return s;
  }
  return s;
}

function playRun(seed: number, classes: HeroClassId[]) {
  const rng = { rng: seed };
  let party = createParty(classes, rng);
  const events = { n: 0 };
  for (let room = 1; room <= FINAL_ROOM; room++) {
    let s = createCombat(party, room, Math.floor(random(rng) * 2 ** 31));
    const t0 = Date.now();
    s = startBattle(s).state;
    let heroTurns = 0;
    while (s.phase === 'COMBAT' && s.turn <= 40) {
      const hero = activeUnit(s);
      if (!hero || hero.team !== 'hero') throw new Error('expected a hero to be active');
      s = playHero(s, hero.id, events);
      if (s.phase !== 'COMBAT') break;
      if (activeUnit(s)?.id === hero.id) {
        const r = endHeroTurn(s);
        if (!r.ok) throw new Error(`end turn failed: ${r.error}`);
        events.n += r.events.length;
        s = r.state;
      }
      heroTurns++;
    }
    const turns = s.turn;
    const ms = Date.now() - t0;
    party = syncPartyFromCombat(party, s);
    const status = party.map((p) => `${p.classId}:${p.alive ? p.hp : 'X'}`).join(' ');
    console.log(`  room ${room}: ${s.phase} in ${turns} rounds (${ms}ms) ${status}`);
    if (s.phase !== 'VICTORY') return room;
    party = recoverParty(party);
    for (const offer of generateDraftOffers(party, rng)) {
      const idx = party.findIndex((p) => p.id === offer.heroId);
      const hero = party[idx];
      if (offer.options.length === 0) continue;
      party[idx] = isKitFull(hero)
        ? applyDraftChoice(hero, { kind: 'upgrade', abilityIndex: Math.floor(random(rng) * hero.abilities.length) })
        : applyDraftChoice(hero, { kind: 'learn', abilityId: offer.options[0] });
    }
  }
  return FINAL_ROOM + 1;
}

const comps: HeroClassId[][] = [
  ['guardian', 'archer', 'cleric'],
  ['mage', 'rogue', 'cleric'],
  ['guardian', 'mage', 'archer'],
  ['rogue', 'archer', 'guardian'],
];
const results: number[] = [];
comps.forEach((c, i) => {
  console.log(`Run ${i + 1}: ${c.join(', ')}`);
  results.push(playRun(1000 + i * 77, c));
});
console.log('Reached rooms:', results.join(', '));
