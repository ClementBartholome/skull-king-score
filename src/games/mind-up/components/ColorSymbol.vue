<script setup lang="ts">
import type { CardColor } from '../domain/types'
import { COLOR_UI } from './ui'

defineProps<{ color: CardColor; size: number }>()
</script>

<template>
  <svg :width="size" :height="size" viewBox="0 0 24 24" aria-hidden="true"><path :d="COLOR_UI[color].symbol" fill="#fffdf8" stroke="#16231f" stroke-width="2" stroke-linejoin="round" /></svg>
</template>
