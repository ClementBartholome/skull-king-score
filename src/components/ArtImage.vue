<script setup lang="ts">
import { artUrl, type ArtName } from './art'

/** Illustration décorative : le texte voisin porte toujours l'information. */
defineProps<{ name: ArtName; size: number }>()
</script>

<template>
  <img :src="artUrl(name)" :width="size" :height="size" alt="" draggable="false" />
</template>
