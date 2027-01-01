import { describe, expect, it } from 'vitest'
import { backupName, mergeGames, readBackup, writeBackup } from './backup'
import { createRound } from './domain/round'
import type { Game } from './domain/types'
import { defaultState as mindUpState } from './games/mind-up/storage'
import { defaultState } from './stores/storage'

const game = (id: string, day: number, finished = true): Game => {
  const date = `2027-01-0${day}T12:00:00.000Z`
  const { settings } = defaultState()
  return {
    id, startedAt: date, finishedAt: finished ? date : null, settings,
    players: ['Léa', 'Tom'].map((name) => ({ name, color: '#000' })),
    rounds: [{ ...createRound(1, 2), endedAt: null }], plan: [1, 2], dealer: 0, editing: null, phase: finished ? 'score' : 'bids',
  }
}
const now = new Date(2027, 0, 5, 12)
const ids = (games: Game[]) => games.map(({ id }) => id)

describe('fichier de sauvegarde', () => {
  it('se relit à l\'identique', () => {
    const skullKing = { ...defaultState(), history: [game('a', 1)], current: game('b', 2, false), crew: [{ name: 'Léa', color: '#000' }], lastTable: ['Léa'] }
    expect(readBackup(writeBackup(skullKing, mindUpState(), now))).toEqual({ skullKing, mindUp: mindUpState(), unreadable: 0 })
  })
  it('compte les parties illisibles sans perdre les autres', () => {
    const skullKing = { ...defaultState(), history: [game('a', 1), { id: 'x' } as Game] }
    const backup = readBackup(writeBackup(skullKing, mindUpState(), now))
    expect(backup).toMatchObject({ unreadable: 1, skullKing: { history: [{ id: 'a' }] } })
  })
  it.each(['', '{', 'null', '42', '[]', '{"app":"autre","format":1,"games":{}}', '{"app":"ludii","games":{}}', '{"app":"ludii","format":1,"games":null}'])('refuse %s', (text) =>
    expect(readBackup(text)).toBe('not-a-backup'))
  it("signale un fichier d'une version plus récente", () => expect(readBackup('{"app":"ludii","format":2,"games":{}}')).toBe('too-recent'))
  it('porte la date du jour', () => expect(backupName(now)).toBe('ludii-2027-01-05.json'))
})

describe('restauration', () => {
  it('ajoute les parties manquantes, la plus récente en premier', () => {
    const merged = mergeGames({ current: null, history: [game('b', 2)] }, { current: null, history: [game('c', 3), game('b', 2), game('a', 1)] })
    expect(ids(merged.history)).toEqual(['c', 'b', 'a'])
    expect(merged.added).toBe(2)
  })
  it('garde la version du téléphone quand la partie existe des deux côtés', () => {
    const here = game('a', 1)
    const merged = mergeGames({ current: null, history: [here] }, { current: null, history: [{ ...here, dealer: 1 }] })
    expect(merged).toMatchObject({ current: null, history: [here], added: 0, waiting: null })
  })
  it('ne remplace jamais la partie en cours', () => {
    const here = game('a', 1, false)
    expect(mergeGames({ current: here, history: [] }, { current: game('b', 2, false), history: [] })).toMatchObject({ current: { id: 'a' }, history: [], added: 0, resumed: false, waiting: { kind: 'other', rounds: 1 } })
  })
  it('reprend la partie en cours si la place est libre', () => {
    expect(mergeGames({ current: null, history: [] }, { current: game('b', 2, false), history: [] })).toMatchObject({ current: { id: 'b' }, added: 1 })
  })
  it('ne rouvre pas une partie terminée depuis', () => {
    expect(mergeGames({ current: null, history: [game('a', 1)] }, { current: game('a', 1, false), history: [] })).toMatchObject({ current: null, added: 0 })
  })
  it('reprend une partie rouverte du carnet, avec ses nouvelles manches', () => {
    const longer = { ...game('a', 1, false), dealer: 1 }
    expect(mergeGames({ current: null, history: [] }, { current: longer, history: [game('a', 1)] })).toMatchObject({ current: longer, history: [{ id: 'a' }], added: 1, resumed: true })
  })
  it('signale la version terminée de la partie ouverte, sans la ranger à côté', () => {
    const merged = mergeGames({ current: game('a', 1, false), history: [] }, { current: null, history: [game('a', 1), game('b', 2)] })
    expect(merged).toMatchObject({ current: { id: 'a' }, history: [{ id: 'b' }], added: 1, waiting: { kind: 'same', rounds: 1 } })
  })
  it('signale une version plus avancée de la partie ouverte', () => {
    const here = game('a', 1, false)
    const further = { ...here, rounds: [...here.rounds, ...here.rounds] }
    expect(mergeGames({ current: here, history: [] }, { current: further, history: [] })).toMatchObject({ current: here, added: 0, waiting: { kind: 'same', rounds: 2 } })
  })
  it('reprend une partie rouverte du carnet à la seconde restauration, une fois la place libre', () => {
    const further = { ...game('a', 1, false), dealer: 1 }
    const file = { current: further, history: [game('a', 1)] }
    const first = mergeGames({ current: game('b', 2, false), history: [] }, file)
    expect(first).toMatchObject({ history: [], added: 0, waiting: { kind: 'other' } })
    expect(mergeGames({ current: null, history: [game('b', 2)] }, file)).toMatchObject({ current: further, added: 1, resumed: true })
  })
  it("ne signale rien si l'on restaure la partie déjà ouverte", () => {
    const here = game('a', 1, false)
    expect(mergeGames({ current: here, history: [] }, { current: here, history: [] })).toMatchObject({ added: 0, waiting: null })
  })
})
