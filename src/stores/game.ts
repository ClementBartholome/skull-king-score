import { computed, reactive, ref, watch } from 'vue'
import { mergeGames, type Restored } from '../backup'
import { activeIndex, createRound, joinTable, setBid } from '../domain/round'
import { changePlayers, changeSnapshots, cleanName, keyOf } from '../domain/stats'
import { cardsPerRound, MAX_PLAYERS } from '../domain/rules'
import { completedRounds, isRoundValid } from '../domain/scoring'
import type { Game, GameSettings, Phase, Player, Round } from '../domain/types'
import { type AppState, loadState, parseState, saveState, STORAGE_KEY } from './storage'

export const PLAYER_COLORS = ['#d4472f', '#2b6fc2', '#e0a010', '#7a4bb0', '#2a2f36', '#d6679b', '#2fa38d', '#8c5a34', '#7f8f1f', '#5b7a92']
const MAX_UNDO = 60

const state = reactive(loadState())
/** Instantanés de la partie avant chaque geste, du plus ancien au plus récent. */
const past = ref<string[]>([])

/** Aucun joueur sélectionné : pendant la manche, le panneau des bonus est alors replié. */
export const NOBODY = -1
/** Joueur dont on saisit les informations. */
const selected = ref(initialSelection(state.current))
const saveFailed = ref(false)

watch(state, () => (saveFailed.value = !saveState(state)), { deep: true })

// L'app est ouverte dans un autre onglet : on suit ce qu'il enregistre au lieu de l'écraser.
if (typeof window !== 'undefined') {
  window.addEventListener('storage', (event) => {
    if (event.key !== STORAGE_KEY) return
    Object.assign(state, parseState(event.newValue))
    past.value = []
    selected.value = initialSelection(state.current)
  })
}

function initialSelection(game: Game | null): number {
  if (game?.phase === 'play') return NOBODY
  return Math.max(0, game?.rounds.at(-1)?.entries.findIndex((entry) => entry.bid === null) ?? 0)
}

function requireGame(): Game {
  if (!state.current) throw new Error('Aucune partie en cours')
  return state.current
}

const currentRound = (game: Game): Round => game.rounds[activeIndex(game)]!

type Snapshot = Pick<Game, 'players' | 'rounds' | 'phase' | 'plan' | 'dealer' | 'editing'> & { selected: number }

/** Modifie la partie en gardant de quoi annuler. */
function act(change: (game: Game, round: Round) => void): void {
  const game = requireGame()
  const { players, rounds, phase, plan, dealer, editing } = game
  const snapshot: Snapshot = { players, rounds, phase, plan, dealer, editing, selected: selected.value }
  past.value.push(JSON.stringify(snapshot))
  if (past.value.length > MAX_UNDO) past.value.shift()
  change(game, currentRound(game))
}

/** Le réglage vaut pour toute la partie : les scores des manches déjà jouées suivent. */
function setBonusOnMiss(value: boolean): void {
  requireGame().settings.bonusOnMiss = value
}

function undo(): void {
  const snapshot = past.value.pop()
  if (!snapshot) return
  const { selected: index, ...saved } = JSON.parse(snapshot) as Snapshot
  const game = requireGame()
  const joined = game.players.length !== saved.players.length
  Object.assign(game, saved)
  if (joined) state.lastTable = game.players.map((p) => p.name)
  selected.value = index
}

/** Garde la couleur souhaitée si personne ne l'a déjà. */
function addToCrew(name: string, wanted?: string): Player | null {
  const clean = cleanName(name)
  if (!clean) return null
  const known = state.crew.find((p) => p.name.toLocaleLowerCase('fr') === clean.toLocaleLowerCase('fr'))
  if (known) return known
  const palette = wanted ? [wanted, ...PLAYER_COLORS] : PLAYER_COLORS
  const color = palette.find((c) => !state.crew.some((p) => p.color === c)) ?? PLAYER_COLORS[state.crew.length % PLAYER_COLORS.length]!
  const player = { name: clean, color }
  state.crew.push(player)
  return player
}

function removeFromCrew(name: string): void {
  state.crew = state.crew.filter((p) => p.name !== name)
}

/** À appeler par src/players.ts, qui modifie les joueurs dans tous les jeux à la fois. */
function editPlayers(change: (player: Player) => void): void {
  const table = state.lastTable.map((name) => ({ name, color: '' }))
  changePlayers([state.current, ...state.history, { players: state.crew }, { players: table }], change)
  past.value = changeSnapshots(past.value, change)
  // Après une fusion, les deux prénoms n'en font plus qu'un.
  state.crew = state.crew.filter((p, i) => state.crew.findIndex((other) => keyOf(other.name) === keyOf(p.name)) === i)
  state.lastTable = [...new Set(table.map(({ name }) => name))]
}

/** Joueurs à proposer pour une nouvelle partie : la dernière tablée, sinon tous les joueurs connus. */
function suggestedPlayers(): Player[] {
  const known = state.lastTable.flatMap((name) => state.crew.find((p) => p.name === name) ?? [])
  return (known.length ? known : state.crew).slice(0, MAX_PLAYERS)
}

function start(players: Player[], settings: GameSettings): void {
  state.settings = { ...settings }
  state.lastTable = players.map((p) => p.name)
  past.value = []
  selected.value = 0
  const plan = cardsPerRound(settings, players.length)
  state.current = {
    id: `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`,
    startedAt: new Date().toISOString(),
    finishedAt: null,
    players: players.map((p) => ({ ...p })),
    settings: { ...settings },
    rounds: [createRound(plan[0]!, players.length)],
    plan,
    dealer: 0,
    editing: null,
    phase: 'bids',
  }
}

