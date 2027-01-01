/** Points signés, avec un vrai signe moins : +20, −10, 0. */
export const signed = (n: number): string => (n > 0 ? `+${n}` : points(n))

export const points = (n: number): string => (n < 0 ? `−${Math.abs(n)}` : String(n))

/** En français, le singulier s'applique aussi à zéro. */
export const plural = (n: number, one: string, many = `${one}s`): string => `${n} ${Math.abs(n) >= 2 ? many : one}`

export const longDate = (iso: string): string =>
  new Intl.DateTimeFormat('fr', { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date(iso))
