import { computed, reactive, ref, watch } from 'vue'
import { mergeGames, type Restored } from '../../backup'
import { changePlayers, changeSnapshots, keyOf } from '../../domain/stats'
import type { Player } from '../../domain/types'
import { useGameStore } from '../../stores/game'
import {
  activeIndex, canCloseRound, completedRounds, createRound, isLastRound, isSetupDone, joinMatch, type Match, nextToCount, OBJECTIVE_LIMITS, type ObjectiveMode, toggleObjective,
} from './domain/match'
import { MAX_PLAYERS } from './domain/scoring'
import type { ObjectiveId, PlayerRound, Round } from './domain/types'
import { loadState, type MindUpState, parseState, saveState, STORAGE_KEY } from './storage'

const MAX_UNDO = 60

const state = reactive(loadState())
/** Instantanés de la partie avant chaque geste, du plus ancien au plus récent. */
const past = ref<string[]>([])
/** Joueur que l'on compte. */
const selected = ref(firstToCount(state.current))
const saveFailed = ref(false)

watch(state, () => (saveFailed.value = !saveState(state)), { deep: true })

// L'app est ouverte dans un autre onglet : on suit ce qu'il enregistre au lieu de l'écraser.
if (typeof window !== 'undefined') {
  window.addEventListener('storage', (event) => {
    if (event.key !== STORAGE_KEY) return
    Object.assign(state, parseState(event.newValue))
    past.value = []
    selected.value = firstToCount(state.current)
  })
}

function firstToCount(match: Match | null): number {
  if (!match) return 0
  const index = activeIndex(match)
  return Math.max(0, nextToCount(match.rounds[index]!, index, -1))
}

const firstPresent = (round: Round): number => round.entries.findIndex((entry) => !entry.absent)

function requireMatch(): Match {
  if (!state.current) throw new Error('Aucune partie en cours')
  return state.current
}

const activeRound = (match: Match): Round => match.rounds[activeIndex(match)]!

type Snapshot = Pick<Match, 'players' | 'rounds' | 'phase' | 'editing'> & { selected: number }

/** Modifie la partie en gardant de quoi annuler. */
function act(change: (match: Match, round: Round) => void): void {
  const match = requireMatch()
  const { players, rounds, phase, editing } = match
  const snapshot: Snapshot = { players, rounds, phase, editing, selected: selected.value }
  past.value.push(JSON.stringify(snapshot))
  if (past.value.length > MAX_UNDO) past.value.shift()
  change(match, activeRound(match))
}

function undo(): void {
  const snapshot = past.value.pop()
  if (!snapshot) return
  const { selected: index, ...saved } = JSON.parse(snapshot) as Snapshot
  const match = requireMatch()
  const joined = match.players.length !== saved.players.length
  Object.assign(match, saved)
  if (joined) rememberTable(match.players)
  selected.value = index
}

/** Modifie la saisie du joueur compté. Ce que la table avait tranché est à revoir. */
function editEntry(change: (entry: PlayerRound) => void): void {
  act((_, round) => {
    change(round.entries[selected.value]!)
    round.decided = {}
  })
}

function suggestedPlayers(): Player[] {
  return useGameStore().suggestedPlayers().slice(0, MAX_PLAYERS)
}

function rememberTable(players: Player[]): void {
  const shared = useGameStore().state
  const names = players.map((p) => p.name)
  // Une grande tablée de Skull King, réduite pour Mind Up, reste proposée en entier à Skull King.
  const reduced = shared.lastTable.length > MAX_PLAYERS && names.every((name) => shared.lastTable.includes(name))
  if (!reduced) shared.lastTable = names
}

function start(players: Player[], objectiveMode: ObjectiveMode): void {
  state.objectiveMode = objectiveMode
  state.announcing = false
  rememberTable(players)
  past.value = []
  selected.value = 0
  const base = { players: players.map((p) => ({ ...p })), objectiveMode, rounds: [] }
  state.current = {
    ...base,
    id: `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`,
    startedAt: new Date().toISOString(),
    finishedAt: null,
    rounds: [createRound(base)],
    phase: 'setup',
    editing: null,
  }
}

function pickObjective(id: ObjectiveId): void {
  act((match, round) => {
    round.objectives = toggleObjective(round.objectives, id, OBJECTIVE_LIMITS[match.objectiveMode].max)
    round.decided = {}
  })
}

function startCount(): void {
  const match = requireMatch()
  if (!isSetupDone(activeRound(match), match.objectiveMode)) return
  act(() => (match.phase = 'count'))
  selected.value = firstToCount(match)
}

const backToSetup = (): void => act((match) => (match.phase = 'setup'))

/** Passe au prochain joueur à compter. */
function countNext(): void {
  const match = requireMatch()
  const next = nextToCount(activeRound(match), activeIndex(match), selected.value)
  if (next >= 0) selected.value = next
}

function decide(decided: Round['decided']): void {
  act((_, round) => (round.decided = { ...decided }))
}

