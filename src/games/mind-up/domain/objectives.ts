import { COLORS, type CardColor, type ObjectiveId, type PlayerRound, type Round, type ScoreValue } from './types'

/** `unknown` : il faudrait les cartes d'un joueur qui n'a donné que son total. */
export type ObjectiveStatus = 'met' | 'missed' | 'unknown'

export interface Objective {
  id: ObjectiveId
  /** Une seule carte de chaque lettre peut être en jeu. */
  letter: 'A' | 'B' | 'C' | 'D' | 'E' | 'F' | 'G'
  points: 2 | -2
  text: string
  check: (round: Round, index: number) => ObjectiveStatus
}

export const MAX_OBJECTIVES = 5
export const CARDS_PER_COLOR = 12

export const countOf = (entry: PlayerRound, color: CardColor): number => entry.cards.filter((card) => card === color).length

/** Couleurs du joueur, dans l'ordre de ses colonnes : une nouvelle couleur va sur la première carte Score vide. */
export const columnsOf = (entry: PlayerRound): CardColor[] => [...new Set(entry.cards)]

/** Valeur de la colonne d'une couleur, `undefined` si le joueur n'en a pas. */
const columnValue = (round: Round, entry: PlayerRound, color: CardColor): ScoreValue | undefined => round.order[columnsOf(entry).indexOf(color)]

/** Objectif qui ne dépend que des cartes du joueur. */
const own =
  (test: (entry: PlayerRound, round: Round) => boolean): Objective['check'] =>
  (round, index) => {
    const entry = round.entries[index]!
    if (entry.announced !== null) return 'unknown'
    return test(entry, round) ? 'met' : 'missed'
  }

/** Objectif qui compare le joueur au reste de la table, pour le plus ou le moins de cartes d'une couleur. */
function compared(color: CardColor, kind: 'most' | 'fewest'): Objective['check'] {
  const beats = (other: number, mine: number): boolean => (kind === 'most' ? other > mine : other < mine)
  return (round, index) => {
    const entry = round.entries[index]!
    if (entry.announced !== null) return 'unknown'
    const mine = countOf(entry, color)
    if (kind === 'most' && mine === 0) return 'missed'
    const present = round.entries.filter((other) => !other.absent)
    const counted = present.filter((other) => other.announced === null).map((other) => countOf(other, color))
    if (counted.some((other) => beats(other, mine))) return 'missed'
    if (counted.length === present.length) return 'met'
    // Le meilleur résultat encore possible pour un joueur qui n'a donné que son total.
    const rival = kind === 'most' ? CARDS_PER_COLOR - counted.reduce((sum, count) => sum + count, 0) : 0
    return beats(rival, mine) ? 'unknown' : 'met'
  }
}

export const OBJECTIVES: readonly Objective[] = [
  { id: 'orange-1-or-3', letter: 'A', points: 2, text: '1 ou 3 cartes orange', check: own((e) => [1, 3].includes(countOf(e, 'orange'))) },
  { id: 'orange-low-column', letter: 'A', points: -2, text: 'Orange sur la colonne de valeur 1 ou 2', check: own((e, r) => [1, 2].includes(columnValue(r, e, 'orange') ?? 0)) },
  { id: 'blue-2-or-4', letter: 'B', points: 2, text: '2 ou 4 cartes bleues', check: own((e) => [2, 4].includes(countOf(e, 'blue'))) },
  {
    id: 'blue-dominant',
    letter: 'B',
    points: 2,
    text: 'Bleu est la couleur la plus fournie, ou à égalité',
    check: own((e) => countOf(e, 'blue') > 0 && COLORS.every((color) => countOf(e, color) <= countOf(e, 'blue'))),
  },
  { id: 'pink-fewest', letter: 'C', points: -2, text: 'Le moins de cartes roses de la table, ou à égalité', check: compared('pink', 'fewest') },
  { id: 'pink-most', letter: 'C', points: 2, text: 'Le plus de cartes roses de la table, ou à égalité', check: compared('pink', 'most') },
  { id: 'green-last', letter: 'D', points: 2, text: 'Aucune couleur à droite du vert', check: own((e) => columnsOf(e).at(-1) === 'green') },
  { id: 'green-high-column', letter: 'D', points: 2, text: 'Vert sur la colonne de valeur 4 ou 5', check: own((e, r) => [4, 5].includes(columnValue(r, e, 'green') ?? 0)) },
  { id: 'purple-over-orange', letter: 'E', points: 2, text: 'Au moins autant de violettes que d’orange', check: own((e) => countOf(e, 'purple') >= countOf(e, 'orange')) },
  { id: 'purple-most', letter: 'E', points: -2, text: 'Le plus de cartes violettes de la table, ou à égalité', check: compared('purple', 'most') },
  { id: 'five-colors', letter: 'F', points: 2, text: 'Des cartes des 5 couleurs', check: own((e) => columnsOf(e).length === 5) },
  { id: 'three-colors', letter: 'F', points: 2, text: 'Exactement 3 couleurs', check: own((e) => columnsOf(e).length === 3) },
  { id: 'exactly-3', letter: 'G', points: -2, text: 'Au moins une couleur avec exactement 3 cartes', check: own((e) => COLORS.some((color) => countOf(e, color) === 3)) },
  { id: 'exactly-4', letter: 'G', points: 2, text: 'Au moins une couleur avec exactement 4 cartes', check: own((e) => COLORS.some((color) => countOf(e, color) === 4)) },
]

export const objectiveById = (id: ObjectiveId): Objective => OBJECTIVES.find((objective) => objective.id === id)!

/** La décision de la table ne sert que là où les cartes saisies ne suffisent pas. */
export function objectiveStatus(round: Round, id: ObjectiveId, index: number): ObjectiveStatus {
  if (round.entries[index]!.absent) return 'missed'
  const status = objectiveById(id).check(round, index)
  const winners = round.decided[id]
  return status === 'unknown' && winners ? (winners.includes(index) ? 'met' : 'missed') : status
}

/** Cinq objectifs au plus, tous de lettres différentes. */
export function areObjectivesValid(ids: readonly ObjectiveId[]): boolean {
  return ids.length <= MAX_OBJECTIVES && new Set(ids.map((id) => objectiveById(id).letter)).size === ids.length
}
