import { cleanName, keyOf } from './domain/stats'
import { useMindUpStore } from './games/mind-up/store'
import { useGameStore } from './stores/game'

/** Tous les prénoms connus : les joueurs habituels, puis ceux qui ne sont plus que dans des parties. */
export function knownNames(): string[] {
  const { state: skullKing } = useGameStore()
  const { state: mindUp } = useMindUpStore()
  const games = [skullKing.current, mindUp.current, ...skullKing.history, ...mindUp.history]
  const names = new Map<string, string>()
  for (const { name } of [...skullKing.crew, ...games.flatMap((game) => game?.players ?? [])]) {
    if (!names.has(keyOf(name))) names.set(keyOf(name), name)
  }
  return [...names.values()]
}

/** Le prénom sert d'identité : en reprendre un autre mélangerait deux joueurs. */
export const isTaken = (from: string, to: string): boolean =>
  keyOf(cleanName(to)) !== keyOf(from) && knownNames().some((name) => keyOf(name) === keyOf(cleanName(to)))

/** Renomme un joueur partout, parties terminées comprises. Renvoie `false` si le prénom est vide ou déjà pris. */
export function renamePlayer(from: string, to: string): boolean {
  const clean = cleanName(to)
  if (!clean || isTaken(from, clean)) return false
  useGameStore().rename(from, clean)
  useMindUpStore().rename(from, clean)
  return true
}
