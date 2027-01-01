<script setup lang="ts">
import { computed, ref } from 'vue'
import { scoreRound, standings } from '../domain/scoring'
import type { Game } from '../domain/types'
import { plural, points, signed } from '../format'
import { useGameStore } from '../stores/game'
import ArtImage from './ArtImage.vue'

const props = defineProps<{ game: Game }>()
defineEmits<{ finish: [] }>()
const store = useGameStore()
const stopping = ref(false)

const ranking = computed(() => standings(props.game))
const last = computed(() => scoreRound(props.game.rounds.at(-1)!, props.game.settings))
const nextCards = computed(() => store.schedule.value[props.game.rounds.length])
</script>

<template>
  <div class="scroll list">
    <div v-for="{ index, rank, total } in ranking" :key="index" class="row paper" :class="{ leader: rank === 1 }">
      <span class="rank display">{{ rank }}</span>
      <span class="swatch" :style="{ background: game.players[index]!.color }" />
      <span class="who">
        <strong>{{ game.players[index]!.name }}</strong>
        <small :class="{ negative: last[index]!.total < 0 }">{{ signed(last[index]!.total) }} sur la manche</small>
      </span>
      <ArtImage v-if="rank === 1" name="capitaine" :size="48" />
      <span class="total display">{{ points(total) }}</span>
    </div>
  </div>
  <div class="dock">
    <button v-if="nextCards" type="button" class="btn primary" @click="store.nextRound()">Manche {{ game.rounds.length + 1 }}, {{ plural(nextCards, 'carte') }}</button>
    <button v-else type="button" class="btn primary" @click="$emit('finish')">Couronner le capitaine</button>
    <!-- La confirmation change de côté, pour qu'un double appui n'arrête pas la partie. -->
    <div v-if="stopping" class="two">
      <button type="button" class="btn quiet" @click="$emit('finish')">Oui, arrêter ici</button>
      <button type="button" class="btn quiet" @click="stopping = false">Non, continuer</button>
    </div>
    <div v-else class="two">
      <button type="button" class="btn quiet" @click="store.goTo('play')">Corriger la manche</button>
      <button v-if="nextCards" type="button" class="btn quiet" @click="stopping = true">Arrêter la partie ici</button>
    </div>
  </div>
</template>

<style scoped>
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
  display: block;
  line-height: 1.3;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.who strong {
  font-size: 18px;
}
.who small {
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
</style>
