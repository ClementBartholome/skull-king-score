import { describe, expect, it } from 'vitest'
import { backupName, mergeCrew, mergeGames, readBackup, writeBackup } from './backup'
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
    expect(merged).toEqual({ current: null, history: [here], added: 0 })
  })
  it('ne remplace jamais la partie en cours', () => {
    const here = game('a', 1, false)
    expect(mergeGames({ current: here, history: [] }, { current: game('b', 2, false), history: [] })).toEqual({ current: here, history: [], added: 0 })
  })
  it('reprend la partie en cours si la place est libre', () => {
    expect(mergeGames({ current: null, history: [] }, { current: game('b', 2, false), history: [] })).toMatchObject({ current: { id: 'b' }, added: 1 })
  })
  it('ne rouvre pas une partie terminée depuis', () => {
    expect(mergeGames({ current: null, history: [game('a', 1)] }, { current: game('a', 1, false), history: [] })).toMatchObject({ current: null, added: 0 })
  })
  it('réunit les joueurs sans doublon', () => {
    const [lea, tom] = [{ name: 'Léa', color: '#111' }, { name: 'Tom', color: '#222' }]
    expect(mergeCrew([lea], [{ name: ' léa', color: '#333' }, tom])).toEqual([lea, tom])
  })
})
