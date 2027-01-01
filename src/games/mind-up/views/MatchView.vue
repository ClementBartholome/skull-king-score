<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import LeavePanel from '../../../components/LeavePanel.vue'
import PlayersScreen from '../../../components/PlayersScreen.vue'
import { plural } from '../../../format'
import { useTapGuard } from '../../../tapGuard'
import { useWakeLock } from '../../../wakeLock'
import CountPanel from '../components/CountPanel.vue'
import ObjectivesPanel from '../components/ObjectivesPanel.vue'
import RankingPanel from '../components/RankingPanel.vue'
import SetupPanel from '../components/SetupPanel.vue'
import { activeIndex, completedRounds, isLastRound, matchStandings } from '../domain/match'
import { handSize, ROUND_COUNT } from '../domain/scoring'
import { useMindUpStore } from '../store'

const store = useMindUpStore()
const router = useRouter()
const objectives = ref(false)
const leaving = ref(false)
const managing = ref(false)
useWakeLock()

const match = computed(() => store.state.current)
const index = computed(() => (match.value ? activeIndex(match.value) : 0))
const round = computed(() => match.value?.rounds[index.value])

const title = computed(() => {
  if (!match.value) return ''
  if (objectives.value) return 'Les 14 objectifs'
  if (match.value.phase === 'setup') return match.value.editing === null ? 'Mise en place' : 'Correction'
  if (match.value.phase === 'count') return match.value.editing === null ? 'Le décompte' : 'Correction'
  const [first, second] = matchStandings(match.value)
  if (second?.rank === 1) return 'Égalité en tête'
  return `${match.value.players[first!.index]!.name} ${isLastRound(match.value) ? "l'emporte" : 'mène'}`
})
const subtitle = computed(() =>
  match.value?.phase === 'ranking' ? `Après ${plural(index.value + 1, 'manche')} sur ${ROUND_COUNT}` : `Manche ${index.value + 1} sur ${ROUND_COUNT}, ${plural(handSize(index.value), 'carte')}`,
)

const heading = ref<HTMLElement>()
const { ignoreTaps, guard } = useTapGuard()

watch(
  () => match.value?.phase,
  async () => {
    objectives.value = false
    ignoreTaps()
    await nextTick()
    heading.value?.focus()
  },
)

const showResult = (id: string) => router.replace({ name: 'mind-up-result', params: { id } })
const finish = () => showResult(store.finish())

/** L'écran change sous le doigt, parfois dès qu'une carte est choisie : le focus suit, et un double appui ne déclenche rien. */
async function showObjectives(shown: boolean) {
  objectives.value = shown
  ignoreTaps()
  await nextTick()
  heading.value?.focus()
}

function closeLeave() {
  leaving.value = false
  ignoreTaps()
}

function closePlayers() {
  managing.value = false
  heading.value?.focus()
}

function discard() {
  const { id } = match.value!
  const logged = store.isLogged.value
  store.discard()
  if (logged) showResult(id)
  else router.replace({ name: 'home' })
}
</script>

<template>
  <main v-if="match && round" class="screen" @click.capture="guard">
    <header>
      <button type="button" class="icon-btn" aria-label="Menu de la partie" aria-haspopup="dialog" @click="leaving = true">
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
      </button>
      <div class="titles">
        <h1 ref="heading" tabindex="-1">{{ title }}</h1>
        <p>{{ subtitle }}</p>
      </div>
      <button type="button" class="icon-btn" aria-label="Annuler le dernier geste" :disabled="!store.canUndo.value" @click="store.undo()">
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 14L4 9l5-5M4 9h10a6 6 0 0 1 0 12h-3" /></svg>
      </button>
      <button type="button" class="icon-btn display question" aria-label="Les 14 objectifs" :aria-pressed="objectives" @click="objectives = !objectives">?</button>
    </header>
    <ObjectivesPanel v-if="objectives" :match="match" :round="round" @close="showObjectives(false)" />
    <SetupPanel v-else-if="match.phase === 'setup'" :match="match" :round="round" :index="index" @objectives="showObjectives(true)" />
    <CountPanel v-else-if="match.phase === 'count'" :key="index" :match="match" :round="round" :index="index" />
    <RankingPanel v-else :match="match" @finish="finish" @moved="ignoreTaps" />
    <LeavePanel
      v-if="leaving"
      title="Menu de la partie"
      can-pause
      :completed="completedRounds(match).length"
      :ongoing="match.phase !== 'ranking' && match.editing === null"
      :can-stop="store.canStop.value"
      :untouched="store.isUntouched.value"
      :logged="store.isLogged.value"
      @close="closeLeave"
      @players="((leaving = false), (managing = true))"
      @pause="router.push({ name: 'home' })"
      @stop="showResult(store.stop())"
      @discard="discard"
    />
    <PlayersScreen v-if="managing" @close="closePlayers" />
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
