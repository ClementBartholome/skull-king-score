import type { Game, GameSettings, Player } from '../domain/types'

const KEY = 'skull-king-score:v1'

export interface AppState {
  current: Game | null
  history: Game[]
  /** Les joueurs déjà connus, pour ne pas ressaisir les prénoms. */
  crew: Player[]
  settings: GameSettings
}

export const defaultState = (): AppState => ({
  current: null,
  history: [],
  crew: [],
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

const isGame = (value: unknown): value is Game => {
  const game = value as Game | null
  return !!game && Array.isArray(game.players) && Array.isArray(game.rounds) && game.rounds.length > 0 && !!game.settings
}

/** Des données illisibles ne doivent jamais empêcher l'app de s'ouvrir. */
export function parseState(raw: string | null): AppState {
  const state = defaultState()
  if (!raw) return state
  try {
    const saved = JSON.parse(raw) as Partial<AppState>
    return {
      current: isGame(saved.current) ? saved.current : null,
      history: Array.isArray(saved.history) ? saved.history.filter(isGame) : [],
      crew: Array.isArray(saved.crew) ? saved.crew.filter((p) => typeof p?.name === 'string') : [],
      settings: { ...state.settings, ...saved.settings },
    }
  } catch {
    return state
  }
}

export function loadState(): AppState {
  try {
    return parseState(localStorage.getItem(KEY))
  } catch {
    return defaultState()
  }
}

export function saveState(state: AppState): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(state))
  } catch (error) {
    // Stockage plein ou bloqué (navigation privée) : la partie continue en mémoire.
    console.warn('Sauvegarde impossible', error)
  }
}
