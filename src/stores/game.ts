import { computed, reactive, ref, watch } from 'vue'
import { createRound } from '../domain/round'
import { cardsPerRound } from '../domain/rules'
import { isRoundValid } from '../domain/scoring'
import type { Game, GameSettings, Player, Round } from '../domain/types'
import { loadState, saveState } from './storage'

const PLAYER_COLORS = ['#d4472f', '#2b6fc2', '#e0a010', '#7a4bb0', '#2a2f36', '#d6679b', '#2fa38d', '#8c5a34', '#7f8f1f', '#5b7a92']
const MAX_UNDO = 60

const state = reactive(loadState())
/** Instantanés de la partie avant chaque geste, du plus ancien au plus récent. */
const past = ref<string[]>([])

watch(state, () => saveState(state), { deep: true })

const schedule = computed(() => (state.current ? cardsPerRound(state.current.settings, state.current.players.length) : []))

function requireGame(): Game {
  if (!state.current) throw new Error('Aucune partie en cours')
  return state.current
}

const currentRound = (game: Game): Round => game.rounds[game.rounds.length - 1]!

/** Modifie la partie en gardant de quoi annuler. */
function act(change: (game: Game, round: Round) => void): void {
  const game = requireGame()
  past.value.push(JSON.stringify({ rounds: game.rounds, phase: game.phase }))
  if (past.value.length > MAX_UNDO) past.value.shift()
  change(game, currentRound(game))
}

/** Le réglage vaut pour toute la partie : les scores des manches déjà jouées suivent. */
function setBonusOnMiss(value: boolean): void {
  requireGame().settings.bonusOnMiss = value
}

function undo(): void {
  const snapshot = past.value.pop()
  if (snapshot) Object.assign(requireGame(), JSON.parse(snapshot))
}

function addToCrew(name: string): Player | null {
  const clean = name.trim().replace(/\s+/g, ' ').slice(0, 20)
  if (!clean) return null
  const known = state.crew.find((p) => p.name.toLocaleLowerCase('fr') === clean.toLocaleLowerCase('fr'))
  if (known) return known
  const color = PLAYER_COLORS.find((c) => !state.crew.some((p) => p.color === c)) ?? PLAYER_COLORS[state.crew.length % PLAYER_COLORS.length]!
  const player = { name: clean, color }
  state.crew.push(player)
  return player
}

function removeFromCrew(name: string): void {
  state.crew = state.crew.filter((p) => p.name !== name)
}

function start(players: Player[], settings: GameSettings): void {
  state.settings = { ...settings }
  past.value = []
  state.current = {
    id: `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`,
    startedAt: new Date().toISOString(),
    finishedAt: null,
    players: players.map((p) => ({ ...p })),
    settings: { ...settings },
    rounds: [createRound(cardsPerRound(settings, players.length)[0]!, players.length)],
    phase: 'bids',
  }
}

const startPlay = (): void => act((game) => (game.phase = 'play'))

function validateRound(): void {
  if (isRoundValid(currentRound(requireGame()))) act((game) => (game.phase = 'score'))
}

function nextRound(): void {
  const cards = schedule.value[requireGame().rounds.length]
  if (cards === undefined) return
  act((game) => {
    game.rounds.push(createRound(cards, game.players.length))
    game.phase = 'bids'
  })
}

const reopenRound = (): void => act((game) => (game.phase = 'play'))

function finish(): string {
  const game = requireGame()
  game.finishedAt = new Date().toISOString()
  state.history.unshift(game)
  state.current = null
  past.value = []
  return game.id
}

/** Reprend une partie terminée pour corriger sa dernière manche. */
function resume(id: string): void {
  const index = state.history.findIndex((g) => g.id === id)
  if (index < 0 || state.current) return
  const [game] = state.history.splice(index, 1)
  past.value = []
  state.current = { ...game!, finishedAt: null, phase: 'play' }
}

function remove(id: string): void {
  state.history = state.history.filter((g) => g.id !== id)
}

const canUndo = computed(() => past.value.length > 0)

export function useGameStore() {
  return { state, schedule, canUndo, act, undo, setBonusOnMiss, addToCrew, removeFromCrew, start, startPlay, validateRound, nextRound, reopenRound, finish, resume, remove }
}
