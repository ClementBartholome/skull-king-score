const DOUBLE_TAP_MS = 400

/** Quand l'écran change sous le doigt, le second appui d'un double appui tomberait sur un nouveau bouton : on l'ignore. */
export function useTapGuard() {
  let until = 0
  return {
    ignoreTaps: () => void (until = performance.now() + DOUBLE_TAP_MS),
    /** À poser sur l'écran, en capture. */
    guard(event: MouseEvent) {
      if (performance.now() >= until) return
      event.stopPropagation()
      event.preventDefault()
    },
  }
}

/** À appeler juste avant de fermer un panneau : le second appui d'un double appui tomberait sur ce qu'il recouvrait. */
export function swallowTaps(): void {
  const { ignoreTaps, guard } = useTapGuard()
  ignoreTaps()
  window.addEventListener('click', guard, true)
  setTimeout(() => window.removeEventListener('click', guard, true), DOUBLE_TAP_MS + 100)
}
