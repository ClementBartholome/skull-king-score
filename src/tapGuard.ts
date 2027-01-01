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
