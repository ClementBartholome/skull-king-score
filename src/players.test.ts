import { beforeEach, describe, expect, it } from 'vitest'
import { playerStats } from './domain/stats'
import { useMindUpStore } from './games/mind-up/store'
import { defaultState as mindUpDefault } from './games/mind-up/storage'
import { isTaken, knownNames, renamePlayer } from './players'
import { useGameStore } from './stores/game'
import { defaultState } from './stores/storage'

const skullKing = useGameStore()
const mindUp = useMindUpStore()

beforeEach(() => {
  Object.assign(skullKing.state, defaultState())
  Object.assign(mindUp.state, mindUpDefault())
  const players = ['Clemnt', 'Hugo', 'Inès'].map((name) => skullKing.addToCrew(name)!)
  skullKing.start(players, { ...skullKing.state.settings, fromCards: 1, toCards: 2 })
  mindUp.start(players, 'none')
})

const names = (game: { players: { name: string }[] } | null | undefined) => game?.players.map((p) => p.name)

describe('renommer un joueur', () => {
  it('change le prénom dans les joueurs habituels, la tablée et les parties en cours', () => {
    expect(renamePlayer('Clemnt', '  Clément ')).toBe(true)
    const expected = ['Clément', 'Hugo', 'Inès']
    expect(skullKing.state.crew.map((p) => p.name)).toEqual(expected)
    expect(skullKing.state.lastTable).toEqual(expected)
    expect(names(skullKing.state.current)).toEqual(expected)
    expect(names(mindUp.state.current)).toEqual(expected)
  })

  it('garde les statistiques des parties terminées, même écrites avec une autre casse', () => {
    skullKing.state.current!.players[0]!.name = 'clemnt'
    ;[1, 0, 0].forEach((bid) => skullKing.bid(bid))
    skullKing.goTo('play')
    skullKing.validateRound()
    skullKing.stop()
    const before = playerStats(skullKing.state.history)
    renamePlayer('Clemnt', 'Clément')
    expect(playerStats(skullKing.state.history)).toEqual(before.map((s) => (s.name === 'clemnt' ? { ...s, name: 'Clément' } : s)))
  })

  it("ne ramène pas l'ancien prénom avec Annuler", () => {
    skullKing.bid(1)
    mindUp.act((_, round) => (round.order = [1, 2, 3, 4, 5]))
    renamePlayer('Clemnt', 'Clément')
    skullKing.undo()
    mindUp.undo()
    expect(names(skullKing.state.current)![0]).toBe('Clément')
    expect(names(mindUp.state.current)![0]).toBe('Clément')
    expect(skullKing.state.current!.rounds[0]!.entries[0]!.bid).toBeNull()
  })

  it('refuse un prénom vide ou déjà pris, mais accepte un changement de casse', () => {
    expect(renamePlayer('Clemnt', '  ')).toBe(false)
    expect(renamePlayer('Clemnt', 'hugo')).toBe(false)
    expect(renamePlayer('Hugo', 'HUGO')).toBe(true)
    expect(knownNames()).toEqual(['Clemnt', 'HUGO', 'Inès'])
  })

  it('connaît aussi un joueur oublié qui reste dans une partie', () => {
    skullKing.removeFromCrew('Hugo')
    expect(knownNames()).toContain('Hugo')
    expect(isTaken('Clemnt', 'Hugo')).toBe(true)
  })
})
