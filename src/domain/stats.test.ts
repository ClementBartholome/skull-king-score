import { describe, expect, it } from 'vitest'
import { createRound, joinTable } from './round'
import { gameFeats, playerStats } from './stats'
import type { Game } from './types'

function game(names: string[], bids: number[], tricks: number[]): Game {
  const round = createRound(3, names.length)
  round.entries.forEach((entry, i) => Object.assign(entry, { bid: bids[i], tricks: tricks[i] }))
  return {
    id: names.join(),
    startedAt: '',
    finishedAt: '',
    players: names.map((name) => ({ name, color: '#000' })),
    settings: { scoring: 'skull-king', bonusOnMiss: false, fromCards: 3, toCards: 3, advancedCards: true, piratePowers: true, extension: true },
    rounds: [round],
    plan: [],
    dealer: 0,
    editing: null,
    phase: 'score',
  }
}

describe('statistiques', () => {
  it('cumule victoires et paris tenus par prénom, sans tenir compte de la casse', () => {
    const stats = playerStats([game(['Léa', 'Hugo'], [2, 1], [2, 1]), game(['hugo', 'LÉA'], [0, 3], [1, 2])])
    expect(stats).toMatchObject([
      { name: 'Léa', games: 2, wins: 2, bids: 2, bidsMade: 1, best: 40 },
      { name: 'Hugo', games: 2, wins: 0, bids: 2, bidsMade: 1, best: 20 },
    ])
  })

  it("ne retient un fait d'armes que s'il a un seul auteur", () => {
    const feats = gameFeats(game(['Léa', 'Hugo'], [2, 0], [2, 1]))
    expect(feats.map((f) => [f.kind, f.name])).toEqual([['bids', 'Léa'], ['zero', 'Hugo'], ['round', 'Léa']])
  })
})

it("les manches manquées par un retardataire ne comptent ni comme tenues ni comme ratées", () => {
  const g = game(['Ana', 'Bob', 'Cleo'], [0, 3, 0], [0, 3, 0])
  joinTable(g, { name: 'Paul', color: '#111' }, 2)
  expect(playerStats([g]).find((s) => s.name === 'Paul')).toMatchObject({ games: 1, bids: 0, bidsMade: 0, best: 0 })
  expect(gameFeats(g).some((feat) => feat.name === 'Paul')).toBe(false)
})
