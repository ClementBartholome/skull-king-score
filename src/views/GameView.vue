<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import BidsPanel from '../components/BidsPanel.vue'
import HelpPanel from '../components/HelpPanel.vue'
import LeavePanel from '../components/LeavePanel.vue'
import PlayersScreen from '../components/PlayersScreen.vue'
import PlayPanel from '../components/PlayPanel.vue'
import ScorePanel from '../components/ScorePanel.vue'
import { activeIndex } from '../domain/round'
import { completedRounds, standings } from '../domain/scoring'
import { plural } from '../format'
import { useGameStore } from '../stores/game'
import { useTapGuard } from '../tapGuard'
import { useWakeLock } from '../wakeLock'

const store = useGameStore()
const router = useRouter()
const help = ref(false)
const leaving = ref(false)
const managing = ref(false)
useWakeLock()

const game = computed(() => store.state.current)
const number = computed(() => (game.value ? activeIndex(game.value) + 1 : 0))
const round = computed(() => game.value?.rounds[number.value - 1])

const title = computed(() => {
  if (!game.value) return ''
  if (help.value) return 'Aide de jeu'
  if (game.value.editing !== null) return 'Correction'
  if (game.value.phase === 'bids') return 'Les paris'
  if (game.value.phase === 'play') return 'Manche en cours'
  const [first, second] = standings(game.value)
  return second?.rank === 1 ? 'Égalité en tête' : `${game.value.players[first!.index]!.name} mène`
})

const subtitle = computed(() => {
  if (!game.value || !round.value) return ''
  const count = game.value.plan.length
  return game.value.phase === 'score' && !help.value
    ? `Après ${plural(number.value, 'manche')} sur ${count}`
    : `Manche ${number.value} sur ${count}, ${plural(round.value.cards, 'carte')}`
})

const heading = ref<HTMLElement>()
const { ignoreTaps, guard } = useTapGuard()

watch(
  () => game.value?.phase,
  async () => {
    help.value = false
    ignoreTaps()
    await nextTick()
    heading.value?.focus()
  },
)

const showResult = (id: string) => router.replace({ name: 'result', params: { id } })
const finish = () => showResult(store.finish())

function closeLeave() {
  leaving.value = false
  ignoreTaps()
}

function closePlayers() {
  managing.value = false
  heading.value?.focus()
}

function discard() {
  const { id } = game.value!
  const logged = store.isLogged.value
  store.discard()
  if (logged) showResult(id)
  else router.replace({ name: 'home' })
}
</script>

<template>
  <main v-if="game && round" class="screen" @click.capture="guard">
    <header>
      <button type="button" class="icon-btn" aria-label="Menu de la partie" aria-haspopup="dialog" @click="leaving = true">
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
      </button>
      <div class="titles">
        <h1 ref="heading" tabindex="-1">{{ title }}</h1>
        <p>{{ subtitle }}</p>
      </div>
      <button type="button" class="icon-btn" aria-label="Annuler le dernier geste" :disabled="help || !store.canUndo.value" @click="store.undo()">
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 14L4 9l5-5M4 9h10a6 6 0 0 1 0 12h-3" /></svg>
      </button>
      <button type="button" class="icon-btn display question" aria-label="Aide de jeu" :aria-pressed="help" @click="help = !help">?</button>
    </header>
    <HelpPanel v-if="help" :settings="game.settings" @close="help = false" />
    <BidsPanel v-else-if="game.phase === 'bids'" :key="`bids-${number}`" :game="game" :round="round" />
    <PlayPanel v-else-if="game.phase === 'play'" :key="`play-${number}`" :game="game" :round="round" />
    <ScorePanel v-else :game="game" @finish="finish" @moved="ignoreTaps" />
    <LeavePanel
      v-if="leaving"
      title="Menu de la partie"
      can-pause
      :completed="completedRounds(game).length"
      :ongoing="game.phase !== 'score' && game.editing === null"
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
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 14px 16px 10px;
}
.titles {
  flex: 1;
}
h1 {
  font-size: clamp(19px, 5.8vw, 24px);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  outline: none;
}
.titles p {
  font-size: 14px;
  color: var(--soft);
}
.question {
  font-size: 26px;
}
</style>
