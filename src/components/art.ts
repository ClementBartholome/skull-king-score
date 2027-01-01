const files = import.meta.glob<string>('../assets/art/*.svg', { eager: true, query: '?url', import: 'default' })

export type ArtName =
  | 'skullking' | 'pirate' | 'sirene' | 'second' | 'butin' | 'leviathan' | 'capitaine' | '14couleur' | '14noir' | '7' | '8'
  | 'mentaliste' | 'mentaliste-roi' | 'boule' | 'fleche' | 'fleches' | 'des' | 'sablier'

export const artUrl = (name: ArtName): string => files[`../assets/art/${name}.svg`]!

/** Charge les illustrations d'avance, pour qu'aucune n'apparaisse en retard en pleine partie. */
export function preloadArt(): void {
  for (const url of Object.values(files)) new Image().src = url
}
