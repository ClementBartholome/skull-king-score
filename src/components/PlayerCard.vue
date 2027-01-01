<script setup lang="ts">
import { computed } from 'vue'

/** La carte du joueur : sa couleur et son initiale, les mêmes dans tous les jeux. Décorative, le prénom est toujours écrit à côté. */
const props = withDefaults(defineProps<{ name: string; color: string; height?: number }>(), { height: 36 })

const initial = computed(() => [...props.name.trim()][0]?.toLocaleUpperCase('fr') ?? '')
/** Lettre foncée sur une couleur claire, et l'inverse. */
const letter = computed(() => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(props.color.slice(i, i + 2), 16)) as [number, number, number]
  return 0.299 * r + 0.587 * g + 0.114 * b > 140 ? '#16231f' : '#fffdf8'
})
</script>

<template>
  <svg class="player-card" :height="height" :width="height * 0.75" viewBox="0 0 27 36" aria-hidden="true">
    <rect x="1.5" y="1.5" width="24" height="33" rx="5" :fill="color" />
    <path d="M19 1.5H21Q25.5 1.5 25.5 6V30Q25.5 34.5 21 34.5H16.5Q21 18 19 1.5Z" opacity="0.2" />
    <text x="13.5" y="24.5" text-anchor="middle" font-size="20" :fill="letter">{{ initial }}</text>
    <rect class="edge" x="1.5" y="1.5" width="24" height="33" rx="5" fill="none" stroke-width="2" />
  </svg>
</template>

<style scoped>
.player-card {
  flex: none;
  display: block;
  font-family: var(--display);
  font-weight: 700;
}
.edge {
  stroke: var(--card-edge, #16231f);
}
</style>
