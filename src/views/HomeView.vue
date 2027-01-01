<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import ArtImage from '../components/ArtImage.vue'
import GameBox from '../components/GameBox.vue'
import LeavePanel from '../components/LeavePanel.vue'
import { completedRounds, standings } from '../domain/scoring'
import { completedRounds as mindUpCompleted, matchStandings } from '../games/mind-up/domain/match'
import { MAX_PLAYERS as MIND_UP_MAX, MIN_PLAYERS as MIND_UP_MIN, ROUND_COUNT } from '../games/mind-up/domain/scoring'
import { useMindUpStore } from '../games/mind-up/store'
import { useGameStore } from '../stores/game'
import { useTapGuard } from '../tapGuard'

interface Played {
  startedAt: string
  finishedAt: string | null
  players: { name: string }[]
}
interface Ranked {
  index: number
  rank: number
}

const router = useRouter()
// « Mettre en pause » mène ici : un double appui ne doit pas ouvrir une boîte ou le carnet.
const { ignoreTaps, guard } = useTapGuard()
ignoreTaps()
const skullKingStore = useGameStore()
const mindUpStore = useMindUpStore()
const { state: skullKing } = skullKingStore
const { state: mindUp } = mindUpStore

/** « Léa mène » ou « Léa a gagné », sans départager les ex æquo. */
function leader(game: Played, ranking: Ranked[], verb: string): string {
  const [first, second] = ranking
  return !first || second?.rank === 1 ? (verb === 'mène' ? 'Égalité en tête' : 'Égalité') : `${game.players[first.index]!.name} ${verb}`
}

const skullKingTag = computed<[string, string]>(() => {
  const { current, history } = skullKing
  if (current) {
    const started = current.rounds.length > 1 || current.phase === 'score'
    return [`Manche ${current.rounds.length} sur ${current.plan.length}`, started ? leader(current, standings(current), 'mène') : 'À vos paris']
  }
  return ['Nouvelle partie', history[0] ? leader(history[0], standings(history[0]), 'a gagné') : 'Jamais joué']
})
const mindUpTag = computed<[string, string]>(() => {
  const { current, history } = mindUp
  if (current) {
    const started = current.rounds.length > 1 || current.phase === 'ranking'
    return [`Manche ${current.rounds.length} sur ${ROUND_COUNT}`, started ? leader(current, matchStandings(current), 'mène') : 'Tout commence']
  }
  return ['Nouvelle partie', history[0] ? leader(history[0], matchStandings(history[0]), 'a gagné') : 'Jamais joué']
})

const games = computed(() => [
  {
    name: 'Skull King', last: skullKing.history[0], play: 'game', create: 'new', result: 'result', store: skullKingStore, current: skullKing.current,
    completed: skullKing.current ? completedRounds(skullKing.current).length : 0,
    ongoing: skullKing.current?.phase !== 'score' && skullKing.current?.editing === null,
  },
  {
    name: 'Mind Up', last: mindUp.history[0], play: 'mind-up-match', create: 'mind-up-new', result: 'mind-up-result', store: mindUpStore, current: mindUp.current,
    completed: mindUp.current ? mindUpCompleted(mindUp.current).length : 0,
    ongoing: mindUp.current?.phase !== 'ranking' && mindUp.current?.editing === null,
  },
])

/** Le bouton du bas reprend la partie la plus récente, ou relance le dernier jeu joué. */
const main = computed(() => {
  const latest = (date: (game: (typeof games.value)[number]) => string | null | undefined) =>
    games.value.filter((g) => date(g)).sort((a, b) => date(b)!.localeCompare(date(a)!))[0]
  const playing = latest((g) => g.current?.startedAt)
  if (playing) return { text: `Reprendre ${playing.name}`, to: playing.play }
  const last = latest((g) => g.last?.finishedAt ?? g.last?.startedAt)
  return last ? { text: `Rejouer à ${last.name}`, to: last.create } : null
})

/** Partie que l'on arrête depuis l'accueil, sans la rouvrir. */
const leavingName = ref<string | null>(null)
const leaving = computed(() => games.value.find((g) => g.name === leavingName.value && g.current))
const playing = computed(() => games.value.filter((g) => g.current))

function stop() {
  const { store, result } = leaving.value!
  router.push({ name: result, params: { id: store.stop() } })
}
function discard() {
  leaving.value!.store.discard()
  closeLeave()
}
function closeLeave() {
  leavingName.value = null
  ignoreTaps()
}
</script>

