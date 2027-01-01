import { beforeEach, describe, expect, it } from 'vitest'
import { playerStats } from './domain/stats'
import { useMindUpStore } from './games/mind-up/store'
import { defaultState as mindUpDefault } from './games/mind-up/storage'
import { bringBack, isTaken, knownPlayers, mergeable, mergePlayers, updatePlayer } from './players'
import { useGameStore } from './stores/game'
import { defaultState } from './stores/storage'

const skullKing = useGameStore()
const mindUp = useMindUpStore()

const crew = (...names: string[]) => names.map((name) => skullKing.addToCrew(name)!)
const names = (game: { players: { name: string }[] } | null | undefined) => game?.players.map((p) => p.name)
const colorOf = (name: string) => knownPlayers().find((p) => p.name === name)!.color
const rename = (from: string, to: string) => updatePlayer(from, to, colorOf(from))

/** Termine une partie de Skull King d'une manche, gagnée par le premier. */
function playSkullKing(...players: string[]) {
  skullKing.start(crew(...players), { ...skullKing.state.settings, fromCards: 1, toCards: 2 })
  players.forEach((_, i) => skullKing.bid(i ? 0 : 1))
  skullKing.goTo('play')
  skullKing.validateRound()
  skullKing.stop()
}

beforeEach(() => {
  Object.assign(skullKing.state, defaultState())
  Object.assign(mindUp.state, mindUpDefault())
  const players = crew('Clemnt', 'Hugo', 'Inès')
  skullKing.start(players, { ...skullKing.state.settings, fromCards: 1, toCards: 2 })
  mindUp.start(players, 'none')
})

describe('modifier un joueur', () => {
  it('change le prénom dans les joueurs habituels, la tablée et les parties en cours', () => {
    expect(rename('Clemnt', '  Clément ')).toBe(true)
    const expected = ['Clément', 'Hugo', 'Inès']
    expect(skullKing.state.crew.map((p) => p.name)).toEqual(expected)
    expect(skullKing.state.lastTable).toEqual(expected)
    expect(names(skullKing.state.current)).toEqual(expected)
    expect(names(mindUp.state.current)).toEqual(expected)
  })

  it('garde les statistiques des parties terminées, même écrites avec une autre casse', () => {
    playSkullKing('Clemnt', 'Hugo')
    skullKing.state.history[0]!.players[0]!.name = 'clemnt'
    const before = playerStats(skullKing.state.history)
    rename('Clemnt', 'Clément')
    expect(playerStats(skullKing.state.history)).toEqual(before.map((s) => (s.name === 'clemnt' ? { ...s, name: 'Clément' } : s)))
  })

  it("ne ramène ni l'ancien prénom ni l'ancienne couleur avec Annuler", () => {
    skullKing.bid(1)
    mindUp.act((_, round) => (round.order = [1, 2, 3, 4, 5]))
    updatePlayer('Clemnt', 'Clément', '#5b7a92')
    skullKing.undo()
    mindUp.undo()
    const expected = { name: 'Clément', color: '#5b7a92' }
    expect(skullKing.state.current!.players[0]).toEqual(expected)
    expect(mindUp.state.current!.players[0]).toEqual(expected)
    expect(skullKing.state.current!.rounds[0]!.entries[0]!.bid).toBeNull()
  })

  it('refuse un prénom vide ou déjà pris, mais accepte un changement de casse', () => {
    expect(rename('Clemnt', '  ')).toBe(false)
    expect(rename('Clemnt', 'hugo')).toBe(false)
    expect(rename('Hugo', 'HUGO')).toBe(true)
    expect(knownPlayers().map((p) => p.name)).toEqual(['Clemnt', 'HUGO', 'Inès'])
  })

  it("échange les couleurs quand celle choisie est celle d'un autre", () => {
    const [clemnt, hugo] = [colorOf('Clemnt'), colorOf('Hugo')]
    updatePlayer('Clemnt', 'Clemnt', hugo)
    expect([colorOf('Clemnt'), colorOf('Hugo')]).toEqual([hugo, clemnt])
    expect(mindUp.state.current!.players.slice(0, 2).map((p) => p.color)).toEqual([hugo, clemnt])
  })
})

describe('réunir deux prénoms', () => {
  it('additionne les parties et ne garde qu\'un joueur', () => {
    playSkullKing('Clément', 'Hugo')
    const color = colorOf('Clément')
    expect(mergePlayers('Clemnt', 'Clément')).toBe(true)
    expect(skullKing.state.crew.map((p) => p.name)).toEqual(['Hugo', 'Inès', 'Clément'].sort((a) => (a === 'Clément' ? -1 : 1)))
    expect(mindUp.state.current!.players[0]).toEqual({ name: 'Clément', color })
    expect(knownPlayers().find((p) => p.name === 'Clément')).toMatchObject({ games: 1, wins: 1, regular: true })
  })

  it('ne laisse pas de doublon dans la dernière tablée', () => {
    crew('Clément')
    skullKing.state.lastTable = ['Clemnt', 'Hugo', 'Clément']
    mergePlayers('Clemnt', 'Clément')
    expect(skullKing.state.lastTable).toEqual(['Clément', 'Hugo'])
  })

  it('refuse deux joueurs de la même partie, quel que soit le jeu', () => {
    skullKing.discard()
    crew('Zoé')
    expect(mergeable('Clemnt').map((p) => p.name)).toEqual(['Zoé'])
    expect(mergePlayers('Clemnt', 'Hugo')).toBe(false)
    expect(names(mindUp.state.current)).toEqual(['Clemnt', 'Hugo', 'Inès'])
  })

  it('garde parmi les habitués celui qui reprend un ancien prénom', () => {
    playSkullKing('Zoé', 'Max')
    skullKing.removeFromCrew('Zoé')
    // La couleur de Zoé est donnée à un autre depuis.
    skullKing.addToCrew('Karim', colorOf('Zoé'))
    const color = colorOf('Clemnt')
    mergePlayers('Clemnt', 'Zoé')
    expect(knownPlayers().find((p) => p.name === 'Zoé')).toMatchObject({ regular: true, games: 1, color })
  })
})

describe('retirer et remettre un joueur', () => {
  it('connaît toujours un joueur retiré qui reste dans une partie', () => {
    skullKing.removeFromCrew('Hugo')
    expect(knownPlayers().find((p) => p.name === 'Hugo')!.regular).toBe(false)
    expect(isTaken('Clemnt', 'Hugo')).toBe(true)
  })

  it('donne une couleur libre à un joueur qui revient, dans ses parties aussi', () => {
    const color = colorOf('Hugo')
    skullKing.removeFromCrew('Hugo')
    skullKing.addToCrew('Zoé', color)
    bringBack('Hugo')
    const hugo = skullKing.state.crew.find((p) => p.name === 'Hugo')!
    expect(hugo.color).not.toBe(color)
    expect(mindUp.state.current!.players[1]!.color).toBe(hugo.color)
  })
})
