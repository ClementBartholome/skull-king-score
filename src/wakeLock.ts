import { onMounted, onUnmounted } from 'vue'

/** Garde l'écran allumé tant que la vue est affichée, sur les téléphones qui le permettent. */
export function useWakeLock(): void {
  if (!('wakeLock' in navigator)) return
  let lock: WakeLockSentinel | null = null
  let active = false

  // Le navigateur libère le verrou dès que l'app passe en arrière-plan : on le redemande au retour.
  async function keepAwake() {
    if (!active || document.visibilityState !== 'visible' || (lock && !lock.released)) return
    try {
      lock = await navigator.wakeLock.request('screen')
      if (!active) await lock.release()
    } catch {
      // Refusé, par exemple en économie d'énergie : l'écran s'éteindra comme d'habitude.
    }
  }

  onMounted(() => {
    active = true
    document.addEventListener('visibilitychange', keepAwake)
    void keepAwake()
  })
  onUnmounted(() => {
    active = false
    document.removeEventListener('visibilitychange', keepAwake)
    void lock?.release()
  })
}
