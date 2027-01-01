import { standings } from './domain/scoring'
import type { Game } from './domain/types'
import { longDate, points } from './format'

export function resultText(game: Game): string {
  const lines = standings(game).map(({ index, rank, total }) => `${rank}. ${game.players[index]!.name} : ${points(total)} pts`)
  return [`Skull King, ${longDate(game.finishedAt ?? game.startedAt)}`, ...lines].join('\n')
}

/** Ouvre le menu de partage du téléphone ; à défaut, copie le texte. Renvoie ce qu'il faut dire à l'utilisateur. */
export async function share(text: string): Promise<'shared' | 'copied' | 'failed'> {
  if (navigator.share) {
    try {
      await navigator.share({ text })
      return 'shared'
    } catch (error) {
      // Fermer le menu de partage sans rien choisir n'est pas un échec.
      if (error instanceof DOMException && error.name === 'AbortError') return 'shared'
    }
  }
  try {
    await navigator.clipboard.writeText(text)
    return 'copied'
  } catch {
    return 'failed'
  }
}
