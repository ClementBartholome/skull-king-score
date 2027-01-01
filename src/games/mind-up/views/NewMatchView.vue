<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import ArtImage from '../../../components/ArtImage.vue'
import PlayerPicker from '../../../components/PlayerPicker.vue'
import SegmentedControl from '../../../components/SegmentedControl.vue'
import type { Player } from '../../../domain/types'
import type { ObjectiveMode } from '../domain/match'
import { handSize, MAX_PLAYERS, MIN_PLAYERS, ROUND_COUNT } from '../domain/scoring'
import { useMindUpStore } from '../store'

const store = useMindUpStore()
const router = useRouter()
const selected = ref<Player[]>(store.suggestedPlayers())
const mode = ref<ObjectiveMode>(store.state.objectiveMode)
const confirming = ref(false)
const enough = computed(() => selected.value.length >= MIN_PLAYERS)

const HINTS: Record<ObjectiveMode, string> = {
  none: 'On compte seulement les couleurs et les bonus des cartes.',
  one: 'Un nouvel objectif à chaque manche.',
  two: 'Deux objectifs de lettres différentes, renouvelés à chaque manche.',
  fixed: 'Des objectifs de lettres différentes, gardés toute la partie.',
}

function deal() {
  if (store.wouldLoseMatch.value && !confirming.value) {
    confirming.value = true
    return
  }
  store.start(selected.value, mode.value)
  router.replace({ name: 'mind-up-match' })
}
</script>

<template>
  <main class="screen">
    <div class="scroll content">
      <header>
        <ArtImage name="mentaliste" :size="52" />
        <h1>Mind Up</h1>
        <RouterLink class="icon-btn" :to="{ name: 'home' }" aria-label="Fermer">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
        </RouterLink>
      </header>
      <section>
        <h2>La tablée</h2>
        <PlayerPicker v-model="selected" :max="MAX_PLAYERS" />
        <p class="hint">De {{ MIN_PLAYERS }} à {{ MAX_PLAYERS }} joueurs.</p>
      </section>
      <section>
        <h2>Cartes Objectif</h2>
        <SegmentedControl v-model="mode" label="Cartes Objectif" :options="[{ value: 'none', text: 'Sans' }, { value: 'one', text: '1' }, { value: 'two', text: '2' }, { value: 'fixed', text: '3 à 5' }]" />
        <p class="hint">{{ HINTS[mode] }}</p>
      </section>
      <section>
        <h2>Trois manches</h2>
        <div class="rounds">
          <p v-for="i in ROUND_COUNT" :key="i"><strong class="display">{{ handSize(i - 1) }}</strong>cartes</p>
        </div>
      </section>
    </div>
    <div class="dock">
      <div v-if="confirming" class="confirm">
        <p role="alert">La partie en cours n'est pas terminée. L'abandonner ?</p>
        <div class="two">
          <RouterLink class="btn" :to="{ name: 'mind-up-match' }">La reprendre</RouterLink>
          <button type="button" class="btn primary" @click="deal">L'abandonner</button>
        </div>
      </div>
      <button v-else type="button" class="btn primary" :disabled="!enough" @click="deal">{{ enough ? 'Distribuer les cartes' : 'Il faut au moins trois joueurs' }}</button>
    </div>
  </main>
</template>

<style scoped>
.content {
  display: flex;
  flex-direction: column;
  gap: 24px;
  padding: 16px 20px 24px;
}
header {
  display: flex;
  align-items: center;
  gap: 12px;
}
h1 {
  flex: 1;
}
section {
  display: flex;
  flex-direction: column;
  gap: 12px;
}
.hint {
  font-size: 15px;
  font-weight: 600;
  color: var(--soft);
}
.rounds {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 8px;
}
.rounds p {
  padding: 10px;
  border-radius: 12px;
  background: var(--felt-deep);
  font-size: 14px;
  text-align: center;
}
.rounds strong {
  display: block;
  font-size: 32px;
  color: var(--gold);
}
.confirm p {
  padding-bottom: 10px;
  font-weight: 600;
  text-align: center;
}
</style>
