import { describe, expect, it } from 'vitest'
import { defaultState, parseState } from './storage'

describe('sauvegarde', () => {
  it('repart de zéro sur des données absentes ou illisibles', () => {
    for (const raw of [null, '', '{', 'null', '42', '"texte"']) expect(parseState(raw)).toEqual(defaultState())
  })
  it('écarte les parties incomplètes et complète les réglages manquants', () => {
    const state = parseState(JSON.stringify({ current: { players: [] }, history: [{}, null], settings: { fromCards: 3 } }))
    expect(state).toMatchObject({ current: null, history: [], settings: { fromCards: 3, toCards: 10 } })
  })
})

describe('sauvegarde altérée', () => {
  const entry = { bid: 1, tricks: null, harry: 0, wager: 0, bonuses: {} }
  const game = {
    id: 'a',
    startedAt: '2027-01-01T12:00:00.000Z',
    finishedAt: null,
    phase: 'play',
    players: [{ name: 'A', color: '#000' }, { name: 'B', color: '#111' }],
    settings: defaultState().settings,
    rounds: [{ cards: 1, destroyed: 0, loot: [], entries: [entry, entry] }],
  }
  const current = (patch: object) => parseState(JSON.stringify({ current: { ...game, ...patch } })).current

  it('déduit la dernière tablée des sauvegardes de la première version', () => {
    const table = (saved: object) => parseState(JSON.stringify(saved)).lastTable
    expect(table({ history: [game] })).toEqual(['A', 'B'])
    expect(table({ history: [game], lastTable: ['B'] })).toEqual(['B'])
  })

  it('garde une partie correcte et complète ce que la première version ne notait pas', () => {
    const upgraded = current({})!
    expect(upgraded).toMatchObject(game)
    expect(upgraded).toMatchObject({ plan: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], dealer: 0, editing: null, rounds: [{ endedAt: null }] })
    expect(current({ ...upgraded, plan: [1, 5], dealer: 1, editing: 0 })).toMatchObject({ plan: [1, 5], dealer: 1, editing: 0 })
    expect(current({ ...upgraded, plan: [], dealer: 9, editing: 4 })).toEqual(upgraded)
  })

  it.each([
    { rounds: [null] },
    { rounds: [{ cards: 1 }] },
    { rounds: [{ ...game.rounds[0], entries: [entry] }] },
    { rounds: [{ ...game.rounds[0], loot: [[0, 5]] }] },
    { players: [] },
    { startedAt: 'hier' },
    { phase: 'inconnue' },
  ])('écarte %o', (patch) => expect(current(patch)).toBeNull())

  it('ramène des réglages absurdes aux valeurs par défaut', () => {
    expect(parseState('{"settings":{"toCards":1000000000}}').settings.toCards).toBe(10)
  })
})
