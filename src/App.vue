<script setup lang="ts">
import { useGameStore } from './stores/game'

const { saveFailed } = useGameStore()
</script>

<template>
  <p v-if="saveFailed" class="save-failed" role="alert">Sauvegarde impossible sur ce téléphone : gardez l'app ouverte jusqu'à la fin de la partie.</p>
  <RouterView />
</template>

<style scoped>
.save-failed {
  position: fixed;
  z-index: 10;
  inset: auto 12px calc(100px + env(safe-area-inset-bottom));
  max-width: 456px;
  margin: 0 auto;
  padding: 12px 16px;
  border-radius: 12px;
  background: var(--bad);
  font-weight: 600;
  pointer-events: none;
}
</style>
