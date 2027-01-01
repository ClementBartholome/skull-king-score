import { cleanName, keyOf, playerStats } from './domain/stats'
import type { Player } from './domain/types'
import { playerStats as mindUpStats } from './games/mind-up/domain/stats'
import { useMindUpStore } from './games/mind-up/store'
import { useGameStore } from './stores/game'

/** Un joueur et son bilan, tous jeux confondus. */
export interface KnownPlayer extends Player {
  games: number
  wins: number
  /** Proposé pour une nouvelle partie. Sinon, il n'est plus que dans des parties. */
  regular: boolean
  /** Présent dans au moins une partie, en cours ou terminée. */
  seated: boolean
}

/** Toutes les parties des deux jeux, celles en cours d'abord, puis les plus récentes. */
function allGames() {
  const { state: skullKing } = useGameStore()
  const { state: mindUp } = useMindUpStore()
  const logged = [...skullKing.history, ...mindUp.history].sort((a, b) => b.startedAt.localeCompare(a.startedAt))
  return [skullKing.current, mindUp.current, ...logged].filter((game) => game !== null)
}

/** Tous les joueurs connus : les habitués, puis ceux qui ne sont plus que dans des parties. */
export function knownPlayers(): KnownPlayer[] {
  const { state: skullKing } = useGameStore()
  const players = new Map<string, KnownPlayer>()
  for (const { name, color } of skullKing.crew) players.set(keyOf(name), { name, color, games: 0, wins: 0, regular: true, seated: false })
  for (const { name, color } of allGames().flatMap((game) => game.players)) {
    const known = players.get(keyOf(name))
    if (known) known.seated = true
    else players.set(keyOf(name), { name, color, games: 0, wins: 0, regular: false, seated: true })
  }
  for (const { name, games, wins } of [...playerStats(skullKing.history), ...mindUpStats(useMindUpStore().state.history)]) {
    const player = players.get(keyOf(name))!
    player.games += games
    player.wins += wins
  }
  return [...players.values()]
}

const isPlayer = (name: string) => (player: Player): boolean => keyOf(player.name) === keyOf(name)
const find = (name: string): KnownPlayer | undefined => knownPlayers().find(isPlayer(name))

/** Le prénom sert d'identité : en reprendre un autre mélangerait deux joueurs. */
export const isTaken = (from: string, to: string): boolean => keyOf(cleanName(to)) !== keyOf(from) && !!find(cleanName(to))

function editEverywhere(change: (player: Player) => void): void {
  useGameStore().editPlayers(change)
  useMindUpStore().editPlayers(change)
}

/** Celui qui a déjà cette couleur, les habitués d'abord. */
export const ownerOf = (color: string, except: string, players = knownPlayers()): KnownPlayer | undefined =>
  players.find((player) => player.color === color && !isPlayer(except)(player))

/**
 * Change le prénom et la couleur d'un joueur partout, parties terminées comprises.
 * Prendre la couleur d'un autre échange les deux. Renvoie `false` si le prénom est vide ou déjà pris.
 */
export function updatePlayer(from: string, name: string, color: string): boolean {
  const clean = cleanName(name)
  const player = find(from)
  if (!player || !clean || isTaken(from, clean)) return false
  const swapped = color === player.color ? undefined : ownerOf(color, from)
  editEverywhere((seated) => {
    if (isPlayer(from)(seated)) Object.assign(seated, { name: clean, color })
    else if (swapped && isPlayer(swapped.name)(seated)) seated.color = player.color
  })
  return true
}

/** Les joueurs avec qui celui-ci peut être réuni : deux prénoms d'une même partie sont deux personnes. */
export function mergeable(name: string): KnownPlayer[] {
  const met = new Set(allGames().filter((game) => game.players.some(isPlayer(name))).flatMap((game) => game.players.map((p) => keyOf(p.name))))
  return knownPlayers().filter((player) => !isPlayer(name)(player) && !met.has(keyOf(player.name)))
}

/** Couleur après une fusion : un ancien joueur a pu perdre la sienne depuis, celle d'un habitué est toujours à lui. */
export const mergedColor = (from: KnownPlayer, into: KnownPlayer): string => (from.regular && !into.regular ? from.color : into.color)

/** Donne à un joueur toutes les parties d'un autre, qui disparaît. Renvoie `false` s'ils ont joué ensemble. */
export function mergePlayers(from: string, into: string): boolean {
  const player = find(from)
  const target = mergeable(from).find(isPlayer(into))
  if (!player || !target) return false
  const { name } = target
  const color = mergedColor(player, target)
  editEverywhere((seated) => {
    if (isPlayer(from)(seated) || isPlayer(into)(seated)) Object.assign(seated, { name, color })
  })
  return true
}

/** Repropose un ancien joueur. Si sa couleur a été donnée depuis, il en change partout. */
export function bringBack(name: string): void {
  const player = find(name)
  const added = player && useGameStore().addToCrew(player.name, player.color)
  if (!added) return
  const { color } = added
  editEverywhere((seated) => {
    if (isPlayer(name)(seated)) seated.color = color
  })
}
