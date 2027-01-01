<script setup lang="ts">
import { computed, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import ArtImage from '../components/ArtImage.vue'
import type { ArtName } from '../components/art'
import NumberStepper from '../components/NumberStepper.vue'
import PlayerPicker from '../components/PlayerPicker.vue'
import SegmentedControl from '../components/SegmentedControl.vue'
import { estimateMinutes } from '../domain/pace'
import { cardsPerRound, MAX_CARDS, MAX_PLAYERS, MIN_PLAYERS } from '../domain/rules'
import type { GameSettings, Player } from '../domain/types'
import { aboutMinutes, plural } from '../format'
import { useGameStore } from '../stores/game'

const store = useGameStore()
const router = useRouter()

const settings = reactive<GameSettings>({ ...store.state.settings })
// On repart de la dernière tablée : le plus souvent, ce sont les mêmes joueurs.
const selected = ref<Player[]>(store.suggestedPlayers())
const confirming = ref(false)

const enough = computed(() => selected.value.length >= MIN_PLAYERS)
const rounds = computed(() => cardsPerRound(settings, Math.max(MIN_PLAYERS, selected.value.length)))
const minutes = computed(() => (enough.value ? estimateMinutes(rounds.value, selected.value.length, store.state.history.slice(0, 5)) : null))
const capped = computed(() => enough.value && Math.max(...rounds.value) < settings.toCards)

const extras: { key: 'advancedCards' | 'piratePowers' | 'extension'; title: string; detail: string; art: ArtName }[] = [
  { key: 'advancedCards', title: 'Kraken, Baleine blanche et Butin', detail: 'Cartes avancées de la boîte', art: 'leviathan' },
  { key: 'piratePowers', title: 'Pouvoirs des pirates', detail: 'Harry, Rascal et les autres', art: 'pirate' },
  { key: 'extension', title: 'Extension', detail: '7, 8, 0/14, 15 joker, Second, Raie, Casier…', art: 'second' },
]

/** Ces réglages changent rarement : repliés, ils se lisent en une ligne. */
const summary = computed(() => {
  const missing = [!settings.advancedCards && 'Kraken, Baleine et Butin', !settings.piratePowers && 'pouvoirs', !settings.extension && 'extension'].filter((text) => text !== false)
  return `Score ${settings.scoring === 'rascal' ? 'Rascal' : 'Skull King'}, ${missing.length ? `sans ${new Intl.ListFormat('fr', { type: 'disjunction' }).format(missing)}` : 'toutes les cartes'}`
})

function deal() {
  if (store.wouldLoseGame.value && !confirming.value) {
    confirming.value = true
    return
  }
  store.start(selected.value, settings)
  router.replace({ name: 'game' })
}
</script>

<template>
  <main class="screen">
    <div class="scroll content">
      <header>
        <h1>Nouvelle partie</h1>
        <RouterLink class="icon-btn" :to="{ name: 'home' }" aria-label="Fermer">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
        </RouterLink>
      </header>

      <section>
        <h2>L'équipage, dans l'ordre de la table</h2>
        <PlayerPicker v-model="selected" :max="MAX_PLAYERS" />
      </section>

      <section v-if="settings.scoring === 'skull-king'">
        <h2>Bonus quand le pari est raté</h2>
        <SegmentedControl v-model="settings.bonusOnMiss" label="Bonus quand le pari est raté" :options="[{ value: false, text: 'Non comptés' }, { value: true, text: 'Comptés' }]" />
      </section>

      <section>
        <h2 class="split">Cartes par manche <span>{{ plural(rounds.length, 'manche') }}{{ minutes === null ? '' : `, ≈ ${aboutMinutes(minutes)}` }}</span></h2>
        <div class="range">
          <span>De</span><NumberStepper v-model="settings.fromCards" label="Première manche" :min="1" :max="settings.toCards" />
          <span>à</span><NumberStepper v-model="settings.toCards" label="Dernière manche" :min="settings.fromCards" :max="MAX_CARDS" />
        </div>
        <p v-if="capped" class="hint">À {{ selected.length }}, le paquet permet {{ Math.max(...rounds) }} cartes au maximum : les dernières manches s'y arrêtent.</p>
      </section>

      <details>
        <summary><span><h2>Score et cartes en jeu</h2><small>{{ summary }}</small></span><b class="open">Modifier</b><b class="close">Replier</b></summary>
        <section>
          <h2>Score</h2>
          <SegmentedControl v-model="settings.scoring" label="Système de score" :options="[{ value: 'skull-king', text: 'Skull King' }, { value: 'rascal', text: 'Rascal' }]" />
          <p v-if="settings.scoring === 'rascal'" class="hint">10 points par carte distribuée, la moitié à un pli d'écart.</p>
        </section>
        <section>
          <h2>Cartes en jeu</h2>
          <label v-for="extra in extras" :key="extra.key" class="extra">
            <input v-model="settings[extra.key]" type="checkbox" />
            <span><strong>{{ extra.title }}</strong><small>{{ extra.detail }}</small></span>
            <ArtImage :name="extra.art" :size="42" />
          </label>
        </section>
      </details>
    </div>

    <div class="dock">
      <div v-if="confirming" class="confirm">
        <p role="alert">La partie en cours n'est pas terminée. L'abandonner ?</p>
        <div class="two">
          <RouterLink class="btn" :to="{ name: 'game' }">La reprendre</RouterLink>
          <button type="button" class="btn primary" @click="deal">L'abandonner</button>
        </div>
      </div>
      <button v-else type="button" class="btn primary" :disabled="!enough" @click="deal">{{ enough ? 'Distribuer les cartes' : 'Il faut au moins deux joueurs' }}</button>
    </div>
  </main>
</template>

<style scoped>
.content {
  padding: 16px 20px 24px;
  display: flex;
  flex-direction: column;
  gap: 20px;
}
header {
  display: flex;
  align-items: center;
  justify-content: space-between;
}
details > section {
  padding-top: 18px;
}
summary {
  display: flex;
  align-items: center;
  gap: 12px;
  min-height: 52px;
  cursor: pointer;
  list-style: none;
}
summary::-webkit-details-marker {
  display: none;
}
summary > span {
  flex: 1;
}
summary small {
  display: block;
  font-size: 15px;
  font-weight: 600;
  color: var(--soft);
}
summary b {
  flex: none;
  padding: 11px 14px;
  border-radius: 10px;
  background: var(--felt-light);
  font-size: 14px;
  line-height: 20px;
}
details[open] .open,
details:not([open]) .close {
  display: none;
}
section {
  display: flex;
  flex-direction: column;
  gap: 12px;
}
.split {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
}
.split span,
.hint {
  font: 600 15px/1.4 Figtree, system-ui, sans-serif;
  color: var(--soft);
}
.range {
  display: flex;
  align-items: center;
  gap: 8px;
  font-weight: 600;
}
.extra {
  display: flex;
  align-items: center;
  gap: 12px;
  min-height: 44px;
  cursor: pointer;
}
.extra input {
  flex: none;
  width: 24px;
  height: 24px;
  margin: 0;
  accent-color: var(--gold);
}
.extra > span {
  flex: 1;
}
.extra strong,
.extra small {
  display: block;
  line-height: 1.3;
}
.extra small {
  font-size: 14px;
  color: var(--soft);
}
.confirm p {
  padding-bottom: 10px;
  text-align: center;
  font-weight: 600;
}
</style>
