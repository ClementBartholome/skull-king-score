import { registerSW } from 'virtual:pwa-register'
import { watch } from 'vue'
import { router } from './router'

/**
 * Installe les nouvelles versions sans gêner la saisie : la page ne se recharge que sur l'accueil.
 * Ailleurs, on perdrait « Annuler » et les réglages d'une partie pas encore lancée.
 */
export function keepUpToDate(): void {
  registerSW({
    immediate: true,
    onNeedReload() {
      watch(router.currentRoute, (route) => route.name === 'home' && window.location.reload(), { immediate: true })
    },
  })
}
