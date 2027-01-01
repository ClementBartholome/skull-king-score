<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import PlayerCard from './PlayerCard.vue'
import RenamePanel from './RenamePanel.vue'
import type { Player } from '../domain/types'
import { useGameStore } from '../stores/game'

/** Choix des joueurs, commun à tous les jeux : chacun retrouve son prénom et sa couleur d'un jeu à l'autre. */
const props = defineProps<{ max: number }>()
const selected = defineModel<Player[]>({ required: true })
const { state, addToCrew, removeFromCrew } = useGameStore()
const newName = ref('')
const renaming = ref(false)

const benched = computed(() => state.crew.filter((p) => !selected.value.some((s) => s.name === p.name)))
const full = computed(() => selected.value.length >= props.max)

function seat(player: Player) {
  if (!full.value && !selected.value.some((p) => p.name === player.name)) selected.value.push(player)
}

/** Tablée d'avant « Refaire l'ordre » : il suffit ensuite de toucher les prénoms, ou de la remettre en place. */
const before = ref<Player[]>([])
const reordering = computed(() => selected.value.length < before.value.length)
// Tout le monde est assis : retirer quelqu'un ensuite est un choix, pas un ordre à refaire.
watch(() => selected.value.length, (count) => {
  if (count >= before.value.length) before.value = []
})
function reorder() {
  if (reordering.value) {
    selected.value = before.value
    before.value = []
  } else {
    before.value = selected.value
    selected.value = []
  }
}

function addPlayer() {
  const player = addToCrew(newName.value)
  if (player) seat(player)
  newName.value = ''
}
</script>

<template>
  <div class="picker">
    <p v-if="reordering" class="hint" role="status">Touchez les prénoms dans l'ordre de la table.</p>
    <div v-if="selected.length" class="chips">
      <button v-for="(player, i) in selected" :key="player.name" type="button" class="chip paper" :aria-label="`Retirer ${player.name}`" @click="selected.splice(i, 1)">
        <PlayerCard :name="player.name" :color="player.color" :height="28" />{{ player.name }}
      </button>
    </div>
    <div v-if="benched.length && !full" class="chips">
      <span v-for="player in benched" :key="player.name" class="chip bench">
        <button type="button" :aria-label="`Ajouter ${player.name}`" @click="seat(player)">+ {{ player.name }}</button>
        <button type="button" class="forget" :aria-label="`Oublier ${player.name}`" @click="removeFromCrew(player.name)">×</button>
      </span>
    </div>
    <div v-if="state.crew.length" class="links">
      <button v-if="reordering || selected.length > 2" type="button" @click="reorder">{{ reordering ? "Remettre l'ordre d'avant" : "Refaire l'ordre de la table" }}</button>
      <button v-if="!reordering" type="button" aria-haspopup="dialog" @click="renaming = true">Renommer un joueur</button>
    </div>
    <form v-if="!full" class="add" @submit.prevent="addPlayer">
      <input id="new-player" v-model="newName" type="text" maxlength="20" autocomplete="off" autocapitalize="words" enterkeyhint="done" placeholder="Prénom" aria-label="Prénom du joueur à ajouter" />
      <button type="submit" :disabled="!newName.trim()">Ajouter</button>
    </form>
    <RenamePanel v-if="renaming" @close="renaming = false" />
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
.links {
  display: flex;
  flex-wrap: wrap;
  column-gap: 20px;
  margin: -6px 0;
}
.links button {
  min-height: 44px;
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