function goTo(phase: Phase): void {
  act((game) => (game.phase = phase))
  // En corrigeant une manche, on saute les joueurs arrivés plus tard.
  selected.value = phase === 'play' ? NOBODY : currentRound(requireGame()).entries.findIndex((entry) => !entry.absent)
}

/** Enregistre le pari du joueur sélectionné, puis passe au prochain joueur sans pari. */
function bid(value: number): void {
  const index = selected.value
  act((_, round) => setBid(round, index, value))
  const { entries } = currentRound(requireGame())
  for (let step = 1; step < entries.length; step++) {
    const next = (index + step) % entries.length
    if (entries[next]!.bid === null) {
      selected.value = next
      return
    }
  }
}

function validateRound(): void {
  if (!isRoundValid(currentRound(requireGame()))) return
  act((game, round) => {
    // Dater une manche corrigée fausserait le rythme de la partie.
    if (game.editing === null) round.endedAt ??= new Date().toISOString()
    game.editing = null
    game.phase = 'score'
  })
  selected.value = 0
}

/** Rouvre une manche terminée, sans toucher aux suivantes. */
function correctRound(index: number): void {
  act((game) => {
    game.editing = index
    game.phase = 'play'
  })
  selected.value = NOBODY
}

const passDealer = (): void => act((game) => (game.dealer = (game.dealer + 1) % game.players.length))

/** Entre deux manches, un retardataire s'assoit après le joueur donné et démarre à zéro. */
function join(name: string, after: number): void {
  const game = requireGame()
  if (game.phase !== 'score' || game.players.length >= MAX_PLAYERS || game.players.some((p) => keyOf(p.name) === keyOf(name))) return
  const player = addToCrew(name)
  if (!player) return
  act((current) => joinTable(current, { ...player }, after))
  state.lastTable = game.players.map((p) => p.name)
}

function nextRound(): void {
  const { plan, rounds } = requireGame()
  const cards = plan[rounds.length]
  if (cards === undefined) return
  act((game) => {
    game.rounds.push(createRound(cards, game.players.length))
    game.phase = 'bids'
  })
  selected.value = 0
}

/** Range la partie dans l'historique. Une partie corrigée y garde sa place et sa date. */
function finish(): string {
  const game = requireGame()
  const index = state.history.findIndex((g) => g.id === game.id)
  game.finishedAt = state.history[index]?.finishedAt ?? new Date().toISOString()
  if (index < 0) state.history.unshift(game)
  else state.history[index] = game
  state.current = null
  past.value = []
  return game.id
}

/** Peut-on terminer tout de suite ? Il faut des points acquis et, si l'on corrige une manche, qu'elle soit valide. */
const canStop = computed(() => {
  const game = state.current
  if (!game) return false
  return game.editing === null ? completedRounds(game).length > 0 : isRoundValid(currentRound(game))
})

/** Termine la partie sans attendre la dernière manche. Celle qui est commencée ne compte pas. */
function stop(): string {
  const game = requireGame()
  if (game.editing === null && game.phase !== 'score') game.rounds.pop()
  game.editing = null
  game.phase = 'score'
  return finish()
}

/** Abandonne la partie en cours. Si elle vient de l'historique, l'original y reste. */
function discard(): void {
  state.current = null
  past.value = []
}

/** Reprend une copie d'une partie terminée : l'original reste dans l'historique tant que la correction n'est pas validée. */
function resume(id: string, round: number): void {
  const game = state.history.find((g) => g.id === id)
  if (!game || state.current) return
  past.value = []
  selected.value = NOBODY
  state.current = { ...(JSON.parse(JSON.stringify(game)) as Game), finishedAt: null, phase: 'play', editing: round }
}

/** La partie ouverte vient-elle de l'historique, sans nouvelle manche ? Dès qu'on la poursuit, c'est une partie comme une autre. */
const isCorrection = computed(() => state.history.some((g) => g.id === state.current?.id && g.rounds.length === state.current.rounds.length))

/** La partie ouverte a-t-elle déjà sa place dans l'historique ? */
const isLogged = computed(() => state.history.some((g) => g.id === state.current?.id))

/** Les cartes viennent d'être distribuées : supprimer la partie ne ferait rien perdre. */
const isUntouched = computed(() => state.current?.rounds.length === 1 && state.current.phase === 'bids' && !isLogged.value)

/** Vrai si remplacer la partie en cours ferait perdre des manches. */
const wouldLoseGame = computed(() => !!state.current && !isCorrection.value)

function remove(id: string): void {
  state.history = state.history.filter((g) => g.id !== id)
}

/** Ajoute le contenu d'une sauvegarde. Ce qui est sur le téléphone ne change pas. */
function restore(saved: AppState): Restored {
  const isNew = !state.current && !state.history.length
  const { current, history, ...restored } = mergeGames(state, saved)
  if (!state.current && current) selected.value = initialSelection(current)
  Object.assign(state, { current, history })
  for (const { name, color } of saved.crew) addToCrew(name, color)
  if (!state.lastTable.length) state.lastTable = saved.lastTable
  // Sur un nouveau téléphone, la tablée retrouve aussi ses réglages.
  if (isNew) state.settings = saved.settings
  return restored
}

const canUndo = computed(() => past.value.length > 0)

export function useGameStore() {
  return {
    state, selected, saveFailed, canUndo, wouldLoseGame, isCorrection, isLogged, isUntouched, canStop,
    addToCrew, removeFromCrew, editPlayers, suggestedPlayers, start, finish, stop, discard, resume, remove, restore,
    act, undo, goTo, bid, validateRound, correctRound, nextRound, passDealer, join, setBonusOnMiss,
  }
}
