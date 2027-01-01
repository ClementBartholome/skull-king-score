<script setup lang="ts">
import { computed } from 'vue'
import PlayerCard from './PlayerCard.vue'
import { completedRounds, scoreRound, totals } from '../domain/scoring'
import type { Game } from '../domain/types'
import { plural, points } from '../format'

const props = defineProps<{ game: Game; locked?: boolean }>()
defineEmits<{ correct: [round: number] }>()

const rows = computed(() => completedRounds(props.game).map((round) => ({ cards: round.cards, scores: scoreRound(round, props.game.settings) })))
const sums = computed(() => totals(props.game))
</script>

<template>
  <div class="sheet paper" tabindex="0" role="region" aria-label="Feuille de score">
    <table>
      <thead>
        <tr>
          <td class="round"></td>
          <th v-for="(player, i) in game.players" :key="i" scope="col"><PlayerCard :name="player.name" :color="player.color" :height="24" />{{ player.name }}</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="(row, r) in rows" :key="r">
          <th scope="row" class="round">
            <button type="button" class="display" :disabled="locked" :aria-label="`Corriger la manche ${r + 1}, ${plural(row.cards, 'carte')}`" @click="$emit('correct', r)">{{ row.cards }}</button>
          </th>
          <td v-for="(score, i) in row.scores" :key="i" :class="{ missed: !score.made && !score.absent }">
            <span v-if="score.absent" role="img" aria-label="Pas encore arrivé">–</span>
            <template v-else><strong>{{ points(score.total) }}</strong><small>{{ score.tricks }}/{{ score.bid }}</small></template>
          </td>
        </tr>
      </tbody>
      <tfoot>
        <tr>
          <th scope="row" class="round">Total</th>
          <td v-for="(sum, i) in sums" :key="i" class="display">{{ points(sum) }}</td>
        </tr>
      </tfoot>
    </table>
  </div>
</template>

<style scoped>
.sheet {
  overflow-x: auto;
  padding-right: 6px;
}
table {
  width: 100%;
  border-collapse: collapse;
  text-align: center;
  font-variant-numeric: tabular-nums;
}
thead th {
  max-width: 50px;
  min-width: 50px;
  padding: 10px 0 6px;
  font-size: 12px;
  font-weight: 700;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
thead .player-card {
  margin: 0 auto 3px;
}
/* La colonne des manches reste en place quand une grande tablée fait défiler les autres. */
.round {
  position: sticky;
  left: 0;
  width: 50px;
  min-width: 50px;
  padding: 3px 4px 3px 8px;
  background: var(--card);
  font-size: 13px;
}
.round button {
  width: 38px;
  height: 44px;
  border-radius: 7px;
  background: var(--felt);
  color: #fff;
  font-size: 20px;
}
.round button:disabled {
  background: none;
  color: var(--ink);
}
tbody tr + tr {
  border-top: 1px solid #e6e4dc;
}
tbody td strong,
tbody td small {
  display: block;
  line-height: 1.2;
}
tbody td strong {
  font-size: 16px;
}
tbody td small {
  font-size: 12px;
  color: var(--muted);
}
.missed strong,
.missed small {
  color: var(--bad);
}
tfoot {
  border-top: 2px solid var(--ink);
}
tfoot td {
  padding: 10px 2px;
  font-size: 19px;
}
</style>
