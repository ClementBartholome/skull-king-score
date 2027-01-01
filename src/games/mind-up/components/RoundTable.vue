<script setup lang="ts">
import { computed } from 'vue'
import { points } from '../../../format'
import { completedRounds, type Match, matchStandings } from '../domain/match'
import { scoreRound } from '../domain/scoring'

/** Une ligne par joueur, une colonne par manche. Toucher le numéro d'une manche la rouvre. */
const props = defineProps<{ match: Match; locked?: boolean }>()
defineEmits<{ correct: [round: number] }>()

const scores = computed(() => completedRounds(props.match).map((round) => scoreRound(round).map(({ total }, i) => (round.entries[i]!.absent ? null : total))))
const rows = computed(() => matchStandings(props.match).map(({ index, total }) => ({ player: props.match.players[index]!, total, rounds: scores.value.map((score) => score[index] ?? null) })))
const best = (round: number, score: number | null): boolean => score === Math.max(...scores.value[round]!.filter((s) => s !== null))
</script>

<template>
  <div class="paper sheet">
    <table>
      <thead>
        <tr>
          <th scope="col">Manche</th>
          <th v-for="(_, i) in scores" :key="i" scope="col"><button type="button" class="display" :disabled="locked" :aria-label="`Corriger la manche ${i + 1}`" @click="$emit('correct', i)">{{ i + 1 }}</button></th>
          <th scope="col">Total</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="(row, r) in rows" :key="r">
          <th scope="row">{{ row.player.name }}</th>
          <td v-for="(score, i) in row.rounds" :key="i" :class="{ best: best(i, score) }"><span v-if="score === null" role="img" aria-label="Pas encore arrivé">–</span><template v-else>{{ points(score) }}</template></td>
          <td class="display">{{ points(row.total) }}</td>
        </tr>
      </tbody>
    </table>
  </div>
</template>

<style scoped>
.sheet {
  padding: 8px 14px;
}
table {
  width: 100%;
  border-collapse: collapse;
  table-layout: fixed;
  text-align: right;
}
th:first-child {
  width: 36%;
  overflow: hidden;
  text-align: left;
  text-overflow: ellipsis;
  white-space: nowrap;
}
thead th {
  font-size: 14px;
  font-weight: 600;
  color: var(--muted);
}
thead button {
  width: 44px;
  max-width: 100%;
  height: 44px;
  border-radius: 7px;
  background: var(--felt);
  color: #fff;
  font-size: 18px;
}
thead button:disabled {
  background: none;
  color: var(--ink);
}
tbody tr {
  height: 38px;
  border-top: 1px solid #e4d9c4;
}
thead tr {
  height: 52px;
}
td.best {
  font-weight: 700;
}
td.display {
  font-size: 20px;
}
</style>
