import { registerSW } from 'virtual:pwa-register'
import { watch } from 'vue'
import { router } from './router'

/**
 * Installe les nouvelles versions sans gêner la saisie : la page se recharge sur l'accueil,
 * ou quand l'app passe en arrière-plan. La partie est enregistrée à chaque geste.
 */
export function keepUpToDate(): void {
  registerSW({
    immediate: true,
    onNeedReload() {
      const reload = () => window.location.reload()
      watch(router.currentRoute, (route) => route.name === 'home' && reload(), { immediate: true })
      document.addEventListener('visibilitychange', () => document.visibilityState === 'hidden' && reload())
    },
  })
}
