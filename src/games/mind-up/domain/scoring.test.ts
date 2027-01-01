import { describe, expect, it } from 'vitest'
import { areObjectivesValid, OBJECTIVES, objectiveStatus } from './objectives'
import { handSize, isRoundValid, scorePlayer, standings } from './scoring'
import type { CardColor, ObjectiveId, PlayerRound, Round } from './types'

const LETTERS: Record<string, CardColor> = { o: 'orange', b: 'blue', r: 'pink', v: 'green', p: 'purple' }

/** Une main écrite en abrégé, une lettre par carte : o(range), b(leu), r(ose), v(ert), p (violet). */
const hand = (cards: string, bonus = 0): PlayerRound => ({ cards: [...cards].map((c) => LETTERS[c]!), bonus, announced: null })
const announced = (total: number): PlayerRound => ({ cards: [], bonus: 0, announced: total })
const round = (entries: PlayerRound[], objectives: ObjectiveId[] = []): Round => ({ order: [2, 4, 1, 5, 3], objectives, entries, decided: {} })

const CHRISTINE = hand('ppbvooo', 1)

describe('décompte', () => {
  it('exemple du livret : Christine marque 24 points, plus 1 de bonus', () => {
    expect(scorePlayer(round([CHRISTINE]), 0)).toMatchObject({ columns: 24, bonus: 1, objectives: 0, total: 25 })
  })

  it('une couleur déjà présente rejoint sa colonne, même plus tard', () => {
    expect(scorePlayer(round([hand('pbp')]), 0).columns).toBe(2 * 2 + 4)
  })

  it('ajoute les objectifs remplis, bonus et malus', () => {
    expect(scorePlayer(round([CHRISTINE], ['orange-1-or-3']), 0).total).toBe(27)
    expect(scorePlayer(round([CHRISTINE], ['orange-1-or-3', 'exactly-3']), 0).total).toBe(25)
  })

  it('un total annoncé est repris tel quel, objectifs compris', () => {
    expect(scorePlayer(round([announced(-3)], ['three-colors']), 0).total).toBe(-3)
  })
})

describe('objectifs', () => {
  const met = (id: ObjectiveId, mine: string, ...others: string[]) => objectiveStatus(round([hand(mine), ...others.map((h) => hand(h))]), id, 0) === 'met'

  it.each<[ObjectiveId, string, string]>([
    ['orange-1-or-3', 'obb', 'oobb'],
    ['orange-1-or-3', 'ooob', 'bbb'],
    ['orange-low-column', 'ob', 'bo'],
    ['orange-low-column', 'bvo', 'bbb'],
    ['blue-2-or-4', 'bbo', 'bbbo'],
    ['blue-2-or-4', 'bbbb', 'ooo'],
    ['blue-dominant', 'bboo', 'boo'],
    ['green-last', 'obvv', 'ovvb'],
    ['green-last', 'v', 'obb'],
    ['green-high-column', 'ov', 'vo'],
    ['green-high-column', 'obrv', 'obv'],
    ['purple-over-orange', 'ppoo', 'poo'],
    ['purple-over-orange', 'bbb', 'obb'],
    ['five-colors', 'obrvp', 'obrvv'],
    ['three-colors', 'obr', 'obrv'],
    ['exactly-3', 'ooobbbb', 'oobbbb'],
    ['exactly-4', 'oooob', 'ooooob'],
  ])('%s : rempli avec %s, pas avec %s', (id, yes, no) => {
    expect(met(id, yes)).toBe(true)
    expect(met(id, no)).toBe(false)
  })

  it.each<[ObjectiveId, string, string[], boolean]>([
    ['pink-most', 'rr', ['rr', 'r'], true],
    ['pink-most', 'r', ['rr'], false],
    ['pink-most', 'oo', ['bb'], false],
    ['purple-most', 'pp', ['p'], true],
    ['purple-most', 'oo', ['bb'], false],
    ['pink-fewest', 'oo', ['bb', 'r'], true],
    ['pink-fewest', 'rr', ['r'], false],
  ])('%s : %s face à %j', (id, mine, others, expected) => {
    expect(met(id, mine, ...others)).toBe(expected)
  })

  it('laisse la table trancher quand un adversaire n’a donné que son total', () => {
    const r = round([hand('rr'), hand('r'), announced(20)], ['pink-most'])
    expect(scorePlayer(r, 0)).toMatchObject({ objectives: 0, undecided: ['pink-most'] })
    expect(scorePlayer(r, 1).undecided).toEqual([])
    r.decided = { 'pink-most': [0] }
    expect(scorePlayer(r, 0)).toMatchObject({ objectives: 2, undecided: [] })
  })

  it('le jeu compte 14 objectifs, deux par lettre', () => {
    expect(OBJECTIVES).toHaveLength(14)
    for (const letter of 'ABCDEFG') expect(OBJECTIVES.filter((o) => o.letter === letter)).toHaveLength(2)
  })

  it('refuse deux objectifs de même lettre, et plus de cinq objectifs', () => {
    expect(areObjectivesValid(['pink-most', 'blue-dominant'])).toBe(true)
    expect(areObjectivesValid(['pink-most', 'pink-fewest'])).toBe(false)
    expect(areObjectivesValid(['orange-1-or-3', 'blue-2-or-4', 'pink-most', 'green-last', 'purple-most', 'five-colors'])).toBe(false)
  })
})

describe('manches', () => {
  it('7, 8 puis 9 cartes', () => expect([0, 1, 2].map(handSize)).toEqual([7, 8, 9]))

  it('vérifie le nombre de cartes de chacun', () => {
    expect(isRoundValid(round([CHRISTINE, announced(12)]), 0)).toBe(true)
    expect(isRoundValid(round([CHRISTINE, hand('ooo')]), 0)).toBe(false)
  })

  it('refuse plus de 12 cartes de la même couleur', () => {
    expect(isRoundValid(round([hand('ooooooo'), hand('ooooobb')]), 0)).toBe(true)
    expect(isRoundValid(round([hand('ooooooo'), hand('oooooob')]), 0)).toBe(false)
  })
})

describe('classement', () => {
  const played = (...totals: number[]) => round(totals.map(announced))

  it('la dernière manche départage une égalité', () => {
    expect(standings([played(30, 20, 10), played(20, 30, 10)], 3).map((s) => [s.index, s.rank])).toEqual([[1, 1], [0, 2], [2, 3]])
  })

  it('partage la victoire si l’égalité persiste', () => {
    expect(standings([played(20, 20, 10)], 3).map((s) => s.rank)).toEqual([1, 1, 3])
  })
})
