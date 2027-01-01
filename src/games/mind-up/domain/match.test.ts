import { describe, expect, it } from 'vitest'
import { addCard, canCloseRound, createRound, emptyEntry, isSetupDone, type Match, matchStandings, nextToCount, questions, removeCard, shuffledOrder, toggleObjective, toggleOrder } from './match'
import { matchFeats, playerStats } from './stats'
import type { CardColor, PlayerRound, Round } from './types'

const hand = (...cards: CardColor[]): PlayerRound => ({ cards, bonus: 0, announced: null })
const told = (announced: number): PlayerRound => ({ cards: [], bonus: 0, announced })
const round = (patch: Partial<Round>): Round => ({ order: [1, 2, 3, 4, 5], objectives: [], entries: [told(10), told(20), told(5)], decided: {}, ...patch })
const match = (patch: Partial<Match>): Match => ({
  id: 'a',
  startedAt: '2027-01-01T12:00:00.000Z',
  finishedAt: null,
  players: ['Léa', 'Hugo', 'Inès'].map((name) => ({ name, color: '#000' })),
  objectiveMode: 'one',
  rounds: [round({})],
  phase: 'ranking',
  editing: null,
  ...patch,
})

describe('préparation', () => {
  it('déduit la cinquième carte Score et permet de revenir en arrière', () => {
    expect(toggleOrder([3, 1, 5], 2)).toEqual([3, 1, 5, 2, 4])
    expect(toggleOrder([3, 1, 5, 2, 4], 1)).toEqual([3, 5, 2, 4])
  })
  it('tire au sort les cinq valeurs', () => expect([...shuffledOrder()].sort()).toEqual([1, 2, 3, 4, 5]))
  it("n'accepte qu'un objectif par lettre, et remplace le plus ancien à la limite", () => {
    const same = toggleObjective(['pink-fewest'], 'pink-most', 5)
    expect(same).toEqual(['pink-most'])
    expect(toggleObjective(['pink-most'], 'pink-most', 5)).toEqual([])
    expect(toggleObjective(['pink-most'], 'purple-most', 1)).toEqual(['purple-most'])
  })
  it("attend l'ordre complet et assez d'objectifs", () => {
    expect(isSetupDone(round({}), 'none')).toBe(true)
    expect(isSetupDone(round({}), 'one')).toBe(false)
    expect(isSetupDone(round({ order: [1, 2] }), 'none')).toBe(false)
  })
  it('ne garde les objectifs que dans la variante qui les fixe pour toute la partie', () => {
    const rounds = [round({ objectives: ['pink-most'] })]
    expect(createRound(match({ rounds, objectiveMode: 'fixed' })).objectives).toEqual(['pink-most'])
    expect(createRound(match({ rounds })).objectives).toEqual([])
  })
})

describe('décompte', () => {
  it('limite la main à 7 cartes en première manche, et retire une carte', () => {
    const entry = emptyEntry()
    for (let i = 0; i < 9; i++) addCard(entry, 'pink', 0)
    expect(entry.cards).toHaveLength(7)
    removeCard(entry, 'pink')
    removeCard(entry, 'blue')
    expect(entry.cards).toHaveLength(6)
  })
  it('passe au prochain joueur à compter, en boucle', () => {
    const counting = round({ entries: [emptyEntry(), told(4), emptyEntry()] })
    expect(nextToCount(counting, 0, 0)).toBe(2)
    expect(nextToCount(counting, 0, 2)).toBe(0)
    expect(nextToCount(round({}), 0, 0)).toBe(-1)
  })
  it('demande à la table de trancher quand un total annoncé empêche de comparer', () => {
    const pinks = hand('pink', 'pink', 'pink', 'blue', 'blue', 'green', 'green')
    const counted = round({ objectives: ['pink-most'], entries: [pinks, told(20), told(5)] })
    expect(questions(counted)).toEqual([{ id: 'pink-most', players: [0] }])
    expect(canCloseRound(counted, 0)).toBe(false)
    expect(canCloseRound({ ...counted, decided: { 'pink-most': [] } }, 0)).toBe(true)
  })
})

describe('classement', () => {
  it('ne compte pas la manche en cours, sauf pendant une correction', () => {
    const rounds = [round({}), round({ entries: [told(50), told(0), told(0)] })]
    expect(matchStandings(match({ rounds, phase: 'count' }))[0]).toMatchObject({ index: 1, total: 20 })
    expect(matchStandings(match({ rounds, phase: 'count', editing: 0 }))[0]).toMatchObject({ index: 0, total: 60 })
  })
  it('réunit les statistiques par prénom', () => {
    const other = match({ players: [{ name: 'hugo ', color: '#000' }, { name: 'Léa', color: '#000' }, { name: 'Inès', color: '#000' }] })
    expect(playerStats([match({}), other])).toMatchObject([
      { name: 'Hugo', games: 2, wins: 1, best: 20 },
      { name: 'Léa', games: 2, wins: 1, best: 20 },
      { name: 'Inès', games: 2, wins: 0, best: 5 },
    ])
  })
  it("cite la meilleure manche, mais pas en cas d'égalité", () => {
    expect(matchFeats(match({}))).toEqual([{ kind: 'round', value: 20, name: 'Hugo' }])
    expect(matchFeats(match({ rounds: [round({ entries: [told(20), told(20), told(1)] })] }))).toEqual([])
  })
})
