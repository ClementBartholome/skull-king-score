import type { Player } from '../../../domain/types'
import { objectiveById, objectiveStatus } from './objectives'
import { handSize, isEntryComplete, isRoundValid, ROUND_COUNT, standings, type Standing } from './scoring'
import type { CardColor, ObjectiveId, PlayerRound, Round, ScoreValue } from './types'

/** `fixed` : de 3 à 5 objectifs, gardés toute la partie. */
export type ObjectiveMode = 'none' | 'one' | 'two' | 'fixed'

export const OBJECTIVE_LIMITS: Record<ObjectiveMode, { min: number; max: number }> = {
  none: { min: 0, max: 0 },
  one: { min: 1, max: 1 },
  two: { min: 2, max: 2 },
  fixed: { min: 3, max: 5 },
}

/** `setup` : ordre des cartes Score et objectifs, affichés pendant que la table joue. */
export type Phase = 'setup' | 'count' | 'ranking'

export interface Match {
  id: string
  startedAt: string
  finishedAt: string | null
  players: Player[]
  objectiveMode: ObjectiveMode
  /** Les scores ne sont jamais stockés : ils se recalculent à partir des manches. */
  rounds: Round[]
  phase: Phase
  /** Index de la manche terminée que l'on corrige, `null` en temps normal. */
  editing: number | null
}

const SCORE_VALUES: readonly ScoreValue[] = [1, 2, 3, 4, 5]

export const emptyEntry = (): PlayerRound => ({ cards: [], bonus: 0, announced: null })

export function createRound(match: Pick<Match, 'players' | 'objectiveMode' | 'rounds'>): Round {
  const kept = match.objectiveMode === 'fixed' ? match.rounds.at(-1)?.objectives : undefined
  return { order: [], objectives: [...(kept ?? [])], entries: match.players.map(emptyEntry), decided: {} }
}

/** Fait entrer un joueur entre deux manches, à zéro, assis juste après celui dont on donne l'index. */
export function joinMatch(match: Match, player: Player, after: number): void {
  const seat = after + 1
  match.players.splice(seat, 0, player)
  for (const round of match.rounds) {
    round.entries.splice(seat, 0, { ...emptyEntry(), absent: true })
    for (const winners of Object.values(round.decided)) winners.forEach((index, i) => (winners[i] = index >= seat ? index + 1 : index))
  }
}

/** Joueurs arrivés depuis la manche précédente : ils n'ont pas encore de cartes. */
export const newcomers = (match: Match, roundIndex: number): Player[] =>
  match.players.filter((_, player) => match.rounds[roundIndex - 1]?.entries[player]!.absent && !match.rounds[roundIndex]!.entries[player]!.absent)

export const activeIndex = (match: Match): number => match.editing ?? match.rounds.length - 1

/** Manches terminées : toutes, sauf celle que l'on est en train de jouer ou de compter. */
export const completedRounds = (match: Match): Round[] =>
  match.phase === 'ranking' || match.editing !== null ? match.rounds : match.rounds.slice(0, -1)

export const matchStandings = (match: Match): Standing[] => standings(completedRounds(match), match.players.length)

export const isLastRound = (match: Match): boolean => match.rounds.length >= ROUND_COUNT

/** Ajoute une valeur à droite, ou la retire. La cinquième se déduit des quatre autres. */
export function toggleOrder(order: readonly ScoreValue[], value: ScoreValue): ScoreValue[] {
  if (order.includes(value)) return order.filter((v) => v !== value)
  const next = [...order, value]
  return next.length === 4 ? [...next, ...SCORE_VALUES.filter((v) => !next.includes(v))] : next
}

export function shuffledOrder(random: () => number = Math.random): ScoreValue[] {
  const order = [...SCORE_VALUES]
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[order[i], order[j]] = [order[j]!, order[i]!]
  }
  return order
}

/** Met un objectif en jeu ou l'en retire. Il remplace celui de même lettre, et le plus ancien si la limite est atteinte. */
export function toggleObjective(ids: readonly ObjectiveId[], id: ObjectiveId, max: number): ObjectiveId[] {
  if (ids.includes(id)) return ids.filter((other) => other !== id)
  const { letter } = objectiveById(id)
  return [...ids.filter((other) => objectiveById(other).letter !== letter), id].slice(-max)
}

export const isSetupDone = (round: Round, mode: ObjectiveMode): boolean =>
  round.order.length === 5 && round.objectives.length >= OBJECTIVE_LIMITS[mode].min

/** Vrai si la carte a pu être ajoutée : un joueur ne dépasse jamais sa taille de main. */
export function addCard(entry: PlayerRound, color: CardColor, roundIndex: number): boolean {
  if (entry.cards.length >= handSize(roundIndex)) return false
  entry.cards.push(color)
  return true
}

export function removeCard(entry: PlayerRound, color: CardColor): void {
  const at = entry.cards.lastIndexOf(color)
  if (at >= 0) entry.cards.splice(at, 1)
}

/** Prochain joueur à compter après `from`, `-1` si tous le sont. */
export function nextToCount(round: Round, roundIndex: number, from: number): number {
  const count = round.entries.length
  for (let step = 1; step <= count; step++) {
    const index = (from + step) % count
    if (!isEntryComplete(round.entries[index]!, roundIndex)) return index
  }
  return -1
}

export interface Question {
  id: ObjectiveId
  /** Joueurs pour qui les cartes saisies ne suffisent pas. */
  players: number[]
}

/** Objectifs que la table doit trancher, faute de connaître les cartes de tout le monde. */
export const questions = (round: Round): Question[] =>
  round.objectives
    .map((id) => ({
      id,
      players: round.entries.flatMap((entry, index) => (entry.announced === null && objectiveStatus(round, id, index) === 'unknown' ? [index] : [])),
    }))
    .filter(({ players }) => players.length > 0)

/** La manche peut rejoindre le classement : tout est compté et plus rien n'est à trancher. */
export const canCloseRound = (round: Round, roundIndex: number): boolean => isRoundValid(round, roundIndex) && questions(round).length === 0
