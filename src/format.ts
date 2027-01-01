/** Points signés, avec un vrai signe moins : +20, −10, 0. */
export const signed = (n: number): string => (n > 0 ? `+${n}` : points(n))

export const points = (n: number): string => (n < 0 ? `−${Math.abs(n)}` : String(n))

/** En français, le singulier s'applique aussi à zéro. */
export const plural = (n: number, one: string, many = `${one}s`): string => `${n} ${Math.abs(n) >= 2 ? many : one}`

export const longDate = (iso: string): string =>
  new Intl.DateTimeFormat('fr', { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date(iso))

const roundUp = (n: number): number => Math.ceil(n / 5) * 5

/** Une estimation s'arrondit aux cinq minutes supérieures, pour ne pas paraître plus précise qu'elle ne l'est. Espaces insécables. */
export function aboutMinutes(minutes: number): string {
  const total = Math.max(5, roundUp(minutes))
  const hours = Math.floor(total / 60)
  const rest = total % 60
  return hours ? `${hours}\u00a0h${rest ? `\u00a0${String(rest).padStart(2, '0')}` : ''}` : `${rest}\u00a0min`
}

export function aboutTime(date: Date): string {
  const rounded = new Date(date)
  rounded.setMinutes(roundUp(date.getMinutes()), 0, 0)
  return `${rounded.getHours()}\u00a0h\u00a0${String(rounded.getMinutes()).padStart(2, '0')}`
}
