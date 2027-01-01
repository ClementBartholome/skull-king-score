import { describe, expect, it } from 'vitest'
import { bonusCap, canUseHarry, changeTricks, createRound, cycleBonus, joinTable, setBid } from './round'
import { cardsPerRound } from './rules'
import { isRoundValid, scorePlayer, scoreRound, standings, totals, trickGap } from './scoring'
import type { BonusKey, Game, GameSettings, PlayerRound, Round } from './types'

const settings = (patch: Partial<GameSettings> = {}): GameSettings => ({
  scoring: 'skull-king',
  bonusOnMiss: false,
  fromCards: 1,
  toCards: 10,
  advancedCards: true,
  piratePowers: true,
  extension: true,
  ...patch,
})

function round(cards: number, ...entries: Partial<PlayerRound>[]): Round {
  const r = createRound(cards, entries.length)
  entries.forEach((entry, i) => Object.assign(r.entries[i]!, entry))
  return r
}

const total = (r: Round, index = 0, s = settings()): number => scorePlayer(r, index, s).total

describe('score Skull King, exemples du livret', () => {
  it.each([
    ['Félix : mise 3, remporte 3', 3, 3, 3, 60],
    ['Pauline : mise 2, remporte 4', 4, 2, 4, -20],
    ['Suzie : mise zéro tenue à 7 cartes', 7, 0, 0, 70],
    ['Félix : mise zéro ratée à 9 cartes', 9, 0, 2, -90],
  ])('%s', (_, cards, bid, tricks, expected) => {
    expect(total(round(cards, { bid, tricks }))).toBe(expected)
  })

  it('Pippa : une Sirène prend Skull King et un 14 jaune (+50)', () => {
    const r = round(3, { bid: 1, tricks: 1, bonuses: { colored14: 1, skullKing: 1 } })
    expect(scorePlayer(r, 0, settings())).toMatchObject({ base: 20, bonus: 50, total: 70 })
  })
})

describe('score Rascal, exemples du livret', () => {
  const rascal = settings({ scoring: 'rascal' })
  it('coup direct, frappe à revers, échec cuisant à 4 cartes', () => {
    const r = round(4, { bid: 1, tricks: 1 }, { bid: 0, tricks: 1 }, { bid: 4, tricks: 2 })
    expect(scoreRound(r, rascal).map((s) => s.total)).toEqual([40, 20, 0])
  })
  it('les bonus suivent la même part', () => {
    const bonuses = { pirate: 1 }
    expect(total(round(4, { bid: 1, tricks: 1, bonuses }), 0, rascal)).toBe(70)
    expect(total(round(4, { bid: 2, tricks: 1, bonuses }), 0, rascal)).toBe(35)
    expect(total(round(4, { bid: 3, tricks: 1, bonuses }), 0, rascal)).toBe(0)
  })
})

describe('score Rascal, cas particuliers', () => {
  const rascal = settings({ scoring: 'rascal', bonusOnMiss: true })
  it("à un pli d'écart, ni 7 ni 8 ni Butin", () => {
    const r = round(4, { bid: 2, tricks: 1, bonuses: { eight: 2, seven: 1 } }, { bid: 1 })
    r.loot = [[0, 1]]
    expect(scoreRound(r, rascal).map((s) => s.total)).toEqual([20, 40])
  })
  it('le réglage « bonus sur pari raté » ne change rien', () => {
    expect(total(round(4, { bid: 3, tricks: 1, bonuses: { pirate: 1 } }), 0, rascal)).toBe(0)
  })
})

