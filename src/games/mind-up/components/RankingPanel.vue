<script setup lang="ts">
import { computed, nextTick, ref } from 'vue'
import ArtImage from '../../../components/ArtImage.vue'
import JoinPanel from '../../../components/JoinPanel.vue'
import { plural, points, signed } from '../../../format'
import { completedRounds, isLastRound, type Match, matchStandings } from '../domain/match'
import { handSize, MAX_PLAYERS, ROUND_COUNT, scoreRound } from '../domain/scoring'
import { useMindUpStore } from '../store'
import RoundTable from './RoundTable.vue'

const props = defineProps<{ match: Match }>()
const emit = defineEmits<{ finish: []; moved: [] }>()
const store = useMindUpStore()
const { isCorrection } = store
const stopping = ref(false)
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

const ranking = computed(() => matchStandings(props.match))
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
  <div v-else class="scroll list">
    <div v-for="{ index, rank, total } in ranking" :key="index" class="row paper" :class="{ leader: rank === 1 }">
      <span class="rank display">{{ rank }}</span>
      <span class="swatch" :style="{ background: match.players[index]!.color }" />
      <span class="who">
        <strong>{{ match.players[index]!.name }}</strong>
        <small>{{ detail(index) }}</small>
      </span>
      <ArtImage v-if="rank === 1" name="mentaliste-roi" :size="58" />
      <span class="total display">{{ points(total) }}</span>
    </div>
  </div>
  <JoinPanel v-if="joining && canJoin" :players="match.players" @join="store.join" @close="closeJoin" />
  <div v-else class="dock">
    <button v-if="isCorrection" type="button" class="btn primary" @click="$emit('finish')">Enregistrer la correction</button>
    <button v-else-if="over" type="button" class="btn primary" @click="$emit('finish')">Voir le podium</button>
    <button v-else type="button" class="btn primary" @click="store.nextRound()">Manche {{ match.rounds.length + 1 }}, {{ plural(handSize(match.rounds.length), 'carte') }}</button>
    <!-- La confirmation change de côté, pour qu'un double appui n'arrête pas la partie. -->
    <div v-if="stopping" class="two">
      <button type="button" class="btn quiet" @click="$emit('finish')">Oui, arrêter ici</button>
      <button type="button" class="btn quiet" @click="stopping = false">Non, continuer</button>
    </div>
    <div v-else class="two">
      <button type="button" class="btn quiet" :aria-pressed="sheet" @click="sheet = !sheet">{{ sheet ? 'Classement' : 'Feuille de score' }}</button>
      <button v-if="!over && !isCorrection" type="button" class="btn quiet" @click="stopping = true">Arrêter ici</button>
    </div>
  </div>
</template>

<style scoped>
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
  display: block;
  overflow: hidden;
  line-height: 1.3;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.who strong {
  font-size: 18px;
}
.who small {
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
