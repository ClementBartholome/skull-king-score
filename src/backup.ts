import { parseState as parseMindUp, type MindUpState } from './games/mind-up/storage'
import { parseState as parseSkullKing, type AppState } from './stores/storage'

const APP = 'ludii'
/** À augmenter si le fichier change au point qu'une ancienne version de l'app ne saurait plus le lire. */
const FORMAT = 1

export interface Backup {
  skullKing: AppState
  mindUp: MindUpState
  /** Parties du fichier que l'app n'a pas su lire. */
  unreadable: number
}

export type BackupError = 'not-a-backup' | 'too-recent'

export function writeBackup(skullKing: AppState, mindUp: MindUpState, now: Date): string {
  return JSON.stringify({ app: APP, format: FORMAT, savedAt: now.toISOString(), games: { 'skull-king': skullKing, 'mind-up': mindUp } })
}

/** Date du jour à l'heure du téléphone, pour reconnaître le fichier. */
export function backupName(now: Date): string {
  const two = (n: number): string => String(n).padStart(2, '0')
  return `ludii-${now.getFullYear()}-${two(now.getMonth() + 1)}-${two(now.getDate())}.json`
}

interface Saved {
  id: string
  startedAt: string
  finishedAt: string | null
  rounds: unknown[]
}
interface Shelf<T extends Saved> {
  current: T | null
  history: T[]
}

const countGames = ({ current, history }: Shelf<Saved>): number => history.length + Number(!!current)

function countRaw(raw: unknown): number {
  const { current, history } = (raw ?? {}) as Partial<Shelf<Saved>>
  return (Array.isArray(history) ? history.length : 0) + Number(!!current)
}

/** Chaque jeu relit sa partie du fichier comme il relit le téléphone : une sauvegarde ancienne ou abîmée ne casse rien. */
export function readBackup(text: string): Backup | BackupError {
  let file: { app?: unknown; format?: unknown; games?: Record<string, unknown> } | null
  try {
    file = JSON.parse(text)
  } catch {
    return 'not-a-backup'
  }
  if (file?.app !== APP || typeof file.format !== 'number' || !file.games || typeof file.games !== 'object') return 'not-a-backup'
  if (file.format > FORMAT) return 'too-recent'
  const { 'skull-king': rawSkullKing, 'mind-up': rawMindUp } = file.games
  const skullKing = parseSkullKing(JSON.stringify(rawSkullKing ?? null))
  const mindUp = parseMindUp(JSON.stringify(rawMindUp ?? null))
  const unreadable = countRaw(rawSkullKing) + countRaw(rawMindUp) - countGames(skullKing) - countGames(mindUp)
  return { skullKing, mindUp, unreadable }
}

export interface Restored {
  /** Parties ajoutées, celle en cours comprise. */
  added: number
  /** La partie en cours du fichier a repris sa place. */
  resumed: boolean
  /**
   * Ce que la partie ouverte ici a empêché de reprendre : la partie en cours du fichier (`other`),
   * ou une version terminée ou plus avancée de la même partie (`same`).
   */
  waiting: { kind: 'other' | 'same'; rounds: number } | null
}

/**
 * Ajoute les parties sauvegardées à celles du téléphone, sans rien remplacer ni effacer.
 * Une partie présente des deux côtés garde la version du téléphone.
 */
export function mergeGames<T extends Saved>(here: Shelf<T>, saved: Shelf<T>): Shelf<T> & Restored {
  const logged = new Set(here.history.map(({ id }) => id))
  const open = here.current && !logged.has(here.current.id) ? here.current.id : null
  // Une partie terminée depuis sur ce téléphone ne se rouvre pas. Une partie reprise du carnet peut être aussi dans l'historique du fichier.
  const ongoing = saved.current && !logged.has(saved.current.id) ? saved.current : null
  const blocked = here.current && ongoing && ongoing.id !== here.current.id ? ongoing : null
  const seen = new Set(logged)
  // Ranger ici la version terminée de la partie ouverte la ferait écraser à la fin de celle-ci.
  // Et ranger seul l'original d'une partie bloquée empêcherait de la reprendre à la restauration suivante.
  const missing = saved.history.filter(({ id }) => id !== open && id !== blocked?.id && !seen.has(id) && seen.add(id))
  const dateOf = (game: T): string => game.finishedAt ?? game.startedAt
  const history = missing.length ? [...here.history, ...missing].sort((a, b) => dateOf(b).localeCompare(dateOf(a))) : here.history
  const resumed = !here.current && !!ongoing
  const further = ongoing && ongoing.id === open && ongoing.rounds.length > here.current!.rounds.length ? ongoing : null
  const same = further ?? saved.history.find(({ id }) => id === open)
  return {
    current: here.current ?? ongoing,
    history,
    added: missing.length + Number(resumed && !seen.has(ongoing!.id)),
    resumed,
    waiting: same ? { kind: 'same', rounds: same.rounds.length } : blocked ? { kind: 'other', rounds: blocked.rounds.length } : null,
  }
}
