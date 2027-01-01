import { beforeEach, describe, expect, it } from 'vitest'
import { useGameStore } from '../../stores/game'
import { useMindUpStore } from './store'

const store = useMindUpStore()
const players = ['Léa', 'Hugo', 'Inès'].map((name) => ({ name, color: '#000' }))

/** Joue une manche en annonçant les totaux. */
function play(...totals: number[]) {
  store.act((_, round) => (round.order = [1, 2, 3, 4, 5]))
  store.startCount()
  for (const total of totals) {
    store.editEntry((entry) => (entry.announced = total))
    store.countNext()
  }
  store.closeRound()
}

beforeEach(() => {
  useGameStore().state.crew = [...players]
  store.state.history = []
  store.start(players, 'none')
})

describe('partie de Mind Up', () => {
  it('partage la tablée avec Skull King', () => {
    expect(useGameStore().state.lastTable).toEqual(['Léa', 'Hugo', 'Inès'])
    expect(store.suggestedPlayers().map((p) => p.name)).toEqual(['Léa', 'Hugo', 'Inès'])
  })

  it('ne réduit pas une grande tablée de Skull King', () => {
    const table = ['Léa', 'Hugo', 'Inès', 'Karim', 'Bob', 'Zoé', 'Max']
    const shared = useGameStore().state
    shared.lastTable = [...table]
    store.start(players, 'none')
    expect(shared.lastTable).toEqual(table)
    shared.lastTable = []
  })

  it('commence chaque partie carte par carte', () => {
    store.state.announcing = true
    store.start(players, 'none')
    expect(store.state.announcing).toBe(false)
  })

  it('enchaîne trois manches puis range la partie', () => {
    for (const _ of [1, 2, 3]) {
      play(10, 20, 30)
      store.nextRound()
    }
    expect(store.state.current).toMatchObject({ phase: 'ranking', rounds: { length: 3 } })
    const id = store.finish()
    expect(store.state).toMatchObject({ current: null, history: [{ id }] })
  })

  it('termine en pleine manche sans compter celle qui est commencée', () => {
    expect(store.canStop.value).toBe(false)
    play(10, 20, 30)
    store.nextRound()
    expect(store.canStop.value).toBe(true)
    const id = store.stop()
    expect(store.state).toMatchObject({ current: null, history: [{ id, phase: 'ranking', rounds: { length: 1 } }] })
  })

  it('distingue une partie à peine distribuée, même en revenant aux objectifs', () => {
    store.act((_, round) => (round.order = [1, 2, 3, 4, 5]))
    expect(store.isUntouched.value).toBe(true)
    store.startCount()
    store.editEntry((entry) => (entry.announced = 12))
    store.backToSetup()
    expect(store.isUntouched.value).toBe(false)
  })

  it('abandonne une partie sans la ranger', () => {
    play(10, 20, 30)
    store.discard()
    expect(store.state).toMatchObject({ current: null, history: [] })
  })

  it('annule geste par geste, joueur compté compris', () => {
    store.act((_, round) => (round.order = [1, 2, 3, 4, 5]))
    store.startCount()
    store.editEntry((entry) => (entry.announced = 8))
    store.countNext()
    store.undo()
    expect(store.selected.value).toBe(0)
    expect(store.state.current!.rounds[0]!.entries[0]!.announced).toBeNull()
  })

  it("fait entrer un retardataire entre deux manches, et l'annule", () => {
    store.join('Zoé', 2)
    expect(store.state.current!.players).toHaveLength(3)
    play(10, 20, 30)
    store.join('Zoé', 2)
    store.join('zoé', 0)
    expect(store.state.current!.players.map((p) => p.name)).toEqual(['Léa', 'Hugo', 'Inès', 'Zoé'])
    store.undo()
    expect(useGameStore().state.lastTable).toEqual(['Léa', 'Hugo', 'Inès'])
    expect(store.state.current).toMatchObject({ players: { length: 3 }, rounds: [{ entries: { length: 3 } }] })
  })

  it('corrige une manche en commençant par un joueur présent', () => {
    play(10, 20, 30)
    store.join('Zoé', -1)
    store.correctRound(0)
    expect(store.selected.value).toBe(1)
  })

  it('ne clôt pas une manche incomplète', () => {
    play(10, 20)
    expect(store.state.current!.phase).toBe('count')
  })

  it("corrige une partie rangée sans changer sa date ni toucher l'original avant la fin", () => {
    play(10, 20, 30)
    const id = store.finish()
    const { finishedAt } = store.state.history[0]!
    store.resume(id, 0)
    expect([store.isCorrection.value, store.wouldLoseMatch.value]).toEqual([true, false])
    store.editEntry((entry) => (entry.announced = 99))
    expect(store.state.history[0]!.rounds[0]!.entries[0]!.announced).toBe(10)
    store.closeRound()
    store.finish()
    expect(store.state.history).toMatchObject([{ id, finishedAt, rounds: [{ entries: [{ announced: 99 }, {}, {}] }] }])
  })
})

describe('restauration de Mind Up', () => {
  it('reprend la partie en cours au bon joueur, avec son mode de saisie', () => {
    play(10, 5, 3)
    store.nextRound()
    store.act((_, round) => (round.order = [1, 2, 3, 4, 5]))
    store.startCount()
    store.editEntry((entry) => (entry.announced = 4))
    store.countNext()
    const backup = { ...(JSON.parse(JSON.stringify(store.state)) as typeof store.state), announcing: true }
    store.discard()
    store.state.announcing = false
    expect(store.restore(backup)).toEqual({ added: 1, resumed: true, waiting: null })
    expect([store.state.current!.rounds.length, store.selected.value, store.state.announcing]).toEqual([2, 1, true])
  })
})
