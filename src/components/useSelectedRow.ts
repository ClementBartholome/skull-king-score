import { nextTick, watch, type Ref } from 'vue'

/** Ligne d'un joueur, repérée par son index : ceux qui n'ont pas joué la manche n'ont pas de ligne. */
export const playerRow = (list: HTMLElement | null, index: number) => list?.querySelector(`[data-player="${index}"]`)

/** Garde la ligne du joueur sélectionné visible dans une liste plus haute que l'écran. */
export function useSelectedRow(list: Readonly<Ref<HTMLElement | null>>, selected: Ref<number>): void {
  watch(
    selected,
    async (index) => {
      await nextTick()
      playerRow(list.value, index)?.scrollIntoView({ block: 'nearest' })
    },
    { immediate: true },
  )
}
