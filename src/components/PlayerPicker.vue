<script setup lang="ts">
import { computed, ref } from 'vue'
import type { Player } from '../domain/types'
import { useGameStore } from '../stores/game'

/** Choix des joueurs, commun à tous les jeux : chacun retrouve son prénom et sa couleur d'un jeu à l'autre. */
const props = defineProps<{ max: number }>()
const selected = defineModel<Player[]>({ required: true })
const { state, addToCrew, removeFromCrew } = useGameStore()
const newName = ref('')

const benched = computed(() => state.crew.filter((p) => !selected.value.some((s) => s.name === p.name)))
const full = computed(() => selected.value.length >= props.max)

function seat(player: Player) {
  if (!full.value && !selected.value.some((p) => p.name === player.name)) selected.value.push(player)
}

/** Tout le monde se lève : il suffit ensuite de toucher les prénoms dans l'ordre. */
const reordering = ref(false)
function reorder() {
  selected.value = []
  reordering.value = true
}

function addPlayer() {
  const player = addToCrew(newName.value)
  if (player) seat(player)
  newName.value = ''
}
</script>

<template>
  <div class="picker">
    <p v-if="reordering && benched.length" class="hint" role="status">Touchez les prénoms dans l'ordre de la table.</p>
    <div v-if="selected.length" class="chips">
      <button v-for="(player, i) in selected" :key="player.name" type="button" class="chip paper" :aria-label="`Retirer ${player.name}`" @click="selected.splice(i, 1)">
        <span class="swatch" :style="{ background: player.color }" />{{ player.name }}
      </button>
    </div>
    <div v-if="benched.length && !full" class="chips">
      <span v-for="player in benched" :key="player.name" class="chip bench">
        <button type="button" :aria-label="`Ajouter ${player.name}`" @click="seat(player)">+ {{ player.name }}</button>
        <button type="button" class="forget" :aria-label="`Oublier ${player.name}`" @click="removeFromCrew(player.name)">×</button>
      </span>
    </div>
    <button v-if="selected.length > 2" type="button" class="reorder" @click="reorder">Refaire l'ordre de la table</button>
    <form v-if="!full" class="add" @submit.prevent="addPlayer">
      <input id="new-player" v-model="newName" type="text" maxlength="20" autocomplete="off" autocapitalize="words" enterkeyhint="done" placeholder="Prénom" aria-label="Prénom du joueur à ajouter" />
      <button type="submit" :disabled="!newName.trim()">Ajouter</button>
    </form>
  </div>
</template>

<style scoped>
.picker {
  display: flex;
  flex-direction: column;
  gap: 12px;
}
.chips {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}
.chip {
  display: flex;
  align-items: center;
  gap: 8px;
  min-height: 46px;
  max-width: 100%;
  padding: 0 14px 0 10px;
  border-radius: 9px;
  font-weight: 700;
  overflow-wrap: anywhere;
}
.chip .swatch {
  width: 10px;
  height: 26px;
}
.bench {
  background: var(--felt-light);
  padding: 0;
  gap: 0;
}
.bench button {
  min-height: 46px;
  padding: 0 4px 0 14px;
  font-weight: 700;
}
.bench .forget {
  width: 40px;
  padding: 0;
  font-size: 20px;
  color: var(--soft);
}
.hint {
  font-weight: 600;
  color: var(--gold);
}
.reorder {
  align-self: flex-start;
  min-height: 44px;
  margin: -6px 0;
  font-size: 15px;
  font-weight: 600;
  text-decoration: underline;
  text-underline-offset: 4px;
}
.add {
  display: flex;
  gap: 8px;
}
.add input {
  flex: 1;
  height: 48px;
  padding: 0 14px;
  border: 2px dashed var(--dash);
  border-radius: 9px;
  background: transparent;
  color: #fff;
  font: inherit;
  font-weight: 600;
}
.add input::placeholder {
  color: var(--soft);
}
.add button {
  padding: 0 18px;
  border-radius: 9px;
  background: var(--felt-light);
  font-weight: 700;
}
.add button:disabled {
  opacity: 0.6;
}
</style>
