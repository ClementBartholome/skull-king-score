import { completedRounds, scoreRound, standings } from './scoring'
import type { Game } from './types'

export interface PlayerStats {
  name: string
  color: string
  games: number
  wins: number
  bids: number
  bidsMade: number
  best: number
}

export const MAX_NAME = 20
export const cleanName = (name: string): string => name.trim().replace(/\s+/g, ' ').slice(0, MAX_NAME).trim()
export const keyOf = (name: string): string => name.trim().replace(/\s+/g, ' ').toLocaleLowerCase('fr')

interface Renamable {
  players: { name: string }[]
}

/** Change un prénom dans des parties. Les scores suivent l'ordre des joueurs, pas leur prénom : rien d'autre ne bouge. */
export function renameIn(games: readonly (Renamable | null)[], from: string, to: string): void {
  for (const game of games) for (const player of game?.players ?? []) if (keyOf(player.name) === keyOf(from)) player.name = to
}

/** Change un prénom dans les instantanés d'« Annuler », sinon annuler un geste ramènerait l'ancien. */
export const renameInSnapshots = (snapshots: readonly string[], from: string, to: string): string[] =>
  snapshots.map((text) => {
    const snapshot = JSON.parse(text) as Renamable
    renameIn([snapshot], from, to)
    return JSON.stringify(snapshot)
  })

const successRate = ({ bids, bidsMade }: PlayerStats): number => (bids ? bidsMade / bids : 0)

/** Statistiques par joueur sur les parties terminées, le plus titré d'abord. */
export function playerStats(games: readonly Game[]): PlayerStats[] {
  const stats = new Map<string, PlayerStats>()
  for (const game of games) {
    const ranking = standings(game)
    for (const { index, rank, total } of ranking) {
      const { name, color } = game.players[index]!
      const entry = stats.get(keyOf(name)) ?? { name, color, games: 0, wins: 0, bids: 0, bidsMade: 0, best: -Infinity }
      entry.games++
      if (rank === 1) entry.wins++
      entry.best = Math.max(entry.best, total)
      for (const round of completedRounds(game)) {
        const score = scoreRound(round, game.settings)[index]!
        if (score.absent) continue
        entry.bids++
        if (score.made) entry.bidsMade++
      }
      stats.set(keyOf(name), entry)
    }
  }
  return [...stats.values()].sort((a, b) => b.wins - a.wins || successRate(b) - successRate(a))
}

export interface Feat {
  kind: 'bids' | 'pirates' | 'zero' | 'round'
  name: string
  value: number
  /** Manches jouées par ce joueur. */
  rounds: number
}

/** Les faits marquants d'une partie. En cas d'égalité, rien n'est affiché : un fait d'armes se mérite. */
export function gameFeats(game: Game): Feat[] {
  const rounds = completedRounds(game)
  const scores = rounds.map((round) => scoreRound(round, game.settings))
  const sumBy = (value: (round: number, player: number) => number): number[] =>
    game.players.map((_, player) => rounds.reduce((sum, _r, round) => sum + value(round, player), 0))

  const candidates: [Feat['kind'], number[]][] = [
    ['bids', sumBy((r, p) => Number(scores[r]![p]!.made))],
    ['pirates', sumBy((r, p) => rounds[r]!.entries[p]!.bonuses.pirate ?? 0)],
    ['zero', sumBy((r, p) => Number(!scores[r]![p]!.absent && scores[r]![p]!.bid === 0 && !scores[r]![p]!.made))],
    ['round', game.players.map((_, p) => Math.max(0, ...scores.map((score) => score[p]!.total)))],
  ]
  return candidates.flatMap(([kind, values]) => {
    const value = Math.max(...values)
    const winners = values.filter((v) => v === value)
    const player = values.indexOf(value)
    return value > 0 && winners.length === 1
      ? [{ kind, value, name: game.players[player]!.name, rounds: scores.filter((score) => !score[player]!.absent).length }]
      : []
  })
}
