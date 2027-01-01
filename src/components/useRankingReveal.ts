import { onBeforeUnmount, onMounted, ref, type Ref } from 'vue'

const DELAY_MS = 450
/** Dernière manche déjà dévoilée : rouvrir l'aide ou revenir de l'accueil ne rejoue pas le mouvement. */
let seen = ''

/** Montre un instant le classement d'avant la manche, puis laisse les joueurs changer de place. */
export function useRankingReveal(key: string, wanted: boolean): Ref<boolean> {
  const revealed = ref(!wanted || seen === key || matchMedia('(prefers-reduced-motion: reduce)').matches)
  seen = key
  let timer: ReturnType<typeof setTimeout> | undefined
  onMounted(() => {
    if (!revealed.value) timer = setTimeout(() => (revealed.value = true), DELAY_MS)
  })
  onBeforeUnmount(() => clearTimeout(timer))
  return revealed
}
