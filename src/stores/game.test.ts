import { beforeEach, describe, expect, it } from 'vitest'
import { changeTricks, dealerIndex } from '../domain/round'
import { totals } from '../domain/scoring'
import { NOBODY, useGameStore } from './game'
import { defaultState } from './storage'

const store = useGameStore()
const { state, selected } = store
const players = ['Léa', 'Hugo', 'Inès'].map((name) => ({ name, color: '#000' }))

/** Joue une manche où les paris donnés sont tous tenus. */
function playRound(...bids: number[]) {
  bids.forEach((bid) => store.bid(bid))
  store.goTo('play')
  store.validateRound()
}

beforeEach(() => {
  Object.assign(state, defaultState())
  store.start(players, { ...state.settings, fromCards: 1, toCards: 2 })
})

describe('saisie et annulation', () => {
  it('passe au joueur suivant à chaque pari, et Annuler revient au joueur concerné', () => {
    store.bid(1)
    expect(selected.value).toBe(1)
    store.undo()
    expect([selected.value, state.current!.rounds[0]!.entries[0]!.bid]).toEqual([0, null])
  })

  it('Annuler traverse les étapes', () => {
    playRound(1, 0, 0)
    expect(state.current!.phase).toBe('score')
    store.undo()
    expect(state.current!.phase).toBe('play')
    store.undo()
    expect(state.current!.phase).toBe('bids')
  })

  it("replie les bonus au lancement de la manche, et les rouvre sur le bon joueur en annulant", () => {
    ;[1, 0, 0].forEach((bid) => store.bid(bid))
    store.goTo('play')
    expect(selected.value).toBe(NOBODY)
    selected.value = 2
    store.act((_, round) => (round.entries[2]!.wager = 10))
    selected.value = NOBODY
    store.undo()
    expect(selected.value).toBe(2)
  })

  it('refuse de valider une manche dont le nombre de plis est faux', () => {
    playRound(1, 1, 0)
    expect(state.current!.phase).toBe('play')
  })

  it('permet de corriger un pari après le lancement de la manche', () => {
    playRound(1, 1, 0)
    store.goTo('bids')
    selected.value = 1
    store.bid(0)
    store.goTo('play')
    store.validateRound()
    expect(totals(state.current!)).toEqual([20, 10, 10])
  })
})

describe('correction et déroulé', () => {
  it("corrige une manche passée sans toucher aux suivantes", () => {
    playRound(1, 0, 0)
    store.nextRound()
    playRound(1, 1, 0)
    store.correctRound(0)
    store.act((_, round) => {
      changeTricks(round, 0, -1)
      changeTricks(round, 2, 1)
    })
    // Pendant la correction, les deux manches comptent toujours dans les totaux.
    expect(totals(state.current!)).toEqual([10, 30, 10])
    store.validateRound()
    expect(state.current).toMatchObject({ phase: 'score', editing: null })
    expect(state.current!.rounds).toHaveLength(2)
    store.nextRound()
    expect(state.current!.phase).toBe('score')
  })

  it('fait tourner la donne', () => {
    store.passDealer()
    expect(dealerIndex(state.current!)).toBe(1)
    playRound(1, 0, 0)
    store.nextRound()
    expect(dealerIndex(state.current!)).toBe(2)
  })
})

describe('joueur arrivé en retard', () => {
  const names = () => state.current!.players.map((p) => p.name)

  it('démarre à zéro, à sa place, sans compter dans les manches manquées', () => {
    store.start(players, { ...state.settings, fromCards: 1, toCards: 3 })
    playRound(1, 0, 0)
    store.join('Paul', 0)
    expect(names()).toEqual(['Léa', 'Paul', 'Hugo', 'Inès'])
    expect(totals(state.current!)).toEqual([20, 0, 10, 10])
    store.nextRound()
    playRound(0, 2, 0, 0)
    expect(totals(state.current!)).toEqual([40, 40, 30, 30])

    // Corriger la première manche saute Paul.
    store.correctRound(0)
    store.goTo('bids')
    store.bid(0)
    expect(selected.value).toBe(0)
    expect(state.lastTable).toEqual(['Léa', 'Paul', 'Hugo', 'Inès'])
  })

  it("garde le même donneur, puis passe la donne au voisin", () => {
    store.start(players, { ...state.settings, fromCards: 1, toCards: 5 })
    playRound(1, 0, 0)
    store.nextRound()
    playRound(1, 1, 0)
    const dealer = () => names()[dealerIndex(state.current!)]
    expect(dealer()).toBe('Hugo')
    store.join('Paul', 0)
    expect(dealer()).toBe('Hugo')
    store.nextRound()
    expect(dealer()).toBe('Inès')
  })

  it("s'annule, et refuse un joueur déjà assis", () => {
    playRound(1, 0, 0)
    store.join('léa', 0)
    expect([names().length, state.crew]).toEqual([3, []])
    store.join('Paul', 2)
    store.undo()
    expect([names(), state.lastTable]).toEqual([['Léa', 'Hugo', 'Inès'], ['Léa', 'Hugo', 'Inès']])
  })
})

