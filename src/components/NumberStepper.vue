<script setup lang="ts">
const props = defineProps<{ label: string; min: number; max: number }>()
const model = defineModel<number>({ required: true })
const step = (delta: number) => (model.value = Math.min(props.max, Math.max(props.min, model.value + delta)))
</script>

<template>
  <div class="stepper paper" role="group" :aria-label="label">
    <button type="button" :aria-label="`${label} : moins`" :disabled="model <= min" @click="step(-1)">−</button>
    <output class="display">{{ model }}</output>
    <button type="button" :aria-label="`${label} : plus`" :disabled="model >= max" @click="step(1)">+</button>
  </div>
</template>

<style scoped>
.stepper {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: space-between;
  height: 48px;
  border-radius: 9px;
}
button {
  width: 44px;
  height: 48px;
  font-size: 25px;
  font-weight: 600;
}
button:disabled {
  opacity: 0.3;
}
output {
  font-size: 24px;
}
</style>
