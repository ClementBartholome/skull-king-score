<script setup lang="ts">
import { computed, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import ArtImage from '../components/ArtImage.vue'
import type { ArtName } from '../components/art'
import NumberStepper from '../components/NumberStepper.vue'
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
const newName = ref('')
const confirming = ref(false)

const benched = computed(() => store.state.crew.filter((p) => !selected.value.some((s) => s.name === p.name)))
const full = computed(() => selected.value.length >= MAX_PLAYERS)
const enough = computed(() => selected.value.length >= MIN_PLAYERS)
const rounds = computed(() => cardsPerRound(settings, Math.max(MIN_PLAYERS, selected.value.length)))
const minutes = computed(() => (enough.value ? estimateMinutes(rounds.value, selected.value.length, store.state.history.slice(0, 5)) : null))
const capped = computed(() => enough.value && Math.max(...rounds.value) < settings.toCards)

const extras: { key: 'advancedCards' | 'piratePowers' | 'extension'; title: string; detail: string; art: ArtName }[] = [
  { key: 'advancedCards', title: 'Kraken, Baleine blanche et Butin', detail: 'Cartes avancées de la boîte', art: 'leviathan' },
  { key: 'piratePowers', title: 'Pouvoirs des pirates', detail: 'Harry, Rascal et les autres', art: 'pirate' },
  { key: 'extension', title: 'Extension', detail: '7, 8, 0/14, 15 joker, Second, Raie, Casier…', art: 'second' },
]

function seat(player: Player) {
  if (!full.value && !selected.value.some((p) => p.name === player.name)) selected.value.push(player)
}

function addPlayer() {
  const player = store.addToCrew(newName.value)
  if (player) seat(player)
  newName.value = ''
}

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
        <div v-if="selected.length" class="chips">
          <button v-for="(player, i) in selected" :key="player.name" type="button" class="chip paper" :aria-label="`Retirer ${player.name}`" @click="selected.splice(i, 1)">
            <span class="swatch" :style="{ background: player.color }" />{{ player.name }}
          </button>
        </div>
        <div v-if="benched.length && !full" class="chips">
          <span v-for="player in benched" :key="player.name" class="chip bench">
            <button type="button" :aria-label="`Ajouter ${player.name}`" @click="seat(player)">+ {{ player.name }}</button>
            <button type="button" class="forget" :aria-label="`Oublier ${player.name}`" @click="store.removeFromCrew(player.name)">×</button>
          </span>
        </div>
        <form v-if="!full" class="add" @submit.prevent="addPlayer">
          <input id="new-player" v-model="newName" type="text" maxlength="20" autocomplete="off" autocapitalize="words" enterkeyhint="done" placeholder="Prénom" aria-label="Prénom du joueur à ajouter" />
          <button type="submit" :disabled="!newName.trim()">Ajouter</button>
        </form>
      </section>

      <section>
        <h2>Score</h2>
        <SegmentedControl v-model="settings.scoring" label="Système de score" :options="[{ value: 'skull-king', text: 'Skull King' }, { value: 'rascal', text: 'Rascal' }]" />
        <p v-if="settings.scoring === 'rascal'" class="hint">10 points par carte distribuée, la moitié à un pli d'écart.</p>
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

      <section>
        <h2>Cartes en jeu</h2>
        <label v-for="extra in extras" :key="extra.key" class="extra">
          <input v-model="settings[extra.key]" type="checkbox" />
          <span><strong>{{ extra.title }}</strong><small>{{ extra.detail }}</small></span>
          <ArtImage :name="extra.art" :size="42" />
        </label>
      </section>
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
section {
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
.add {
  display: flex;
  gap: 8px;
}
.add input {
  flex: 1;
  height: 48px;
  padding: 0 14px;
  border: 2px dashed #9cc9be;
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
