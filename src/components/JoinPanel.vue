<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { keyOf } from '../domain/stats'
import type { Player } from '../domain/types'
import { useGameStore } from '../stores/game'

const props = defineProps<{ players: Player[] }>()
const emit = defineEmits<{ join: [name: string, after: number]; close: [] }>()
const store = useGameStore()

const name = ref('')
const heading = ref<HTMLElement>()
onMounted(() => heading.value?.focus())
const after = ref(props.players.length - 1)

const sameName = (a: string, b: string) => keyOf(a) === keyOf(b)
const seated = (candidate: string) => props.players.some((p) => sameName(p.name, candidate))
const waiting = computed(() => store.state.crew.filter((p) => !seated(p.name)))
// Un joueur modifié entre-temps depuis le menu : son ancien prénom recréerait un joueur.
watch(() => store.state.crew.map((p) => p.name).join(), () => (name.value = ''))
const label = computed(() => {
  if (!name.value.trim()) return 'Qui arrive ?'
  return seated(name.value) ? `${name.value.trim()} joue déjà` : `Faire entrer ${name.value.trim()}, à zéro`
})

function join() {
  if (!name.value.trim() || seated(name.value)) return
  emit('join', name.value, after.value)
  emit('close')
}
</script>

<template>
  <form class="dock" @submit.prevent="join">
    <div class="fields">
      <h2 ref="heading" tabindex="-1">Un joueur arrive</h2>
      <div v-if="waiting.length" class="chips" role="group" aria-label="Joueurs connus">
        <button v-for="player in waiting" :key="player.name" type="button" :aria-pressed="sameName(player.name, name)" @click="name = player.name">{{ player.name }}</button>
      </div>
      <input v-model="name" type="text" maxlength="20" autocomplete="off" autocapitalize="words" enterkeyhint="done" placeholder="Prénom" aria-label="Prénom du joueur qui arrive" />
      <div class="chips" role="group" aria-labelledby="seat-label">
        <span id="seat-label">Assis après</span>
        <button v-for="(player, i) in players" :key="i" type="button" :aria-pressed="after === i" @click="after = i">{{ player.name }}</button>
      </div>
    </div>
    <button type="submit" class="btn primary" :disabled="!name.trim() || seated(name)">{{ label }}</button>
    <button type="button" class="btn quiet" @click="$emit('close')">Annuler</button>
  </form>
</template>

<style scoped>
.dock,
.fields {
  display: flex;
  flex-direction: column;
  gap: 12px;
}
.dock {
  max-height: 75dvh;
  padding-bottom: calc(8px + env(safe-area-inset-bottom));
}
/* Avec beaucoup de noms, seuls les choix défilent : les boutons restent visibles. */
.fields {
  min-height: 0;
  overflow-y: auto;
}
.fields > *,
.btn {
  flex: none;
}
.chips {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
}
.chips span {
  font-weight: 600;
  color: var(--soft);
}
.chips button {
  min-height: 44px;
  padding: 0 14px;
  border-radius: 10px;
  background: var(--felt-light);
  font-weight: 700;
}
.chips button[aria-pressed='true'] {
  background: var(--gold);
  color: var(--ink);
}
input {
  height: 48px;
  padding: 0 14px;
  border: 2px dashed var(--dash);
  border-radius: 10px;
  background: none;
  color: #fff;
  font: inherit;
}
input::placeholder {
  color: var(--soft);
}
.btn.quiet {
  margin-top: -6px;
}
</style>
