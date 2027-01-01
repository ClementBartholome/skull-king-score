import { BONUS_RULES, hasGhost, LOOT_POINTS } from './rules'
import type { Game, GameSettings, PlayerRound, Round } from './types'

export interface ScoreDetail {
  bid: number
  tricks: number
  /** Le pari est-il tenu ? */
  made: boolean
  base: number
  bonus: number
  wager: number
  total: number
  /** Le joueur n'était pas encore là : rien à compter, ni pari tenu ni pari raté. */
  absent: boolean
}

/** Pari après le pouvoir éventuel d'Harry le Géant. */
export const effectiveBid = (entry: PlayerRound): number => (entry.bid ?? 0) + entry.harry

/** Tant que personne ne corrige, on suppose que le pari est tenu. */
export const effectiveTricks = (entry: PlayerRound): number => entry.tricks ?? effectiveBid(entry)

const isMade = (entry: PlayerRound): boolean => effectiveBid(entry) === effectiveTricks(entry)

function basePoints(bid: number, tricks: number, cards: number, settings: GameSettings): number {
  const gap = Math.abs(bid - tricks)
  if (settings.scoring === 'rascal') return gap === 0 ? 10 * cards : gap === 1 ? 5 * cards : 0
  if (bid === 0) return gap === 0 ? 10 * cards : -10 * cards
  return gap === 0 ? 20 * bid : -10 * gap
}

/** Part des bonus acquise selon l'écart avec le pari. */
function bonusShare(gap: number, settings: GameSettings): number {
  if (gap === 0) return 1
  if (settings.scoring === 'rascal') return gap === 1 ? 0.5 : 0
  return settings.bonusOnMiss ? 1 : 0
}

export function scorePlayer(round: Round, index: number, settings: GameSettings): ScoreDetail {
  const entry = round.entries[index]!
  if (entry.absent) return { bid: 0, tricks: 0, made: false, base: 0, bonus: 0, wager: 0, total: 0, absent: true }
  const bid = effectiveBid(entry)
  const tricks = effectiveTricks(entry)
  const made = bid === tricks
  const base = basePoints(bid, tricks, round.cards, settings)

  let bonus = 0
  const share = bonusShare(Math.abs(bid - tricks), settings)
  for (const rule of BONUS_RULES) {
    // Sans pli remporté, aucune carte capturée ne peut être dans la pile du joueur.
    if (tricks === 0 && !rule.withoutTrick) continue
    bonus += (entry.bonuses[rule.key] ?? 0) * rule.points * (rule.exactOnly ? Number(made) : share)
  }
  for (const [a, b] of round.loot) {
    if ((a === index || b === index) && isMade(round.entries[a]!) && isMade(round.entries[b]!)) bonus += LOOT_POINTS
  }

  const wager = made ? entry.wager : -entry.wager
  // « + 0 » évite un « -0 » quand rien n'est misé.
  const total = base + bonus + wager + 0
  return { bid, tricks, made, base, bonus, wager: wager + 0, total, absent: false }
}

export const scoreRound = (round: Round, settings: GameSettings): ScoreDetail[] =>
  round.entries.map((_, index) => scorePlayer(round, index, settings))

/** Écart entre les plis à remporter et les plis attribués : positif s'il en manque. */
export function trickGap(round: Round): number {
  return round.cards - round.destroyed - round.entries.reduce((sum, entry) => sum + effectiveTricks(entry), 0)
}

export function isRoundValid(round: Round): boolean {
  const gap = trickGap(round)
  return hasGhost(round.entries.filter((entry) => !entry.absent).length) ? gap >= 0 : gap === 0
}

/** Manches terminées : toutes, sauf celle qui est encore en cours de saisie. On ne corrige qu'une manche terminée. */
export const completedRounds = (game: Game): Round[] =>
  game.phase === 'score' || game.editing !== null ? game.rounds : game.rounds.slice(0, -1)

export function totals(game: Game): number[] {
  const sums = game.players.map(() => 0)
  for (const round of completedRounds(game)) {
    scoreRound(round, game.settings).forEach((score, index) => (sums[index]! += score.total))
  }
  return sums
}

export interface Standing {
  index: number
  rank: number
  total: number
}

/** Classement, avec le même rang pour les ex æquo. */
export function standings(game: Game): Standing[] {
  const sums = totals(game)
  return sums
    .map((total, index) => ({ index, total, rank: 1 + sums.filter((other) => other > total).length }))
    .sort((a, b) => b.total - a.total || a.index - b.index)
}
