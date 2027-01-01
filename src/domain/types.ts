export type ScoringSystem = 'skull-king' | 'rascal'

/** Ce que la tablée décide avant de distribuer. */
export interface GameSettings {
  scoring: ScoringSystem
  /** Les bonus de capture et les 14 comptent-ils quand le pari est raté ? (score Skull King) */
  bonusOnMiss: boolean
  /** Nombre de cartes de la première et de la dernière manche. */
  fromCards: number
  toCards: number
  /** Kraken, Baleine blanche et Butin. */
  advancedCards: boolean
  /** Pouvoirs des pirates (Harry, Rascal…). */
  piratePowers: boolean
  extension: boolean
}

export interface Player {
  name: string
  color: string
}

export type BonusKey =
  | 'colored14'
  | 'black14'
  | 'mermaid'
  | 'pirate'
  | 'skullKing'
  | 'firstMate'
  | 'leviathan'
  | 'seven'
  | 'eight'

export type BonusCounts = Partial<Record<BonusKey, number>>

/** La saisie d'un joueur pour une manche. */
export interface PlayerRound {
  /** Pari annoncé, `null` tant qu'il n'est pas saisi. */
  bid: number | null
  /** Plis remportés, `null` tant qu'ils suivent le pari. */
  tricks: number | null
  /** Pouvoir d'Harry le Géant : pari modifié de -1, 0 ou +1. */
  harry: -1 | 0 | 1
  /** Pouvoir de Rascal le Flambeur : points misés. */
  wager: 0 | 10 | 20
  bonuses: BonusCounts
  /** Manche jouée avant l'arrivée de ce joueur : elle ne lui rapporte ni ne lui coûte rien. */
  absent?: true
}

export interface Round {
  cards: number
  entries: PlayerRound[]
  /** Alliances de Butin : index des deux joueurs. */
  loot: [number, number][]
  /** Plis détruits par un léviathan, que personne ne remporte. */
  destroyed: number
  /** Heure de validation, pour estimer la fin de la partie. */
  endedAt: string | null
}

export type Phase = 'bids' | 'play' | 'score'

export interface Game {
  id: string
  startedAt: string
  finishedAt: string | null
  players: Player[]
  settings: GameSettings
  /** Les scores ne sont jamais stockés : ils se recalculent à partir des manches. */
  rounds: Round[]
  /** Cartes distribuées à chaque manche, de la première à la dernière prévue. */
  plan: number[]
  /** Index du joueur qui distribue la première manche ; le rôle passe ensuite au suivant. */
  dealer: number
  /** Index de la manche terminée que l'on corrige, `null` en temps normal. */
  editing: number | null
  phase: Phase
}