<template>
  <main class="screen" @click.capture="guard">
    <div class="scroll room">
      <h1>À quoi on joue ?</h1>
      <div class="case">
        <div class="shelf boxes">
          <GameBox name="Skull King" art="skullking" game="skull-king" players="2 à 10 joueurs" :tag="skullKingTag" :playing="!!skullKing.current" :to="{ name: skullKing.current ? 'game' : 'new' }" />
          <GameBox name="Mind Up" art="fleches" game="mind-up" :players="`${MIND_UP_MIN} à ${MIND_UP_MAX} joueurs`" :tag="mindUpTag" :playing="!!mindUp.current" :to="{ name: mindUp.current ? 'mind-up-match' : 'mind-up-new' }" />
        </div>
        <div class="plank" />
        <div class="shelf things">
          <RouterLink class="book" :to="{ name: 'log' }">
            <span class="pages" /><span class="cover"><span class="title display">Carnet de&nbsp;bord</span></span><span class="ribbon" />
          </RouterLink>
          <div class="decor" aria-hidden="true"><ArtImage name="sablier" :size="72" /><ArtImage name="des" :size="84" /></div>
        </div>
        <div class="plank" />
      </div>
    </div>
    <nav v-if="main" class="dock">
      <RouterLink class="btn primary" :to="{ name: main.to }">{{ main.text }}</RouterLink>
      <div v-if="playing.length" :class="{ two: playing.length > 1 }">
        <button v-for="game in playing" :key="game.name" type="button" class="btn quiet" aria-haspopup="dialog" @click="leavingName = game.name">Arrêter {{ playing.length > 1 ? game.name : 'la partie' }}</button>
      </div>
    </nav>
    <LeavePanel
      v-if="leaving"
      :title="`Arrêter la partie de ${leaving.name} ?`"
      :completed="leaving.completed"
      :ongoing="leaving.ongoing"
      :can-stop="leaving.store.canStop.value"
      :untouched="leaving.store.isUntouched.value"
      :logged="leaving.store.isLogged.value"
      @close="closeLeave"
      @stop="stop"
      @discard="discard"
    />
  </main>
</template>

<style scoped>
.room {
  display: flex;
  flex-direction: column;
}
h1 {
  flex: none;
  padding: 22px 20px 14px;
  font-size: clamp(32px, 9.6vw, 38px);
}
.case {
  flex: 1 0 auto;
  display: flex;
  flex-direction: column;
  margin: 0 6px;
  border: solid #8a5330;
  border-width: 14px 12px 0;
  border-radius: 10px 10px 0 0;
  background:
    linear-gradient(#2a170d 12px, transparent 12px),
    repeating-linear-gradient(90deg, transparent 0 86px, rgb(0 0 0 / 0.22) 86px 88px),
    radial-gradient(ellipse 260px 300px at 50% 150px, #6b4229, #3d2416);
}
.shelf {
  position: relative;
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  padding: 0 12px 0 16px;
}
.boxes {
  flex: 1 0 248px;
  max-height: 340px;
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  grid-template-rows: 100%;
}
.things {
  flex: 1 0 168px;
}
.plank {
  position: relative;
  flex: none;
  height: 24px;
  border-top: 4px solid #cf9560;
  background: #a8693c;
  box-shadow: 0 10px 0 #2a170d;
}
.plank:last-child {
  box-shadow: none;
}
.book {
  position: relative;
  flex: none;
  width: min(182px, 56%);
  height: 112px;
  color: var(--ink);
  text-decoration: none;
}
.pages {
  position: absolute;
  inset: 6px -6px 0 6px;
  border-bottom: 2px solid #c9b894;
  border-radius: 4px 8px 8px 4px;
  background: #f1e8d6;
}
.cover {
  position: absolute;
  inset: 0 0 8px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-left: 20px solid #1c4f68;
  border-radius: 6px 10px 10px 6px;
  background: #2b6f8f;
}
.cover::before {
  content: '';
  position: absolute;
  inset: 7px;
  border: 2px solid var(--gold);
  border-radius: 5px;
}
.title {
  position: relative;
  width: 118px;
  padding: 10px 6px;
  border-radius: 5px;
  background: var(--card);
  font-size: 22px;
  text-align: center;
}
.ribbon {
  position: absolute;
  right: 24px;
  bottom: -14px;
  z-index: 1;
  width: 14px;
  height: 30px;
  background: #d23a2a;
  clip-path: polygon(0 0, 100% 0, 100% 100%, 50% 72%, 0 100%);
}
.decor {
  display: flex;
  align-items: flex-end;
}
.decor img:last-child {
  margin: 0 0 -9px -8px;
}
.dock {
  position: relative;
  padding-bottom: calc(12px + env(safe-area-inset-bottom));
}
.two .btn {
  padding: 4px;
}
@media (min-height: 760px) {
  .book {
    height: 166px;
  }
  .things {
    flex-basis: 226px;
  }
}
@media (max-height: 700px) {
  h1 {
    padding: 14px 18px 10px;
    font-size: 30px;
  }
  .things {
    flex-basis: 158px;
  }
  .book {
    height: 92px;
  }
  .title {
    padding: 6px;
    font-size: 20px;
  }
  .dock {
    padding-top: 10px;
    padding-bottom: calc(6px + env(safe-area-inset-bottom));
  }
  .dock .btn.primary {
    min-height: 48px;
  }
}
/* Petite fenêtre : l'étagère se tasse pour tenir en entier, avec le bouton de reprise. */
@media (max-height: 660px) {
  h1 {
    padding: 10px 18px 6px;
    font-size: 26px;
    line-height: 1.2;
  }
  .boxes {
    flex: 1000 0 150px;
  }
  .things {
    flex: 1 0 116px;
  }
  .book {
    height: 74px;
  }
  .title {
    padding: 2px 6px;
    font-size: 18px;
    line-height: 1.25;
  }
  .decor img {
    height: 62px;
  }
  .decor img:last-child {
    margin-bottom: -6px;
  }
}
</style>