describe('fin de partie et correction', () => {
  it("range la partie dans l'historique", () => {
    playRound(1, 0, 0)
    store.nextRound()
    playRound(1, 1, 0)
    store.nextRound()
    expect(state.current!.rounds).toHaveLength(2)
    const id = store.finish()
    expect([state.current, state.history.map((g) => g.id)]).toEqual([null, [id]])
  })

  it('termine en pleine manche sans compter celle qui est commencée', () => {
    expect(store.canStop.value).toBe(false)
    playRound(1, 0, 0)
    store.nextRound()
    store.bid(2)
    expect(store.canStop.value).toBe(true)
    const id = store.stop()
    expect(state.current).toBeNull()
    expect(state.history).toMatchObject([{ id, phase: 'score', rounds: { length: 1 } }])
    expect(totals(state.history[0]!)).toEqual([20, 10, 10])
  })

  it('ne termine pas sur une manche corrigée incohérente', () => {
    playRound(1, 0, 0)
    store.correctRound(0)
    expect(store.canStop.value).toBe(true)
    store.act((_, round) => changeTricks(round, 0, -1))
    expect(store.canStop.value).toBe(false)
  })

  it("abandonne une partie, mais laisse dans l'historique celle qui y était déjà", () => {
    playRound(1, 0, 0)
    store.discard()
    expect([state.current, state.history]).toEqual([null, []])
    store.start(players, state.settings)
    playRound(1, 0, 0)
    store.resume(store.finish(), 0)
    store.act((_, round) => changeTricks(round, 0, -1))
    expect(store.isLogged.value).toBe(true)
    store.discard()
    expect(totals(state.history[0]!)).toEqual([20, 10, 10])
  })

  it("garde l'original tant que la correction n'est pas validée", () => {
    playRound(1, 0, 0)
    const id = store.finish()
    store.resume(id, 0)
    store.act((_, round) => changeTricks(round, 0, -1))
    expect(totals(state.history[0]!)).toEqual([20, 10, 10])
    expect(store.wouldLoseGame.value).toBe(false)
    store.start(players, state.settings)
    expect(state.history).toHaveLength(1)
    expect(store.wouldLoseGame.value).toBe(true)
  })

  it("une partie de l'historique que l'on poursuit redevient une partie en cours", () => {
    playRound(1, 0, 0)
    store.resume(store.finish(), 0)
    store.validateRound()
    expect(store.isCorrection.value).toBe(true)
    store.nextRound()
    expect([store.isCorrection.value, store.wouldLoseGame.value]).toEqual([false, true])
    playRound(1, 1, 0)
    store.finish()
    expect(state.history.map((g) => g.rounds.length)).toEqual([2])
  })

  it('une partie corrigée garde sa date et sa place', () => {
    playRound(1, 0, 0)
    const id = store.finish()
    state.history[0]!.finishedAt = '2026-12-01T12:00:00.000Z'
    store.start(players, state.settings)
    playRound(1, 0, 0)
    store.finish()
    store.resume(id, 0)
    store.act((_, round) => {
      changeTricks(round, 0, -1)
      changeTricks(round, 1, 1)
    })
    store.validateRound()
    store.finish()
    expect(state.history).toHaveLength(2)
    expect(state.history[1]).toMatchObject({ id, finishedAt: '2026-12-01T12:00:00.000Z' })
    expect(totals(state.history[1]!)).toEqual([-10, -10, 10])
  })
})

describe("équipage proposé pour une nouvelle partie", () => {
  const names = () => store.suggestedPlayers().map((p) => p.name)
  beforeEach(() => ['Zoé', 'Léa', 'Hugo', 'Inès'].forEach((name) => store.addToCrew(name)))

  it("reprend la dernière tablée, dans l'ordre, même si la partie a été supprimée", () => {
    playRound(1, 0, 0)
    store.remove(store.finish())
    expect(names()).toEqual(['Léa', 'Hugo', 'Inès'])
  })

  it('oublie un joueur retiré de la liste', () => {
    store.removeFromCrew('Hugo')
    expect(names()).toEqual(['Léa', 'Inès'])
  })

  it('propose tous les joueurs connus quand aucune partie ne sert de modèle', () => {
    state.current = null
    state.lastTable = []
    expect(names()).toEqual(['Zoé', 'Léa', 'Hugo', 'Inès'])
  })
})

describe('restauration', () => {
  /** Ce que contiendrait un fichier fait maintenant. */
  const saved = () => JSON.parse(JSON.stringify(state)) as typeof state

  it('rend à un nouveau téléphone la partie en cours, les joueurs, la tablée et les réglages', () => {
    state.crew = [...players]
    playRound(1, 0, 0)
    store.nextRound()
    store.bid(1)
    const backup = saved()
    Object.assign(state, defaultState())
    expect(store.restore(backup)).toEqual({ added: 1, resumed: true, waiting: null })
    expect(state.current!.rounds).toHaveLength(2)
    expect([selected.value, state.lastTable, state.settings.toCards]).toEqual([1, ['Léa', 'Hugo', 'Inès'], 2])
    expect(state.crew).toHaveLength(3)
  })

  it('laisse la partie ouverte, son annulation et ses réglages', () => {
    const backup = { ...saved(), settings: { ...state.settings, toCards: 7 } }
    store.discard()
    store.start(players, { ...state.settings, fromCards: 1, toCards: 2 })
    store.bid(1)
    const open = state.current!.id
    expect(store.restore(backup).waiting?.kind).toBe('other')
    expect([state.current!.id, store.canUndo.value, state.settings.toCards, selected.value]).toEqual([open, true, 2, 1])
  })

  it('donne une autre couleur au joueur restauré si la sienne est prise', () => {
    state.crew = [{ name: 'Léa', color: '#d4472f' }]
    store.restore({ ...saved(), crew: [{ name: 'Tom', color: '#d4472f' }, { name: 'Zoé', color: '#2b6fc2' }, { name: 'léa', color: '#2a2f36' }] })
    expect(state.crew.map(({ name }) => name)).toEqual(['Léa', 'Tom', 'Zoé'])
    expect(new Set(state.crew.map(({ color }) => color)).size).toBe(3)
  })
})
