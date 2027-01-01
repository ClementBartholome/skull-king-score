<script setup lang="ts">
import { computed } from 'vue'
import type { GameSettings } from '../domain/types'
import { useGameStore } from '../stores/game'
import ArtImage from './ArtImage.vue'
import { helpRows } from './bonusUi'
import SegmentedControl from './SegmentedControl.vue'

const props = defineProps<{ settings: GameSettings }>()
defineEmits<{ close: [] }>()

const bonusOnMiss = computed({
  get: () => props.settings.bonusOnMiss,
  set: (value: boolean) => useGameStore().setBonusOnMiss(value),
})
</script>

<template>
  <div class="scroll list">
    <div v-if="settings.scoring === 'skull-king'" class="rule">
      <span>Bonus quand le pari est raté</span>
      <SegmentedControl v-model="bonusOnMiss" label="Bonus quand le pari est raté" :options="[{ value: false, text: 'Non comptés' }, { value: true, text: 'Comptés' }]" />
    </div>
    <p v-else class="rule">À un pli d'écart, la moitié des bonus. Au-delà, rien.</p>
    <div v-for="row in helpRows(settings)" :key="row.title" class="row paper">
      <ArtImage :name="row.art" :size="38" />
      <span class="text"><strong>{{ row.title }}</strong><small>{{ row.detail }}</small></span>
      <span class="value display" :class="{ none: row.value === '0' }">{{ row.value }}</span>
    </div>
  </div>
  <div class="dock"><button type="button" class="btn primary" @click="$emit('close')">Revenir à la partie</button></div>
</template>

<style scoped>
.list {
  padding: 4px 16px 10px;
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.rule {
  display: flex;
  align-items: center;
  gap: 12px;
  padding-bottom: 4px;
  font-size: 15px;
  font-weight: 600;
  line-height: 1.3;
}
.rule span {
  flex: 1;
}
.rule .segments {
  flex: none;
  width: 226px;
  white-space: nowrap;
}
.row {
  flex: none;
  min-height: 54px;
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 7px 14px 7px 10px;
  border-radius: 10px;
}
.text {
  flex: 1;
}
.text strong,
.text small {
  display: block;
  line-height: 1.3;
}
.text strong {
  font-size: 15px;
}
.text small {
  font-size: 14px;
  color: var(--muted);
}
.value {
  font-size: 26px;
  color: var(--good);
}
.value.none {
  color: var(--bad);
}
</style>
