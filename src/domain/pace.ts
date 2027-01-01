import { presentCount } from './round'
import type { Game } from './types'

const MINUTE = 60_000
/** Distribuer et parier prend à peu près le temps de jouer deux plis, quelle que soit la manche. */
const DEALING = 2
/** En dehors de ces bornes, la manche est un essai ou une partie mise en pause : elle fausserait le rythme. */
const SHORTEST = MINUTE / 2
const LONGEST = 20 * MINUTE
const MIN_ROUNDS = 2

const workload = (cards: number, players: number): number => players * (cards + DEALING)

/** Millisecondes par carte jouée, d'après les manches chronométrées, ou `null` s'il y en a trop peu. */
function pace(games: Game[]): number | null {
  let time = 0
  let work = 0
  let count = 0
  for (const game of games) {
    game.rounds.forEach((round, i) => {
      const start = i ? game.rounds[i - 1]!.endedAt : game.startedAt
      if (!start || !round.endedAt) return
      const duration = Date.parse(round.endedAt) - Date.parse(start)
      if (duration < SHORTEST || duration > LONGEST) return
      time += duration
      work += workload(round.cards, presentCount(round))
      count++
    })
  }
  return count >= MIN_ROUNDS ? time / work : null
}

/** Durée en minutes des manches à jouer, d'après les dernières parties. */
export function estimateMinutes(plan: number[], players: number, recent: Game[]): number | null {
  const speed = pace(recent)
  if (speed === null || !plan.length) return null
  return (speed * plan.reduce((sum, cards) => sum + workload(cards, players), 0)) / MINUTE
}

/** Heure de fin prévue une fois la dernière manche validée. Le rythme du jour compte d'abord, à défaut celui des parties passées. */
export function estimateEnd(game: Game, history: Game[], now = Date.now()): Date | null {
  const last = game.rounds.at(-1)?.endedAt
  const left = game.plan.slice(game.rounds.length)
  const minutes = estimateMinutes(left, game.players.length, [game]) ?? estimateMinutes(left, game.players.length, history.slice(0, 5))
  return last && minutes !== null ? new Date(Math.max(Date.parse(last), now) + minutes * MINUTE) : null
}
