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
  /** Points gagnés, absents des lignes qui expliquent une règle. */
  value?: string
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

/** « Qui remporte le pli ? », des cas les plus discutés aux plus rares. */
export function trickRows({ extension, advancedCards }: GameSettings): HelpRow[] {
  const rows: (HelpRow | false)[] = [
    { art: 'sirene', title: 'Sirène, Pirate et Skull King', detail: 'Réunis dans un même pli : la Sirène gagne toujours.' },
    { art: 'skullking', title: 'Skull King', detail: 'Bat tout, sauf les Sirènes.' },
    extension && { art: 'second', title: 'Second', detail: 'Bat tout, sauf Skull King et les Sirènes.' },
    { art: 'pirate', title: 'Pirates', detail: 'Battent les numéros et les Sirènes. Entre eux, le premier joué gagne.' },
    { art: 'sirene', title: 'Sirènes', detail: `Battent les numéros${extension ? ', le Second' : ''} et Skull King. Entre elles, la première jouée gagne.` },
    { art: 'pirate', title: 'Tigresse', detail: 'Pirate ou Fuite, au choix de qui la joue.' },
    { art: '14noir', title: 'Cartes noires', detail: "L'atout : elles battent les trois autres couleurs." },
    { art: 'butin', title: advancedCards ? 'Que des Fuites ou des Butins' : 'Que des Fuites', detail: 'La première carte jouée gagne.' },
    advancedCards && { art: 'leviathan', title: 'Kraken', detail: "Le pli est détruit. Qui l'aurait gagné lance le suivant." },
    advancedCards && {
      art: 'leviathan',
      title: 'Baleine blanche',
      detail: "Les cartes spéciales sont détruites, et le plus grand numéro gagne, quelle que soit sa couleur (à égalité, le premier joué). Sans aucun numéro, le pli est détruit.",
    },
    extension && { art: 'leviathan', title: 'Raie tachetée', detail: 'La carte la plus basse gagne. À égalité, la première jouée.' },
    (advancedCards || extension) && { art: 'leviathan', title: 'Plusieurs léviathans', detail: 'Seul le dernier joué agit.' },
    extension && { art: 'leviathan', title: 'Casier de Davy Jones', detail: 'Détruit les léviathans du pli. La carte la plus forte gagne.' },
    extension && { art: 'pirate', title: 'Supplice de la planche', detail: 'À la fin du pli, retire un Pirate : il ne gagne pas et ne rapporte rien.' },
    extension && { art: 'second', title: 'Dernière salve', detail: "Quand tous ont joué, qui l'a posée joue une autre carte. Il ne participera pas au dernier pli." },
    extension && { art: '14couleur', title: '15 joker', detail: 'Un 15 jaune, vert ou violet. Il suit la couleur du pli si elle est déjà fixée, sauf le noir.' },
  ]
  return rows.filter((row) => row !== false)
}

export const powerRows = ({ extension }: GameSettings): { name: string; detail: string }[] => [
  { name: 'Harry le Géant', detail: "Changez votre pari de 1, en plus ou en moins, ou gardez-le. Utilisable même après le dernier pli." },
  { name: 'Rascal le Flambeur', detail: 'Misez 0, 10 ou 20 points : gagnés si votre pari est tenu, perdus sinon.' },
  { name: 'Rosie la Douce', detail: 'Choisissez qui lance le prochain pli, vous compris.' },
  { name: 'Will le Bandit', detail: 'Piochez 2 cartes, puis défaussez-en 2.' },
  { name: 'Juanita Jade', detail: "Regardez en secret les cartes qui n'ont pas été distribuées." },
  ...(extension ? [{ name: 'Mary Throne', detail: "Désignez, sans la voir, une carte dans la main d'un autre joueur : il devra la jouer au pli suivant." }] : []),
]
