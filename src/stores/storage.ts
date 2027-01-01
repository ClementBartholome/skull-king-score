import { cardsPerRound, MAX_CARDS, MAX_PLAYERS, MIN_PLAYERS } from '../domain/rules'
import type { Game, GameSettings, Player, Round } from '../domain/types'

export const STORAGE_KEY = 'skull-king-score:v1'

export interface AppState {
  current: Game | null
  history: Game[]
  /** Les joueurs déjà connus, pour ne pas ressaisir les prénoms. */
  crew: Player[]
  /** Prénoms de la dernière tablée, dans l'ordre. Gardés à part pour survivre à la suppression de la partie. */
  lastTable: string[]
  settings: GameSettings
}

export const defaultState = (): AppState => ({
  current: null,
  history: [],
  crew: [],
  lastTable: [],
  settings: {
    scoring: 'skull-king',
    bonusOnMiss: false,
    fromCards: 1,
    toCards: 10,
    advancedCards: true,
    piratePowers: true,
    extension: true,
  },
})

const isCount = (value: unknown, max: number): value is number => Number.isInteger(value) && (value as number) >= 0 && (value as number) <= max
const isDate = (value: unknown): boolean => typeof value === 'string' && !Number.isNaN(Date.parse(value))
const isPlayer = (value: unknown): value is Player =>
  typeof (value as Player | null)?.name === 'string' && typeof (value as Player).color === 'string'

function isRound(value: unknown, playerCount: number): value is Round {
  const round = value as Round | null
  return (
    !!round &&
    isCount(round.cards, MAX_CARDS) &&
    isCount(round.destroyed, MAX_CARDS) &&
    Array.isArray(round.entries) &&
    round.entries.length === playerCount &&
    round.entries.every((e) => !!e && (e.bid === null || isCount(e.bid, MAX_CARDS)) && (e.tricks === null || isCount(e.tricks, MAX_CARDS)) && !!e.bonuses) &&
    Array.isArray(round.loot) &&
    round.loot.every((pair) => Array.isArray(pair) && pair.length === 2 && pair.every((i) => isCount(i, playerCount - 1)))
  )
}

function isGame(value: unknown): value is Game {
  const game = value as Game | null
  return (
    !!game &&
    typeof game.id === 'string' &&
    isDate(game.startedAt) &&
    (game.finishedAt === null || isDate(game.finishedAt)) &&
    ['bids', 'play', 'score'].includes(game.phase) &&
    Array.isArray(game.players) &&
    game.players.length >= MIN_PLAYERS &&
    game.players.length <= MAX_PLAYERS &&
    game.players.every(isPlayer) &&
    !!game.settings &&
    isCount(game.settings.fromCards, MAX_CARDS) &&
    isCount(game.settings.toCards, MAX_CARDS) &&
    Array.isArray(game.rounds) &&
    game.rounds.length > 0 &&
    game.rounds.every((round) => isRound(round, game.players.length))
  )
}

/** Complète une partie enregistrée par une version précédente de l'app. */
function upgradeGame(game: Game): Game {
  const plan = Array.isArray(game.plan) && game.plan.length >= game.rounds.length && game.plan.every((cards) => isCount(cards, MAX_CARDS))
  return {
    ...game,
    rounds: game.rounds.map((round) => ({ ...round, endedAt: isDate(round.endedAt) ? round.endedAt : null })),
    plan: plan ? game.plan : cardsPerRound(game.settings, game.players.length),
    dealer: isCount(game.dealer, game.players.length - 1) ? game.dealer : 0,
    editing: game.phase !== 'score' && isCount(game.editing, game.rounds.length - 1) ? game.editing : null,
  }
}

function cleanSettings(saved: Partial<GameSettings> | undefined, defaults: GameSettings): GameSettings {
  const settings = { ...defaults, ...saved }
  const { fromCards, toCards } = settings
  const valid = isCount(fromCards, MAX_CARDS) && isCount(toCards, MAX_CARDS) && fromCards >= 1 && fromCards <= toCards
  return valid ? settings : { ...settings, fromCards: defaults.fromCards, toCards: defaults.toCards }
}

/** Des données illisibles ne doivent jamais empêcher l'app de s'ouvrir. */
export function parseState(raw: string | null): AppState {
  const state = defaultState()
  if (!raw) return state
  try {
    const saved = JSON.parse(raw) as Partial<AppState>
    const current = isGame(saved.current) ? upgradeGame(saved.current) : null
    const history = Array.isArray(saved.history) ? saved.history.filter(isGame).map(upgradeGame) : []
    return {
      current,
      history,
      crew: Array.isArray(saved.crew) ? saved.crew.filter(isPlayer) : [],
      // Absent des sauvegardes de la première version : on le déduit alors de la dernière partie.
      lastTable: Array.isArray(saved.lastTable)
        ? saved.lastTable.filter((name) => typeof name === 'string')
        : ((current ?? history[0])?.players.map((p) => p.name) ?? []),
      settings: cleanSettings(saved.settings, state.settings),
    }
  } catch {
    return state
  }
}

export function loadState(): AppState {
  try {
    return parseState(localStorage.getItem(STORAGE_KEY))
  } catch {
    return defaultState()
  }
}

/** Renvoie `false` si le navigateur refuse d'écrire (stockage plein ou bloqué) : la partie ne vit alors qu'en mémoire. */
export function saveState(state: AppState): boolean {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
    return true
  } catch {
    return false
  }
}
