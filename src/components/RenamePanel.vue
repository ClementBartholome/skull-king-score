<script setup lang="ts">
import { computed, nextTick, onMounted, ref } from 'vue'
import { cleanName, keyOf, MAX_NAME } from '../domain/stats'
import { isTaken, knownNames, renamePlayer } from '../players'
import { useTapGuard } from '../tapGuard'

const emit = defineEmits<{ close: [] }>()

const dialog = ref<HTMLDialogElement>()
const input = ref<HTMLInputElement>()
const known = computed(knownNames)
const from = ref('')
const to = ref('')
const { ignoreTaps, guard } = useTapGuard()
onMounted(() => {
  dialog.value?.showModal()
  ignoreTaps()
})

/** « Annuler » recouvre « Distribuer les cartes » : un double appui ne doit pas lancer la partie. */
function close() {
  // Avant la fermeture : l'événement « close » arrive trop tard pour arrêter le second appui.
  ignoreTaps()
  window.addEventListener('click', guard, true)
  setTimeout(() => window.removeEventListener('click', guard, true), 500)
  dialog.value?.close()
}

const clean = computed(() => cleanName(to.value))
const taken = computed(() => isTaken(from.value, clean.value))
const ready = computed(() => !!from.value && !!clean.value && clean.value !== from.value && !taken.value)
const label = computed(() => {
  if (!from.value) return 'Qui renommer ?'
  if (taken.value) return `${clean.value} existe déjà`
  return ready.value ? `Renommer en ${clean.value}` : 'Nouveau prénom ?'
})

async function pick(name: string) {
  from.value = to.value = name
  await nextTick()
  input.value?.select()
}

function rename() {
  if (ready.value && renamePlayer(from.value, clean.value)) close()
}
</script>

<template>
  <dialog ref="dialog" class="dock" aria-labelledby="rename-title" @click.capture="guard" @click.self="close" @close="emit('close')">
    <form @submit.prevent="rename">
      <h2 id="rename-title">Renommer un joueur</h2>
      <div class="chips" role="group" aria-label="Joueurs connus">
        <button v-for="name in known" :key="name" type="button" :aria-pressed="keyOf(name) === keyOf(from)" @click="pick(name)">{{ name }}</button>
      </div>
      <input v-if="from" ref="input" v-model="to" type="text" :maxlength="MAX_NAME" autocomplete="off" autocapitalize="words" enterkeyhint="done" :aria-label="`Nouveau prénom de ${from}`" />
      <p class="sr" role="status">{{ taken ? label : '' }}</p>
      <p>Ses parties déjà jouées suivent, dans tous les jeux.</p>
      <button type="submit" class="btn primary" :disabled="!ready">{{ label }}</button>
      <button type="button" class="btn quiet" @click="close">Annuler</button>
    </form>
  </dialog>
</template>

<style scoped>
dialog {
  width: 100%;
  max-width: 480px;
  max-height: 100dvh;
  margin: auto auto 0;
  border: 0;
  color: inherit;
}
dialog::backdrop {
  background: rgb(0 0 0 / 0.55);
}
form {
  display: flex;
  flex-direction: column;
  gap: 12px;
}
/* Avec beaucoup de noms, seuls les prénoms défilent : le champ et les boutons restent visibles. */
.chips {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  max-height: 32dvh;
  overflow-y: auto;
}
.chips button {
  min-height: 44px;
  padding: 0 14px;
  border-radius: 10px;
  background: var(--felt-light);
  font-weight: 700;
}
.chips button[aria-pressed='true'] {
  background: var(--gold);
  color: var(--ink);
}
input {
  height: 48px;
  padding: 0 14px;
  border: 2px dashed var(--dash);
  border-radius: 10px;
  background: none;
  color: #fff;
  font: inherit;
  font-weight: 600;
}
p {
  font-size: 14px;
  color: var(--soft);
}
.sr {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
}
.btn.quiet {
  margin-top: -6px;
}
</style>
