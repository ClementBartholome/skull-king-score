import type { BonusKey, GameSettings } from './types'

export const MIN_PLAYERS = 2
export const MAX_PLAYERS = 10
export const MAX_CARDS = 10
export const LOOT_POINTS = 20
export const MAX_LOOT = 2

export interface BonusRule {
  key: BonusKey
  points: number
  /** Nombre de fois où ce bonus peut être obtenu dans une manche, toute la table confondue. */
  max: (settings: GameSettings) => number
  /** Ne compte que si le pari est tenu, quels que soient les réglages. */
  exactOnly?: boolean
  /** Peut être obtenu sans remporter de pli. */
  withoutTrick?: boolean
}

export const BONUS_RULES: readonly BonusRule[] = [
  { key: 'colored14', points: 10, max: () => 3 },
  { key: 'black14', points: 20, max: () => 1 },
  { key: 'mermaid', points: 20, max: () => 2 },
  // 5 pirates et la Tigresse, plus Mary Throne avec l'extension.
  { key: 'pirate', points: 30, max: (s) => (s.extension ? 7 : 6) },
  { key: 'skullKing', points: 40, max: () => 1 },
  { key: 'firstMate', points: 30, max: (s) => (s.extension ? 1 : 0) },
  // Casier de Davy Jones : Raie tachetée, plus Kraken et Baleine blanche.
  // Le livret ne précise pas qui marque ; ici c'est celui qui a joué le Casier, même s'il n'a remporté aucun pli.
  { key: 'leviathan', points: 20, max: (s) => (s.extension ? (s.advancedCards ? 3 : 1) : 0), withoutTrick: true },
  { key: 'seven', points: -5, max: (s) => (s.extension ? 4 : 0), exactOnly: true },
  { key: 'eight', points: 5, max: (s) => (s.extension ? 4 : 0), exactOnly: true },
]

export function deckSize(settings: GameSettings): number {
  return 70 + (settings.advancedCards ? 4 : 0) + (settings.extension ? 19 : 0)
}

/** Seuls le Kraken et la Baleine blanche peuvent détruire un pli. */
export const maxDestroyed = (settings: GameSettings, cards: number): number => (settings.advancedCards ? Math.min(2, cards) : 0)

/** À deux, Barbe Grise (le fantôme) reçoit aussi un paquet et peut remporter des plis. */
export const hasGhost = (playerCount: number): boolean => playerCount === 2

/** Nombre de cartes que le paquet permet de distribuer à chacun. */
export const largestHand = (settings: GameSettings, playerCount: number): number =>
  Math.floor(deckSize(settings) / (hasGhost(playerCount) ? 3 : playerCount))

/** Cartes distribuées à chaque manche, plafonnées quand le paquet ne suffit pas pour toute la table. */
export function cardsPerRound(settings: GameSettings, playerCount: number): number[] {
  const most = largestHand(settings, playerCount)
  const rounds: number[] = []
  for (let cards = settings.fromCards; cards <= settings.toCards; cards++) rounds.push(Math.min(cards, most))
  return rounds
}
