import { areObjectivesValid, CARDS_PER_COLOR, columnsOf, countOf, objectiveById, objectiveStatus } from './objectives'
import { COLORS, type ObjectiveId, type PlayerRound, type Round } from './types'

export const ROUND_COUNT = 3
export const MIN_PLAYERS = 3
export const MAX_PLAYERS = 6

/** Cartes que chaque joueur a devant lui à la fin de la manche : 7, 8 puis 9. */
export const handSize = (roundIndex: number): number => 7 + roundIndex

export interface ScoreDetail {
  /** Points des cinq colonnes. */
  columns: number
  bonus: number
  objectives: number
  total: number
  /** Objectifs que la table doit trancher : ils valent 0 en attendant. */
  undecided: ObjectiveId[]
}

export function scorePlayer(round: Round, index: number): ScoreDetail {
  const entry = round.entries[index]!
  if (entry.absent) return { columns: 0, bonus: 0, objectives: 0, total: 0, undecided: [] }
  if (entry.announced !== null) return { columns: 0, bonus: 0, objectives: 0, total: entry.announced, undecided: [] }

  const columns = columnsOf(entry).reduce((sum, color, column) => sum + countOf(entry, color) * (round.order[column] ?? 0), 0)
  const statuses = round.objectives.map((id) => ({ id, status: objectiveStatus(round, id, index) }))
  const objectives = statuses.reduce((sum, { id, status }) => sum + (status === 'met' ? objectiveById(id).points : 0), 0)
  return {
    columns,
    bonus: entry.bonus,
    objectives,
    total: columns + entry.bonus + objectives,
    undecided: statuses.filter(({ status }) => status === 'unknown').map(({ id }) => id),
  }
}

export const scoreRound = (round: Round): ScoreDetail[] => round.entries.map((_, index) => scorePlayer(round, index))

/** Le joueur a-t-il été compté en entier ? Un absent n'est pas à compter. */
export const isEntryComplete = (entry: PlayerRound, roundIndex: number): boolean =>
  !!entry.absent || entry.announced !== null || entry.cards.length === handSize(roundIndex)

/** Une manche est valable si ses objectifs peuvent être en jeu ensemble et si chacun est compté, sans dépasser les 12 cartes de chaque couleur. */
export function isRoundValid(round: Round, roundIndex: number): boolean {
  return (
    new Set(round.order).size === 5 &&
    areObjectivesValid(round.objectives) &&
    round.entries.every((entry) => isEntryComplete(entry, roundIndex)) &&
    COLORS.every((color) => round.entries.reduce((sum, e) => sum + (e.announced === null ? countOf(e, color) : 0), 0) <= CARDS_PER_COLOR)
  )
}

export interface Standing {
  index: number
  rank: number
  total: number
}

/** Classement des manches terminées. La dernière manche départage les égalités, sinon le rang est partagé. */
export function standings(rounds: readonly Round[], playerCount: number): Standing[] {
  const scores = rounds.map((round) => scoreRound(round).map(({ total }) => total))
  const last = scores.at(-1)
  const players = Array.from({ length: playerCount }, (_, index) => ({
    index,
    total: scores.reduce((sum, score) => sum + score[index]!, 0),
    last: last?.[index] ?? 0,
  }))
  const isAhead = (a: (typeof players)[number], b: (typeof players)[number]): boolean => a.total > b.total || (a.total === b.total && a.last > b.last)
  return players
    .map((player) => ({ index: player.index, total: player.total, rank: 1 + players.filter((other) => isAhead(other, player)).length }))
    .sort((a, b) => a.rank - b.rank || a.index - b.index)
}
