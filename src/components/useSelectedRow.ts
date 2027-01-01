import { nextTick, watch, type Ref } from 'vue'

/** Garde la ligne du joueur sélectionné visible dans une liste plus haute que l'écran. */
export function useSelectedRow(list: Readonly<Ref<HTMLElement | null>>, selected: Ref<number>): void {
  watch(
    selected,
    async (index) => {
      await nextTick()
      list.value?.children[index]?.scrollIntoView({ block: 'nearest' })
    },
    { immediate: true },
  )
}