describe('bonus', () => {
  it.each([
    ['colored14', 10],
    ['black14', 20],
    ['mermaid', 20],
    ['pirate', 30],
    ['skullKing', 40],
    ['firstMate', 30],
    ['leviathan', 20],
    ['seven', -5],
    ['eight', 5],
  ] as const)('%s vaut %i', (key, points) => {
    expect(scorePlayer(round(5, { bid: 1, bonuses: { [key]: 1 } }), 0, settings()).bonus).toBe(points)
  })

  it('pari raté : comptés ou non selon le réglage de la partie', () => {
    const r = round(5, { bid: 2, tricks: 1, bonuses: { pirate: 1, black14: 1 } })
    expect(total(r)).toBe(-10)
    expect(total(r, 0, settings({ bonusOnMiss: true }))).toBe(40)
  })

  it("les 7 et 8 de l'extension exigent toujours un pari tenu", () => {
    const r = round(5, { bid: 2, tricks: 1, bonuses: { seven: 1, eight: 2 } })
    expect(total(r, 0, settings({ bonusOnMiss: true }))).toBe(-10)
  })

  it('sont ignorés sans pli remporté', () => {
    expect(total(round(5, { bid: 0, tricks: 0, bonuses: { pirate: 2 } }))).toBe(50)
  })

  it('le Casier de Davy Jones compte aussi sans pli remporté', () => {
    expect(total(round(5, { bid: 0, tricks: 0, bonuses: { leviathan: 2 } }))).toBe(90)
  })

  it.each([
    [{}, { pirate: 7, firstMate: 1, leviathan: 3, seven: 4 }],
    [{ advancedCards: false }, { pirate: 7, firstMate: 1, leviathan: 1, seven: 4 }],
    [{ extension: false }, { pirate: 6, firstMate: 0, leviathan: 0, seven: 0 }],
  ])('maximum par manche avec %o', (patch, expected) => {
    const r = round(5, { bid: 1 })
    for (const [key, max] of Object.entries(expected)) expect(bonusCap(r, 0, key as BonusKey, settings(patch))).toBe(max)
  })

  it('un seul joueur à la fois peut détenir le 14 noir', () => {
    const r = round(5, { bid: 1 }, { bid: 1 })
    cycleBonus(r, 0, 'black14', settings())
    cycleBonus(r, 1, 'black14', settings())
    expect(r.entries.map((e) => e.bonuses.black14)).toEqual([1, 0])
    cycleBonus(r, 0, 'black14', settings())
    expect(r.entries[0]!.bonuses.black14).toBe(0)
  })
})

describe('Butin', () => {
  it('rapporte 20 points aux deux alliés si les deux paris sont tenus', () => {
    const r = round(3, { bid: 1 }, { bid: 0 }, { bid: 2 })
    r.loot = [[0, 1]]
    expect(scoreRound(r, settings()).map((s) => s.bonus)).toEqual([20, 20, 0])
  })
  it("ne rapporte rien si l'un des deux échoue, même avec les bonus sur pari raté", () => {
    const r = round(3, { bid: 1 }, { bid: 0, tricks: 1 })
    r.loot = [[0, 1]]
    expect(scoreRound(r, settings({ bonusOnMiss: true })).map((s) => s.bonus)).toEqual([0, 0])
  })
})

describe('pouvoirs des pirates', () => {
  it('Harry change le pari en cours de manche, et les plis préremplis suivent', () => {
    const r = round(5, { bid: 1, harry: 1 })
    expect(scorePlayer(r, 0, settings())).toMatchObject({ bid: 2, tricks: 2, total: 40 })
  })
  it('Harry transforme un pari en pari zéro', () => {
    expect(total(round(6, { bid: 1, harry: -1, tricks: 0 }))).toBe(60)
  })
  it('Harry reste entre zéro et le nombre de cartes', () => {
    const r = round(2, { bid: 0 }, { bid: 2 })
    expect([canUseHarry(r, 0, -1), canUseHarry(r, 0, 1), canUseHarry(r, 1, 1)]).toEqual([false, true, false])
  })
  it("corriger un pari annule Harry s'il ne peut plus s'appliquer", () => {
    const r = round(3, { bid: 1, harry: -1 })
    setBid(r, 0, 2)
    expect(r.entries[0]).toMatchObject({ bid: 2, harry: -1 })
    setBid(r, 0, 0)
    expect(r.entries[0]).toMatchObject({ bid: 0, harry: 0 })
  })
  it('Rascal gagne ou perd sa mise', () => {
    expect(total(round(5, { bid: 1, wager: 20 }))).toBe(40)
    expect(total(round(5, { bid: 1, tricks: 2, wager: 20 }))).toBe(-30)
  })
})

