import { activeIndex, isSetupDone, type Match, OBJECTIVE_LIMITS, type ObjectiveMode } from './domain/match'
import { areObjectivesValid, OBJECTIVES } from './domain/objectives'
import { handSize, MAX_PLAYERS, MIN_PLAYERS, ROUND_COUNT } from './domain/scoring'
import { COLORS, type ObjectiveId, type PlayerRound, type Round } from './domain/types'

/** À part de Skull King : aucun des deux jeux ne peut abîmer les parties de l'autre. */
export const STORAGE_KEY = 'mind-up:v1'

export interface MindUpState {
  current: Match | null
  history: Match[]
  objectiveMode: ObjectiveMode
  /** La table annonce ses totaux : le décompte s'ouvre sur le clavier. Chaque partie commence carte par carte. */
  announcing: boolean
}

export const defaultState = (): MindUpState => ({ current: null, history: [], objectiveMode: 'one', announcing: false })

const isDate = (value: unknown): boolean => typeof value === 'string' && !Number.isNaN(Date.parse(value))
const isMode = (value: unknown): value is ObjectiveMode => typeof value === 'string' && Object.hasOwn(OBJECTIVE_LIMITS, value)
const isObjective = (value: unknown): value is ObjectiveId => OBJECTIVES.some(({ id }) => id === value)

function isEntry(value: unknown, roundIndex: number): value is PlayerRound {
  const entry = value as PlayerRound | null
  return (
    !!entry &&
    Array.isArray(entry.cards) &&
    entry.cards.length <= handSize(roundIndex) &&
    entry.cards.every((card) => COLORS.includes(card)) &&
    Number.isInteger(entry.bonus) &&
    (entry.absent === undefined || entry.absent === true) &&
    (entry.announced === null || Number.isInteger(entry.announced))
  )
}

function isRound(value: unknown, roundIndex: number, playerCount: number): value is Round {
  const round = value as Round | null
  return (
    !!round &&
    Array.isArray(round.order) &&
    round.order.length <= 5 &&
    new Set(round.order).size === round.order.length &&
    round.order.every((v) => [1, 2, 3, 4, 5].includes(v)) &&
    Array.isArray(round.objectives) &&
    round.objectives.every(isObjective) &&
    areObjectivesValid(round.objectives) &&
    Array.isArray(round.entries) &&
    round.entries.length === playerCount &&
    round.entries.every((entry) => isEntry(entry, roundIndex)) &&
    !!round.decided &&
    Object.values(round.decided).every((winners) => Array.isArray(winners))
  )
}

function isMatch(value: unknown): value is Match {
  const match = value as Match | null
  return (
    !!match &&
    typeof match.id === 'string' &&
    isDate(match.startedAt) &&
    (match.finishedAt === null || isDate(match.finishedAt)) &&
    ['setup', 'count', 'ranking'].includes(match.phase) &&
    isMode(match.objectiveMode) &&
    Array.isArray(match.players) &&
    match.players.length >= MIN_PLAYERS &&
    match.players.length <= MAX_PLAYERS &&
    match.players.every((p) => typeof p?.name === 'string' && typeof p.color === 'string') &&
    Array.isArray(match.rounds) &&
    match.rounds.length > 0 &&
    match.rounds.length <= ROUND_COUNT &&
    match.rounds.every((round, index) => isRound(round, index, match.players.length)) &&
    (match.editing === null || (Number.isInteger(match.editing) && match.editing >= 0 && match.editing < match.rounds.length)) &&
    // Seule la manche en préparation peut ne pas encore avoir son ordre de cartes Score.
    match.rounds.every((round, index) => (match.phase === 'setup' && index === activeIndex(match)) || isSetupDone(round, 'none'))
  )
}

/** Des données illisibles ne doivent jamais empêcher l'app de s'ouvrir. */
export function parseState(raw: string | null): MindUpState {
  const state = defaultState()
  if (!raw) return state
  try {
    const saved = JSON.parse(raw) as Partial<MindUpState>
    return {
      current: isMatch(saved.current) ? saved.current : null,
      history: Array.isArray(saved.history) ? saved.history.filter(isMatch) : [],
      objectiveMode: isMode(saved.objectiveMode) ? saved.objectiveMode : state.objectiveMode,
      announcing: saved.announcing === true,
    }
  } catch {
    return state
  }
}

export function loadState(): MindUpState {
  try {
    return parseState(localStorage.getItem(STORAGE_KEY))
  } catch {
    return defaultState()
  }
}

/** Renvoie `false` si le navigateur refuse d'écrire : la partie ne vit alors qu'en mémoire. */
export function saveState(state: MindUpState): boolean {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
    return true
  } catch {
    return false
  }
}
