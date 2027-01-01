import { describe, expect, it } from 'vitest'
import type { Match } from './domain/match'
import { defaultState, parseState } from './storage'

const entry = { cards: ['pink'], bonus: 1, announced: null }
const first = { order: [1, 2, 3, 4, 5], objectives: ['pink-most'], entries: [entry, entry, entry], decided: {} }
const match = {
  id: 'a',
  startedAt: '2027-01-01T12:00:00.000Z',
  finishedAt: null,
  players: ['A', 'B', 'C'].map((name) => ({ name, color: '#000' })),
  objectiveMode: 'one',
  rounds: [first],
  phase: 'count',
  editing: null,
} as unknown as Match
const current = (patch: object) => parseState(JSON.stringify({ current: { ...match, ...patch } })).current

describe('sauvegarde de Mind Up', () => {
  it('repart de zéro sur des données absentes ou illisibles', () => {
    for (const raw of [null, '', '{', 'null', '42']) expect(parseState(raw)).toEqual(defaultState())
  })
  it('compte carte par carte tant que la table n\'a pas choisi les totaux', () => {
    expect(parseState(JSON.stringify({ current: match })).announcing).toBe(false)
    expect(parseState(JSON.stringify({ current: match, announcing: true })).announcing).toBe(true)
  })
  it('garde une partie correcte', () => expect(current({})).toEqual(match))
  it("garde la trace d'un retardataire", () => {
    const late = { rounds: [{ ...first, entries: [entry, entry, { cards: [], bonus: 0, announced: null, absent: true }] }] }
    expect(current(late)).toEqual({ ...match, ...late })
  })
  it('accepte une manche en préparation', () => expect(current({ phase: 'setup', rounds: [{ ...first, order: [2] }] })).not.toBeNull())
  it.each([
    { rounds: [] },
    { rounds: [null] },
    { rounds: [{ ...first, order: [2] }] },
    { rounds: [{ ...first, order: [1, 1, 2, 3, 4] }] },
    { rounds: [{ ...first, objectives: ['inconnu'] }] },
    { rounds: [{ ...first, entries: [entry] }] },
    { rounds: [{ ...first, entries: [entry, entry, { ...entry, cards: ['rouge'] }] }] },
    { players: [] },
    { startedAt: 'hier' },
    { phase: 'inconnue' },
    { objectiveMode: 'toString' },
    { editing: 3 },
  ])('écarte %o', (patch) => expect(current(patch)).toBeNull())
})
