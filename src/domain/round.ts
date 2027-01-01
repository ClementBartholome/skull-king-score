import { BONUS_RULES, MAX_LOOT } from './rules'
import { effectiveTricks } from './scoring'
import type { BonusKey, Game, GameSettings, PlayerRound, Round } from './types'

const emptyEntry = (): PlayerRound => ({ bid: null, tricks: null, harry: 0, wager: 0, bonuses: {} })

export const createRound = (cards: number, playerCount: number): Round => ({
  cards,
  entries: Array.from({ length: playerCount }, emptyEntry),
  loot: [],
  destroyed: 0,
  endedAt: null,
})

/** La manche que l'on saisit : celle que l'on corrige, sinon la dernière. */
export const activeIndex = (game: Game): number => game.editing ?? game.rounds.length - 1

export const dealerIndex = (game: Game): number => (game.dealer + game.rounds.length - 1) % game.players.length

/** Garde une manche à venir sur deux, en conservant la dernière, la plus riche en points. */
export function shortenPlan(plan: number[], played: number): number[] {
  const left = plan.slice(played)
  return [...plan.slice(0, played), ...left.filter((_, i) => (left.length - 1 - i) % 2 === 0)]
}

/** Combien de fois ce joueur peut encore cumuler ce bonus, vu ce que les autres ont déjà pris. */
export function bonusCap(round: Round, index: number, key: BonusKey, settings: GameSettings): number {
  const rule = BONUS_RULES.find((r) => r.key === key)!
  const taken = round.entries.reduce((sum, entry, i) => sum + (i === index ? 0 : (entry.bonuses[key] ?? 0)), 0)
  return Math.max(0, rule.max(settings) - taken)
}

/** Un geste ajoute un bonus ; au maximum, le geste suivant remet à zéro. */
export function cycleBonus(round: Round, index: number, key: BonusKey, settings: GameSettings): void {
  const bonuses = round.entries[index]!.bonuses
  const count = bonuses[key] ?? 0
  bonuses[key] = count >= bonusCap(round, index, key, settings) ? 0 : count + 1
}

export const lootCount = (round: Round, index: number): number =>
  round.loot.filter(([a, b]) => a === index || b === index).length

export const canAddLoot = (round: Round): boolean => round.loot.length < MAX_LOOT

export function removeLoot(round: Round, index: number): void {
  round.loot = round.loot.filter(([a, b]) => a !== index && b !== index)
}

/** Harry ne peut pas amener le pari sous zéro ni au-delà du nombre de cartes. */
export function canUseHarry(round: Round, index: number, delta: number): boolean {
  const bid = (round.entries[index]!.bid ?? 0) + delta
  return bid >= 0 && bid <= round.cards
}

export function setBid(round: Round, index: number, bid: number): void {
  const entry = round.entries[index]!
  entry.bid = bid
  if (!canUseHarry(round, index, entry.harry)) entry.harry = 0
}

export function changeTricks(round: Round, index: number, delta: number): void {
  const entry = round.entries[index]!
  entry.tricks = Math.min(round.cards, Math.max(0, effectiveTricks(entry) + delta))
}
