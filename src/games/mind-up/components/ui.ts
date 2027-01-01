import type { CardColor, ObjectiveId } from '../domain/types'

/** Chaque couleur a son symbole, comme sur les cartes : on ne dépend pas de la seule couleur. */
export const COLOR_UI: Record<CardColor, { name: string; background: string; symbol: string }> = {
  orange: { name: 'orange', background: '#f5871f', symbol: 'M4 6H20L12 19Z' },
  blue: { name: 'bleu', background: '#2a97dd', symbol: 'M12 3L20 7.5V16.5L12 21L4 16.5V7.5Z' },
  pink: { name: 'rose', background: '#ea5a9c', symbol: 'M4 4L12 8L20 4V13L12 21L4 13Z' },
  green: { name: 'vert', background: '#63b53a', symbol: 'M12 4A8 8 0 1 1 12 20A8 8 0 1 1 12 4Z' },
  purple: { name: 'violet', background: '#8a63bd', symbol: 'M5 5H19V19H5Z' },
}

const files = import.meta.glob<string>('../assets/*.svg', { eager: true, query: '?url', import: 'default' })

export const objectiveUrl = (id: ObjectiveId): string => files[`../assets/${id}.svg`]!
