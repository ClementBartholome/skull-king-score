export const COLORS = ['orange', 'blue', 'pink', 'green', 'purple'] as const
export type CardColor = (typeof COLORS)[number]

/** Valeur d'une carte Score : les points que rapporte chaque carte posée dessus. */
export type ScoreValue = 1 | 2 | 3 | 4 | 5

export type ObjectiveId =
  | 'orange-1-or-3'
  | 'orange-low-column'
  | 'blue-2-or-4'
  | 'blue-dominant'
  | 'pink-fewest'
  | 'pink-most'
  | 'green-last'
  | 'green-high-column'
  | 'purple-over-orange'
  | 'purple-most'
  | 'five-colors'
  | 'three-colors'
  | 'exactly-3'
  | 'exactly-4'

/** La saisie d'un joueur pour une manche. */
export interface PlayerRound {
  /** Cartes remportées, colonne après colonne, de gauche à droite. */
  cards: CardColor[]
  /** Somme des bulles bonus et malus de ces cartes. */
  bonus: number
  /** Total annoncé par un joueur qui a compté seul, objectifs compris. `null` si l'app compte. */
  announced: number | null
  /** Joueur arrivé après cette manche : il n'y a rien à compter, et il n'y marque rien. */
  absent?: true
}

export interface Round {
  /** Ordre des cartes Score, de gauche à droite, commun à toute la table. */
  order: ScoreValue[]
  objectives: ObjectiveId[]
  entries: PlayerRound[]
  /** Index des joueurs qui remplissent un objectif, quand la table a dû trancher elle-même. */
  decided: Partial<Record<ObjectiveId, number[]>>
}