describe('nombre de plis', () => {
  it('doit correspondre aux cartes distribuées, moins les plis détruits', () => {
    const r = round(5, { bid: 2 }, { bid: 2 }, { bid: 2 })
    expect([trickGap(r), isRoundValid(r)]).toEqual([-1, false])
    changeTricks(r, 0, -1)
    expect(isRoundValid(r)).toBe(true)
    r.destroyed = 1
    expect(isRoundValid(r)).toBe(false)
  })
  it('à deux, Barbe Grise peut remporter le reste', () => {
    expect(isRoundValid(round(5, { bid: 1 }, { bid: 2 }))).toBe(true)
    expect(isRoundValid(round(5, { bid: 3 }, { bid: 3 }))).toBe(false)
  })
})

describe('manches', () => {
  it('peuvent démarrer à 3 cartes', () => {
    expect(cardsPerRound(settings({ fromCards: 3 }), 5)).toEqual([3, 4, 5, 6, 7, 8, 9, 10])
  })
  it('sont plafonnées quand le paquet ne suffit pas', () => {
    const base = settings({ advancedCards: false, extension: false })
    expect(cardsPerRound(base, 8).slice(-3)).toEqual([8, 8, 8])
    expect(cardsPerRound(settings(), 9).at(-1)).toBe(10)
  })
})

describe('classement', () => {
  const game: Game = {
    id: 'x',
    startedAt: '',
    finishedAt: null,
    players: ['A', 'B', 'C'].map((name) => ({ name, color: '#000' })),
    settings: settings(),
    rounds: [round(1, { bid: 1 }, { bid: 0 }, { bid: 0 }), round(2, { bid: 2 }, { bid: 0 }, { bid: 0 })],
    plan: [],
    dealer: 0,
    editing: null,
    phase: 'play',
  }
  it('ignore la manche en cours de saisie', () => {
    expect(totals(game)).toEqual([20, 10, 10])
    expect(totals({ ...game, phase: 'score' })).toEqual([60, 30, 30])
  })
  it('donne le même rang aux ex æquo', () => {
    expect(standings(game).map((s) => s.rank)).toEqual([1, 2, 2])
  })
})

describe('joueur arrivé en retard', () => {
  const game = (r: Round, ...names: string[]): Game => ({
    id: 'a', startedAt: '', finishedAt: null, players: names.map((name) => ({ name, color: '#000' })),
    settings: settings(), rounds: [r], plan: [9, 10, 10], dealer: 0, editing: null, phase: 'score',
  })
  const late = { name: 'Paul', color: '#111' }

  it("décale les alliances de Butin et n'attribue rien au retardataire", () => {
    const r = round(3, { bid: 1 }, { bid: 2 })
    r.loot.push([0, 1])
    const g = game(r, 'Ana', 'Bob')
    joinTable(g, late, 0)
    expect(g.rounds[0]!.loot).toEqual([[0, 2]])
    expect(totals(g)).toEqual([40, 0, 60])
  })
  it('garde Barbe Grise pour une manche jouée à deux', () => {
    const r = round(3, { bid: 1 }, { bid: 1 })
    joinTable(game(r, 'Ana', 'Bob'), late, 1)
    expect([trickGap(r), isRoundValid(r)]).toEqual([1, true])
  })
  it('plafonne les manches à venir si le paquet ne suffit plus', () => {
    const g = game(round(9, ...Array.from({ length: 9 }, () => ({ bid: 1 }))), ...'ABCDEFGHI')
    joinTable(g, late, 8)
    expect(g.plan).toEqual([9, 9, 9])
  })
})
