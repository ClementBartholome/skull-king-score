import { keyOf } from '../../../domain/stats'
import { completedRounds, type Match, matchStandings } from './match'
import { columnsOf, countOf, objectiveById, objectiveStatus } from './objectives'
import { scoreRound } from './scoring'

export interface Feat {
  kind: 'round' | 'objectives' | 'column'
  name: string
  value: number
}

/** Les faits marquants d'une partie. En cas d'égalité, rien n'est affiché. */
export function matchFeats(match: Match): Feat[] {
  const rounds = completedRounds(match)
  const perPlayer = (value: (player: number) => number): number[] => match.players.map((_, player) => value(player))
  const scores = rounds.map(scoreRound)

  const candidates: [Feat['kind'], number, number[]][] = [
    ['round', 1, perPlayer((p) => Math.max(0, ...scores.map((score) => score[p]!.total)))],
    [
      'objectives',
      2,
      perPlayer((p) =>
        rounds.reduce((sum, round) => sum + round.objectives.filter((id) => objectiveById(id).points > 0 && objectiveStatus(round, id, p) === 'met').length, 0),
      ),
    ],
    ['column', 5, perPlayer((p) => Math.max(0, ...rounds.flatMap(({ entries }) => columnsOf(entries[p]!).map((color) => countOf(entries[p]!, color)))))],
  ]
  return candidates.flatMap(([kind, min, values]) => {
    const value = Math.max(...values)
    return value >= min && values.filter((v) => v === value).length === 1 ? [{ kind, value, name: match.players[values.indexOf(value)]!.name }] : []
  })
}

export interface PlayerStats {
  name: string
  games: number
  wins: number
  best: number
}

/** Statistiques par joueur sur les parties terminées, le plus titré d'abord. */
export function playerStats(matches: readonly Match[]): PlayerStats[] {
  const stats = new Map<string, PlayerStats>()
  for (const match of matches) {
    for (const { index, rank, total } of matchStandings(match)) {
      const { name } = match.players[index]!
      const key = keyOf(name)
      const entry = stats.get(key) ?? { name, games: 0, wins: 0, best: -Infinity }
      entry.games++
      if (rank === 1) entry.wins++
      entry.best = Math.max(entry.best, total)
      stats.set(key, entry)
    }
  }
  return [...stats.values()].sort((a, b) => b.wins - a.wins || b.best - a.best)
}
