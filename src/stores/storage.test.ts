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
