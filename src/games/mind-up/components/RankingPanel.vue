<script setup lang="ts">
import { computed, nextTick, ref } from 'vue'
import PlayerCard from '../../../components/PlayerCard.vue'
import ArtImage from '../../../components/ArtImage.vue'
import JoinPanel from '../../../components/JoinPanel.vue'
import { useRankingReveal } from '../../../components/useRankingReveal'
import { plural, points, signed } from '../../../format'
import { completedRounds, isLastRound, type Match, matchStandings } from '../domain/match'
import { handSize, MAX_PLAYERS, ROUND_COUNT, scoreRound } from '../domain/scoring'
import { useMindUpStore } from '../store'
import RoundTable from './RoundTable.vue'

const props = defineProps<{ match: Match }>()
const emit = defineEmits<{ finish: []; moved: [] }>()
const store = useMindUpStore()
const { isCorrection } = store
const sheet = ref(false)

const joining = ref(false)
const joinButton = ref<HTMLElement>()
/** Les boutons du bas reprennent leur place sous le doigt : on le signale, pour qu'un double appui ne lance pas la manche. */
async function closeJoin() {
  joining.value = false
  emit('moved')
  await nextTick()
  joinButton.value?.focus()
}

/** « +17  +31 », avec un tiret pour les manches d'avant l'arrivée du joueur. */
const detail = (player: number): string =>
  props.match.rounds.at(-1)!.entries[player]!.absent ? 'Rejoint la partie' : completedRounds(props.match).map((round, i) => (round.entries[player]!.absent ? '–' : signed(scores.value[i]![player]!.total))).join('  ')

const final = computed(() => matchStandings(props.match))
const previous = computed(() => matchStandings({ ...props.match, rounds: props.match.rounds.slice(0, -1) }))
const revealed = useRankingReveal(`${props.match.id}-${props.match.rounds.length}-${final.value.map((s) => s.total)}`, props.match.rounds.length > 1 && !isCorrection.value)
const ranking = computed(() => (revealed.value ? final.value : previous.value))
/** Places gagnées ou perdues sur la manche. */
const climb = (player: number): number => {
  if (!revealed.value || props.match.rounds.length < 2 || props.match.rounds.at(-1)!.entries[player]!.absent) return 0
  const rankIn = (list: typeof final.value) => list.find((s) => s.index === player)!.rank
  return rankIn(previous.value) - rankIn(final.value)
}
const scores = computed(() => completedRounds(props.match).map(scoreRound))
const over = computed(() => isLastRound(props.match))
const canJoin = computed(() => !over.value && !isCorrection.value && props.match.players.length < MAX_PLAYERS)
</script>

<template>
  <div v-if="canJoin" class="status">
    <p>Encore {{ plural(ROUND_COUNT - match.rounds.length, 'manche') }}</p>
    <button ref="joinButton" type="button" :aria-expanded="joining" aria-label="Ajouter un joueur qui arrive" @click="joining = !joining">+ Joueur</button>
  </div>
  <div v-if="sheet" class="scroll list">
    <p class="hint">Touchez une manche pour la corriger.</p>
    <RoundTable :match="match" @correct="store.correctRound" />
  </div>
  <TransitionGroup v-else tag="div" name="rank" class="scroll list">
    <div v-for="{ index, rank, total } in ranking" :key="match.players[index]!.name" class="row paper" :class="{ leader: rank === 1 }">
      <span class="rank display">{{ rank }}</span>
      <PlayerCard :name="match.players[index]!.name" :color="match.players[index]!.color" />
      <span class="who">
        <strong><span class="name">{{ match.players[index]!.name }}</span><span v-if="climb(index)" class="climb" :class="{ down: climb(index) < 0 }" role="img" :aria-label="`${plural(Math.abs(climb(index)), 'place')} ${climb(index) > 0 ? 'gagnée' : 'perdue'}${Math.abs(climb(index)) > 1 ? 's' : ''}`">{{ climb(index) > 0 ? '▲' : '▼' }}{{ Math.abs(climb(index)) }}</span></strong>
        <small>{{ detail(index) }}</small>
      </span>
      <ArtImage v-if="rank === 1" name="mentaliste-roi" :size="58" />
      <span class="total display">{{ points(total) }}</span>
    </div>
  </TransitionGroup>
  <JoinPanel v-if="joining && canJoin" :players="match.players" @join="store.join" @close="closeJoin" />
  <div v-else class="dock">
    <button v-if="isCorrection" type="button" class="btn primary" @click="$emit('finish')">Enregistrer la correction</button>
    <button v-else-if="over" type="button" class="btn primary" @click="$emit('finish')">Voir le podium</button>
    <button v-else type="button" class="btn primary" @click="store.nextRound()">Manche {{ match.rounds.length + 1 }}, {{ plural(handSize(match.rounds.length), 'carte') }}</button>
    <div>
      <button type="button" class="btn quiet" :aria-pressed="sheet" @click="sheet = !sheet">{{ sheet ? 'Classement' : 'Feuille de score' }}</button>
    </div>
  </div>
</template>

<style scoped>
.rank-move {
  transition: transform 0.6s cubic-bezier(0.3, 1.2, 0.4, 1);
}
.who strong {
  display: flex;
  gap: 6px;
}
/* Un prénom long se coupe, jamais la flèche. */
.name {
  overflow: hidden;
  text-overflow: ellipsis;
}
.climb {
  flex: none;
  color: var(--good);
}
.leader .climb {
  color: #084d40;
}
.row .climb.down {
  color: var(--bad);
}
.list {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 8px 16px;
}
.hint {
  font-size: 15px;
  color: var(--soft);
}
.row {
  flex: none;
  display: flex;
  align-items: center;
  gap: 12px;
  min-height: 68px;
  padding: 0 16px;
}
.leader {
  min-height: 92px;
  background: var(--gold);
}
.rank {
  width: 24px;
  font-size: 26px;
}
.who {
  flex: 1;
}
.who strong,
.who small {
  overflow: hidden;
  line-height: 1.3;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.who strong {
  font-size: 18px;
}
.who small {
  display: block;
  font-size: 15px;
  font-weight: 600;
  white-space: pre;
  color: var(--muted);
}
.leader small {
  color: var(--ink);
}
.total {
  flex: none;
  font-size: 26px;
}
.leader .rank,
.leader .total {
  font-size: 36px;
}
.dock {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding-bottom: calc(8px + env(safe-area-inset-bottom));
}
</style>
