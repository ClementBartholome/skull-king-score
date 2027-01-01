import { BONUS_RULES } from '../domain/rules'
import type { BonusKey, GameSettings } from '../domain/types'
import { signed } from '../format'
import type { ArtName } from './art'

export const BONUS_UI: Record<BonusKey, { label: string; name: string; art: ArtName }> = {
  colored14: { label: 'Couleur', name: '14 jaune, vert ou violet', art: '14couleur' },
  black14: { label: 'Noir', name: '14 noir', art: '14noir' },
  mermaid: { label: 'Sirène', name: 'Sirène capturée par un Pirate', art: 'sirene' },
  pirate: { label: 'Pirate', name: 'Pirate capturé par Skull King', art: 'pirate' },
  skullKing: { label: 'Skull K.', name: 'Skull King capturé par une Sirène', art: 'skullking' },
  firstMate: { label: 'Second', name: 'Second capturé', art: 'second' },
  leviathan: { label: 'Léviathan', name: 'Léviathan détruit par le Casier de Davy Jones', art: 'leviathan' },
  seven: { label: 'Extens.', name: "7 de l'extension", art: '7' },
  eight: { label: 'Extens.', name: "8 de l'extension", art: '8' },
}

export interface HelpRow {
  art: ArtName
  title: string
  detail: string
  value: string
}

const valueOf = (key: BonusKey): string => signed(BONUS_RULES.find((rule) => rule.key === key)!.points)

/** L'aide « combien ça rapporte ? », limitée aux cartes présentes dans la partie. */
export function helpRows(settings: GameSettings): HelpRow[] {
  const { extension, advancedCards } = settings
  const rows: (HelpRow | false)[] = [
    { art: 'sirene', title: 'Un Pirate capture une Sirène', detail: 'Par Sirène capturée', value: valueOf('mermaid') },
    { art: 'pirate', title: 'Skull King capture un Pirate', detail: 'Par Pirate, ou Tigresse en pirate', value: valueOf('pirate') },
    { art: 'skullking', title: 'Une Sirène capture Skull King', detail: 'Même avec un Pirate dans le pli', value: valueOf('skullKing') },
    { art: 'pirate', title: 'Une Sirène face à un Pirate', detail: 'Elle perd, sauf avec Skull King', value: '0' },
    extension && { art: 'second', title: 'Le Second est capturé', detail: 'Par Skull King ou par une Sirène', value: valueOf('firstMate') },
    extension && { art: 'leviathan', title: 'Casier de Davy Jones', detail: 'Par léviathan détruit, pour qui a joué le Casier', value: valueOf('leviathan') },
    advancedCards && { art: 'butin', title: 'Butin', detail: 'Aux deux alliés, paris tenus', value: '+20' },
    { art: '14noir', title: '14 noir', detail: extension ? 'Pas le 0/14 joué comme 14' : 'À qui le remporte', value: valueOf('black14') },
    { art: '14couleur', title: '14 jaune, vert ou violet', detail: 'Par carte remportée', value: valueOf('colored14') },
    extension && { art: '8', title: "8 de l'extension", detail: 'Pari tenu. Le 7 enlève 5 points', value: valueOf('eight') },
  ]
  return rows.filter((row) => row !== false)
}
