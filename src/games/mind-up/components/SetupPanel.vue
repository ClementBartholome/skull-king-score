<script setup lang="ts">
import { computed } from 'vue'
import ArtImage from '../../../components/ArtImage.vue'
import { plural, signed } from '../../../format'
import { isSetupDone, type Match, newcomers, OBJECTIVE_LIMITS, shuffledOrder, toggleOrder } from '../domain/match'
import { objectiveById } from '../domain/objectives'
import { handSize } from '../domain/scoring'
import type { Round, ScoreValue } from '../domain/types'
import { useMindUpStore } from '../store'
import { objectiveUrl } from './ui'

const props = defineProps<{ match: Match; round: Round; index: number }>()
const emit = defineEmits<{ objectives: [] }>()
const store = useMindUpStore()

const VALUES: ScoreValue[] = [1, 2, 3, 4, 5]
const limits = computed(() => OBJECTIVE_LIMITS[props.match.objectiveMode])
const ordered = computed(() => props.round.order.length === 5)
const ready = computed(() => isSetupDone(props.round, props.match.objectiveMode))
const reminder = computed(() => {
  const cards = handSize(props.index)
  if (props.index === 0) return `Distribuez ${cards} cartes à chacun.`
  const arrived = newcomers(props.match, props.index).map((p) => p.name)
  return arrived.length
    ? `Distribuez ${cards} cartes à ${new Intl.ListFormat('fr').format(arrived)}. Les autres reprennent les leurs et en piochent une.`
    : `Chacun reprend ses cartes et en pioche une : ${cards} en main.`
})
const missing = computed(() => (ordered.value ? `Choisissez ${plural(limits.value.min - props.round.objectives.length, 'objectif')}` : "Il manque l'ordre des cartes"))
</script>

<template>
  <div class="scroll content">
    <p v-if="match.editing === null" class="reminder paper"><ArtImage name="mentaliste" :size="56" /><span>{{ reminder }}</span></p>

    <section>
      <div class="title">
        <h2>L'ordre des cartes Score</h2>
        <button type="button" class="pill" @click="store.act((_, r) => (r.order = shuffledOrder()))">Tirer au sort</button>
      </div>
      <ol>
        <li v-for="place in 5" :key="place" :class="{ paper: round.order[place - 1] }"><span v-if="round.order[place - 1]" class="coin display">{{ round.order[place - 1] }}</span></li>
      </ol>
      <div class="values">
        <button v-for="value in VALUES" :key="value" type="button" class="display" :aria-pressed="round.order.includes(value)" :aria-label="`Carte Score ${value}`" @click="store.act((_, r) => (r.order = toggleOrder(r.order, value)))">{{ value }}</button>
      </div>
      <p class="hint">{{ ordered ? 'Chacun aligne ses cartes Score dans cet ordre.' : 'Touchez les valeurs de gauche à droite, ou tirez-les au sort.' }}</p>
    </section>

    <section v-if="limits.max">
      <div class="title">
        <h2>{{ limits.max === 1 ? 'Objectif de la manche' : 'Objectifs en jeu' }}</h2>
        <button type="button" class="pill" @click="$emit('objectives')">{{ round.objectives.length ? 'Changer' : 'Choisir' }}</button>
      </div>
      <p v-for="id in round.objectives" :key="id" class="objective">
        <img :src="objectiveUrl(id)" width="40" height="55" alt="" />
        <span>{{ objectiveById(id).text }}</span>
        <strong class="display">{{ signed(objectiveById(id).points) }}</strong>
      </p>
      <p v-if="!round.objectives.length" class="hint">{{ limits.max === 1 ? 'Révélez une carte Objectif, puis retrouvez-la dans la liste.' : 'Révélez les cartes Objectif, puis retrouvez-les dans la liste.' }}</p>
    </section>
  </div>
  <div class="dock">
    <button type="button" class="btn primary" :disabled="!ordered" @click="ready ? store.startCount() : emit('objectives')">{{ ready ? 'Compter les points' : missing }}</button>
  </div>
</template>

<style scoped>
.content {
  display: flex;
  flex-direction: column;
  gap: 20px;
  padding: 6px 16px 16px;
}
.reminder {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 12px 16px;
  font-weight: 600;
}
section {
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.title {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}
.pill {
  flex: none;
  min-height: 44px;
  padding: 0 16px;
  border-radius: 22px;
  background: var(--felt-light);
  font-size: 15px;
  font-weight: 700;
}
ol,
.values {
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: 8px;
  margin: 0;
  padding: 0;
  list-style: none;
}
li {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 84px;
  border: 2px dashed var(--dash);
  border-radius: 9px;
}
li.paper {
  border: 0;
}
.coin {
  width: 46px;
  height: 46px;
  border-radius: 23px;
  background: var(--gold);
  font-size: 30px;
  line-height: 46px;
  text-align: center;
}
.values button {
  height: 48px;
  border-radius: 9px;
  background: var(--felt-light);
  font-size: 22px;
}
.values button[aria-pressed='true'] {
  opacity: 0.4;
}
.hint {
  font-size: 14px;
  color: var(--soft);
}
.objective {
  display: flex;
  align-items: center;
  gap: 12px;
  font-weight: 600;
}
.objective span {
  flex: 1;
}
.objective strong {
  font-size: 22px;
  color: var(--gold);
}
</style>
