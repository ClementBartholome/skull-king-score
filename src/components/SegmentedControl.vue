<script setup lang="ts" generic="T extends string | number | boolean">
defineProps<{ label: string; options: { value: T; text: string; disabled?: boolean }[] }>()
const model = defineModel<T>({ required: true })
</script>

<template>
  <div class="segments" role="group" :aria-label="label">
    <button
      v-for="option in options"
      :key="String(option.value)"
      type="button"
      :aria-pressed="model === option.value"
      :disabled="option.disabled"
      @click="model = option.value"
    >
      {{ option.text }}
    </button>
  </div>
</template>

<style scoped>
.segments {
  display: flex;
  gap: 5px;
}
button {
  flex: 1;
  min-height: 44px;
  padding: 4px 6px;
  border-radius: 8px;
  background: var(--felt-light);
  color: #fff;
  font-weight: 700;
  font-size: 15px;
}
button[aria-pressed='true'] {
  background: var(--gold);
  color: var(--ink);
}
button:disabled {
  opacity: 0.4;
}
</style>