function closeRound(): void {
  const match = requireMatch()
  if (!canCloseRound(activeRound(match), activeIndex(match))) return
  act(() => {
    match.editing = null
    match.phase = 'ranking'
  })
}

/** Rouvre une manche terminée, sans toucher aux suivantes. Ce que la table avait tranché est redemandé. */
function correctRound(index: number): void {
  act((match) => {
    match.editing = index
    match.phase = 'count'
    match.rounds[index]!.decided = {}
  })
  selected.value = firstPresent(activeRound(requireMatch()))
}

/** Un retardataire entre entre deux manches. */
function join(name: string, after: number): void {
  const match = requireMatch()
  if (match.phase !== 'ranking' || isLastRound(match) || match.players.length >= MAX_PLAYERS || match.players.some((p) => keyOf(p.name) === keyOf(name))) return
  const player = useGameStore().addToCrew(name)
  if (!player) return
  act((current) => joinMatch(current, { ...player }, after))
  rememberTable(match.players)
}

function nextRound(): void {
  if (isLastRound(requireMatch())) return
  act((match) => {
    match.rounds.push(createRound(match))
    match.phase = 'setup'
  })
  selected.value = 0
}

/** Range la partie dans l'historique. Une partie corrigée y garde sa place et sa date. */
function finish(): string {
  const match = requireMatch()
  const index = state.history.findIndex((m) => m.id === match.id)
  match.finishedAt = state.history[index]?.finishedAt ?? new Date().toISOString()
  if (index < 0) state.history.unshift(match)
  else state.history[index] = match
  state.current = null
  past.value = []
  return match.id
}

/** Peut-on terminer tout de suite ? Il faut des points acquis et, si l'on corrige une manche, qu'elle soit valide. */
const canStop = computed(() => {
  const match = state.current
  if (!match) return false
  return match.editing === null ? completedRounds(match).length > 0 : canCloseRound(activeRound(match), match.editing)
})

/** Termine la partie sans attendre la dernière manche. Celle qui est commencée ne compte pas. */
function stop(): string {
  const match = requireMatch()
  if (match.editing === null && match.phase !== 'ranking') match.rounds.pop()
  match.editing = null
  match.phase = 'ranking'
  return finish()
}

/** Abandonne la partie en cours. Si elle vient de l'historique, l'original y reste. */
function discard(): void {
  state.current = null
  past.value = []
}

/** Reprend une copie d'une partie terminée : l'original reste dans l'historique tant que la correction n'est pas validée. */
function resume(id: string, round: number): void {
  const match = state.history.find((m) => m.id === id)
  if (!match || state.current) return
  past.value = []
  selected.value = firstPresent(match.rounds[round]!)
  state.current = { ...(JSON.parse(JSON.stringify(match)) as Match), finishedAt: null, phase: 'count', editing: round }
  state.current.rounds[round]!.decided = {}
}

const isCorrection = computed(() => state.history.some((m) => m.id === state.current?.id && m.rounds.length === state.current.rounds.length))

/** La partie ouverte a-t-elle déjà sa place dans l'historique ? */
const isLogged = computed(() => state.history.some((m) => m.id === state.current?.id))

/** Aucune carte comptée : supprimer la partie ne ferait rien perdre. */
const isUntouched = computed(
  () => state.current?.rounds.length === 1 && state.current.rounds[0]!.entries.every(({ cards, bonus, announced }) => !cards.length && !bonus && announced === null) && !isLogged.value,
)

/** Vrai si remplacer la partie en cours ferait perdre des manches. */
const wouldLoseMatch = computed(() => !!state.current && !isCorrection.value)

function remove(id: string): void {
  state.history = state.history.filter((m) => m.id !== id)
}

/** À appeler par src/players.ts, qui modifie les joueurs dans tous les jeux à la fois. */
function editPlayers(change: (player: Player) => void): void {
  changePlayers([state.current, ...state.history], change)
  past.value = changeSnapshots(past.value, change)
}

/** Ajoute le contenu d'une sauvegarde. Ce qui est sur le téléphone ne change pas. */
function restore(saved: MindUpState): Restored {
  const isNew = !state.current && !state.history.length
  const { current, history, ...restored } = mergeGames(state, saved)
  if (!state.current && current) {
    selected.value = firstToCount(current)
    state.announcing = saved.announcing
  }
  Object.assign(state, { current, history })
  if (isNew) state.objectiveMode = saved.objectiveMode
  return restored
}

const canUndo = computed(() => past.value.length > 0)

export function useMindUpStore() {
  return {
    state, selected, saveFailed, canUndo, isCorrection, isLogged, isUntouched, canStop, wouldLoseMatch,
    suggestedPlayers, start, finish, stop, discard, resume, remove, editPlayers, restore,
    act, undo, editEntry, pickObjective, startCount, backToSetup, countNext, decide, closeRound, correctRound, join, nextRound,
  }
}
