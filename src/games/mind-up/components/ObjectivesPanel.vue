<script setup lang="ts">
import { computed } from 'vue'
import { signed } from '../../../format'
import { type Match, OBJECTIVE_LIMITS } from '../domain/match'
import { OBJECTIVES } from '../domain/objectives'
import type { ObjectiveId, Round } from '../domain/types'
import { useMindUpStore } from '../store'
import { objectiveUrl } from './ui'

/** Référentiel des 14 objectifs, qui sert aussi à choisir ceux de la manche. */
const props = defineProps<{ match: Match; round: Round }>()
const emit = defineEmits<{ close: [] }>()
const store = useMindUpStore()
const limits = computed(() => OBJECTIVE_LIMITS[props.match.objectiveMode])

const hint = computed(() => {
  if (limits.value.max === 0) return 'Cette partie se joue sans objectif.'
  if (props.match.phase !== 'setup') return 'Les objectifs se choisissent au début de la manche.'
  return limits.value.max === 1 ? 'Touchez la carte révélée pour cette manche.' : 'Touchez les cartes révélées, une seule par lettre.'
})
const locked = computed(() => limits.value.max === 0 || props.match.phase !== 'setup')

/** Le compte y est : on revient seul à la manche. À « 3 à 5 », seule la table sait combien elle en veut. */
function pick(id: ObjectiveId) {
  store.pickObjective(id)
  const { min, max } = limits.value
  if (min === max && props.round.objectives.length === max) emit('close')
}
</script>

<template>
  <div class="scroll">
    <p class="hint">{{ hint }}</p>
    <div class="grid">
      <button
        v-for="objective in OBJECTIVES"
        :key="objective.id"
        type="button"
        :disabled="locked"
        :aria-pressed="round.objectives.includes(objective.id)"
        @click="pick(objective.id)"
      >
        <img :src="objectiveUrl(objective.id)" width="62" height="85" :alt="`${signed(objective.points)} points, lettre ${objective.letter}`" draggable="false" />
        <span>{{ objective.text }}</span>
      </button>
    </div>
  </div>
  <div class="dock"><button type="button" class="btn primary" @click="$emit('close')">Revenir à la manche</button></div>
</template>

<style scoped>
.hint {
  padding: 0 16px 10px;
  font-size: 15px;
  color: var(--soft);
}
.grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
  padding: 0 16px 16px;
}
button:not(.btn) {
  display: flex;
  align-items: center;
  gap: 8px;
  min-height: 104px;
  padding: 8px;
  border-radius: 10px;
  background: var(--felt-deep);
  font-size: 14px;
  font-weight: 600;
  line-height: 1.25;
  text-align: left;
}
button[aria-pressed='true'] {
  background: var(--gold);
  color: var(--ink);
}
</style>
