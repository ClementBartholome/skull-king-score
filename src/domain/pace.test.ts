import { describe, expect, it } from 'vitest'
import { aboutMinutes, aboutTime } from '../format'
import { estimateEnd, estimateMinutes } from './pace'
import { createRound, shortenPlan } from './round'
import type { Game } from './types'

const START = Date.parse('2027-01-01T12:00:00')
const at = (minutes: number) => new Date(START + minutes * 60_000).toISOString()

/** Partie à trois dont chaque manche se termine à la minute donnée. */
function game(...ends: number[]): Game {
  return {
    startedAt: at(0),
    players: [{}, {}, {}],
    plan: [1, 2, 3, 4],
    rounds: ends.map((end, i) => ({ ...createRound(i + 1, 3), endedAt: at(end) })),
  } as unknown as Game
}

describe('rythme de la partie', () => {
  it('prévoit la fin selon le nombre de cartes restant à jouer', () => {
    // 3 puis 4 minutes pour 1 puis 2 cartes : une minute par carte, plus deux pour distribuer. Restent 5 et 6 minutes.
    expect(estimateEnd(game(3, 7), [], START)?.toISOString()).toBe(at(18))
    // Écran rouvert dix minutes après la dernière manche : le temps perdu compte.
    expect(estimateEnd(game(3, 7), [], Date.parse(at(17)))?.toISOString()).toBe(at(28))
  })
  it("se fie aux parties passées tant que celle du jour n'a qu'une manche", () => {
    expect(estimateEnd(game(3), [])).toBeNull()
    expect(estimateEnd(game(3), [game(3, 7)], START)?.toISOString()).toBe(at(3 + 4 + 5 + 6))
  })
  it('ignore les essais de quelques secondes et les longues pauses', () => {
    expect(estimateMinutes([1], 3, [game(0.1, 0.2)])).toBeNull()
    expect(estimateMinutes([1], 3, [game(3, 7, 200)])).toBeCloseTo(3)
  })
  it('arrondit aux cinq minutes supérieures', () => {
    expect([aboutMinutes(2), aboutMinutes(41), aboutMinutes(60), aboutMinutes(63)]).toEqual(['5\u00a0min', '45\u00a0min', '1\u00a0h', '1\u00a0h\u00a005'])
    expect([aboutTime(new Date(START + 41 * 60_000)), aboutTime(new Date(START + 58 * 60_000))]).toEqual(['12\u00a0h\u00a045', '13\u00a0h\u00a000'])
  })
  it('raccourcit en gardant la dernière manche', () => {
    expect(shortenPlan([1, 2, 3, 4, 5, 6], 1)).toEqual([1, 2, 4, 6])
    expect(shortenPlan([1, 2, 3], 1)).toEqual([1, 3])
  })
})
