<script setup lang="ts">
import { computed, nextTick, ref } from 'vue'
import PlayerCard from './PlayerCard.vue'
import { estimateEnd } from '../domain/pace'
import { MAX_PLAYERS } from '../domain/rules'
import { scoreRound, standings } from '../domain/scoring'
import type { Game } from '../domain/types'
import { aboutTime, plural, points, signed } from '../format'
import { useGameStore } from '../stores/game'
import ArtImage from './ArtImage.vue'
import JoinPanel from './JoinPanel.vue'
import { useRankingReveal } from './useRankingReveal'
import ScoreSheet from './ScoreSheet.vue'

const props = defineProps<{ game: Game }>()
const emit = defineEmits<{ finish: []; moved: [] }>()
const store = useGameStore()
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

const final = computed(() => standings(props.game))
const previous = computed(() => standings({ ...props.game, rounds: props.game.rounds.slice(0, -1) }))
const revealed = useRankingReveal(`${props.game.id}-${props.game.rounds.length}-${final.value.map((s) => s.total)}`, props.game.rounds.length > 1 && !isCorrection.value)
const ranking = computed(() => (revealed.value ? final.value : previous.value))
/** Places gagnées ou perdues sur la manche. */
const climb = (player: number): number => {
  if (!revealed.value || props.game.rounds.length < 2 || props.game.rounds.at(-1)!.entries[player]!.absent) return 0
  const rankIn = (list: typeof final.value) => list.find((s) => s.index === player)!.rank
  return rankIn(previous.value) - rankIn(final.value)
}
const last = computed(() => scoreRound(props.game.rounds.at(-1)!, props.game.settings))
const left = computed(() => props.game.plan.length - props.game.rounds.length)
const nextCards = computed(() => props.game.plan[props.game.rounds.length])
const end = computed(() => estimateEnd(props.game, store.state.history))
</script>

<template>
  <div v-if="left > 0 && !isCorrection" class="status">
    <p role="status">Encore {{ plural(left, 'manche') }}{{ end ? `, fin vers ${aboutTime(end)}` : '' }}</p>
    <button v-if="game.players.length < MAX_PLAYERS" ref="joinButton" type="button" :aria-expanded="joining" aria-label="Ajouter un joueur qui arrive" @click="joining = !joining">+ Joueur</button>
  </div>
  <div v-if="sheet" class="scroll list"><ScoreSheet :game="game" @correct="store.correctRound" /></div>
  <TransitionGroup v-else tag="div" name="rank" class="scroll list">
    <div v-for="{ index, rank, total } in ranking" :key="game.players[index]!.name" class="row paper" :class="{ leader: rank === 1 }">
      <span class="rank display">{{ rank }}</span>
      <PlayerCard :name="game.players[index]!.name" :color="game.players[index]!.color" />
      <span class="who">
        <strong><span class="name">{{ game.players[index]!.name }}</span><span v-if="climb(index)" class="climb" :class="{ down: climb(index) < 0 }" role="img" :aria-label="`${plural(Math.abs(climb(index)), 'place')} ${climb(index) > 0 ? 'gagnée' : 'perdue'}${Math.abs(climb(index)) > 1 ? 's' : ''}`">{{ climb(index) > 0 ? '▲' : '▼' }}{{ Math.abs(climb(index)) }}</span></strong>
        <small v-if="last[index]!.absent">Rejoint la partie</small>
        <small v-else :class="{ negative: last[index]!.total < 0 }">{{ signed(last[index]!.total) }} sur la manche</small>
      </span>
      <ArtImage v-if="rank === 1" name="capitaine" :size="48" />
      <span class="total display">{{ points(total) }}</span>
    </div>
  </TransitionGroup>
  <JoinPanel v-if="joining" :players="game.players" @join="store.join" @close="closeJoin" />
  <div v-else class="dock">
    <button v-if="isCorrection" type="button" class="btn primary" @click="$emit('finish')">Enregistrer la correction</button>
    <button v-else-if="nextCards" type="button" class="btn primary" @click="store.nextRound()">Manche {{ game.rounds.length + 1 }}, {{ plural(nextCards, 'carte') }}</button>
    <button v-else type="button" class="btn primary" @click="$emit('finish')">Couronner le capitaine</button>
    <div class="actions">
      <button type="button" class="btn quiet" @click="store.correctRound(game.rounds.length - 1)">Corriger</button>
      <button type="button" class="btn quiet" :aria-pressed="sheet" @click="sheet = !sheet">{{ sheet ? 'Classement' : 'Feuille de score' }}</button>
      <button v-if="nextCards && isCorrection" type="button" class="btn quiet" @click="store.nextRound()">Continuer</button>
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
.actions {
  display: flex;
  justify-content: space-evenly;
}
.actions .btn {
  width: auto;
  padding: 6px 10px;
  white-space: nowrap;
}
.list {
  padding: 8px 16px;
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.row {
  flex: none;
  min-height: 70px;
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 0 16px;
}
.leader {
  min-height: 96px;
  background: var(--gold);
}
.rank {
  width: 26px;
  font-size: 26px;
}
.who {
  flex: 1;
}
.who strong,
.who small {
  line-height: 1.3;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.who strong {
  font-size: 18px;
}
.who small {
  display: block;
  font-size: 14px;
  font-weight: 600;
  color: var(--good);
}
.who .negative {
  color: var(--bad);
}
.total {
  flex: none;
  font-size: 26px;
}
.leader .rank,
.leader .total {
  font-size: 38px;
}
.dock {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding-bottom: calc(8px + env(safe-area-inset-bottom));
}
@media (max-width: 375px) {
  .leader {
    gap: 8px;
    padding: 0 10px;
  }
}
</style>
