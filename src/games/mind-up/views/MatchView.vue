<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { plural } from '../../../format'
import { useWakeLock } from '../../../wakeLock'
import CountPanel from '../components/CountPanel.vue'
import ObjectivesPanel from '../components/ObjectivesPanel.vue'
import RankingPanel from '../components/RankingPanel.vue'
import SetupPanel from '../components/SetupPanel.vue'
import { activeIndex, isLastRound, matchStandings } from '../domain/match'
import { handSize, ROUND_COUNT } from '../domain/scoring'
import { useMindUpStore } from '../store'

const store = useMindUpStore()
const router = useRouter()
const objectives = ref(false)
useWakeLock()

const match = computed(() => store.state.current)
const index = computed(() => (match.value ? activeIndex(match.value) : 0))
const round = computed(() => match.value?.rounds[index.value])

const title = computed(() => {
  if (!match.value) return ''
  if (objectives.value) return 'Les 14 objectifs'
  if (match.value.phase === 'setup') return match.value.editing === null ? `Manche ${index.value + 1}` : 'Correction'
  if (match.value.phase === 'count') return match.value.editing === null ? 'Le décompte' : 'Correction'
  const [first, second] = matchStandings(match.value)
  if (second?.rank === 1) return 'Égalité en tête'
  return `${match.value.players[first!.index]!.name} ${isLastRound(match.value) ? "l'emporte" : 'mène'}`
})
const subtitle = computed(() =>
  match.value?.phase === 'ranking' ? `Après ${plural(index.value + 1, 'manche')} sur ${ROUND_COUNT}` : `Manche ${index.value + 1} sur ${ROUND_COUNT}, ${plural(handSize(index.value), 'carte')}`,
)

const DOUBLE_TAP_MS = 400
const heading = ref<HTMLElement>()
let ignoreTapsUntil = 0
const ignoreDoubleTap = () => (ignoreTapsUntil = performance.now() + DOUBLE_TAP_MS)

watch(
  () => match.value?.phase,
  async () => {
    objectives.value = false
    ignoreDoubleTap()
    await nextTick()
    heading.value?.focus()
  },
)

/** Au changement d'étape, le second appui d'un double appui tomberait sur un bouton du nouvel écran. */
function guard(event: MouseEvent) {
  if (performance.now() < ignoreTapsUntil) {
    event.stopPropagation()
    event.preventDefault()
  }
}

function finish() {
  router.replace({ name: 'mind-up-result', params: { id: store.finish() } })
}
</script>

<template>
  <main v-if="match && round" class="screen" @click.capture="guard">
    <header>
      <RouterLink class="cards paper display" :to="{ name: 'home' }" aria-label="Retour à l'accueil">{{ handSize(index) }}</RouterLink>
      <div class="titles">
        <h1 ref="heading" tabindex="-1">{{ title }}</h1>
        <p>{{ subtitle }}</p>
      </div>
      <button type="button" class="icon-btn" aria-label="Annuler le dernier geste" :disabled="!store.canUndo.value" @click="store.undo()">
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 14L4 9l5-5M4 9h10a6 6 0 0 1 0 12h-3" /></svg>
      </button>
      <button type="button" class="icon-btn display question" aria-label="Les 14 objectifs" :aria-pressed="objectives" @click="objectives = !objectives">?</button>
    </header>
    <ObjectivesPanel v-if="objectives" :match="match" :round="round" @close="objectives = false" />
    <SetupPanel v-else-if="match.phase === 'setup'" :match="match" :round="round" :index="index" @objectives="objectives = true" />
    <CountPanel v-else-if="match.phase === 'count'" :key="index" :match="match" :round="round" :index="index" />
    <RankingPanel v-else :match="match" @finish="finish" @moved="ignoreDoubleTap" />
  </main>
</template>

<style scoped>
header {
  flex: none;
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 14px 16px 10px;
}
.cards {
  flex: none;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 38px;
  height: 50px;
  border-radius: 6px;
  color: var(--bad);
  font-size: 28px;
  text-decoration: none;
  box-shadow: 0 2px 0 var(--felt-deep);
}
.titles {
  flex: 1;
}
h1 {
  overflow: hidden;
  outline: none;
  font-size: clamp(19px, 5.8vw, 24px);
  text-overflow: ellipsis;
  white-space: nowrap;
}
.titles p {
  font-size: 14px;
  color: var(--soft);
}
.question {
  font-size: 26px;
}
</style>
