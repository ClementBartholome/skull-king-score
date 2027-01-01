<script setup lang="ts">
import { nextTick, onMounted, ref } from 'vue'
import { useTapGuard } from '../tapGuard'

/** Panneau commun à tous les jeux pour mettre en pause, terminer ou supprimer la partie en cours. */
const props = defineProps<{
  title: string
  /** Manches dont les points sont acquis. */
  completed: number
  /** Une manche est commencée : elle ne comptera pas si l'on termine maintenant. */
  ongoing: boolean
  canStop: boolean
  /** Rien n'a encore été joué : on supprime sans demander confirmation. */
  untouched: boolean
  /** La partie vient du carnet : on ne peut qu'abandonner les changements, pas la supprimer d'ici. */
  logged: boolean
  canPause?: boolean
}>()
const emit = defineEmits<{ close: []; pause: []; players: []; stop: []; discard: [] }>()

const dialog = ref<HTMLDialogElement>()
const confirming = ref(false)
const { ignoreTaps, guard } = useTapGuard()

onMounted(() => {
  dialog.value?.showModal()
  ignoreTaps()
})

const keep = ref<HTMLElement>()
async function discard() {
  if (props.untouched || confirming.value) return emit('discard')
  confirming.value = true
  ignoreTaps()
  await nextTick()
  keep.value?.focus()
}
</script>

<template>
  <dialog ref="dialog" class="dock" aria-labelledby="leave-title" @click.capture="guard" @click.self="dialog?.close()" @close="$emit('close')">
    <div v-if="confirming" class="choices">
      <h2 id="leave-title">{{ logged ? 'Abandonner les changements ?' : 'Supprimer la partie ?' }}</h2>
      <p role="alert">{{ logged ? 'Le carnet garde la partie telle qu\'elle était.' : 'Tout ce qui est saisi sera perdu, sans retour possible.' }}</p>
      <div class="two">
        <button ref="keep" type="button" class="btn" @click="confirming = false">Non, garder</button>
        <button type="button" class="btn danger" @click="discard">{{ logged ? 'Oui, abandonner' : 'Oui, supprimer' }}</button>
      </div>
    </div>
    <div v-else class="choices">
      <h2 id="leave-title">{{ title }}</h2>
      <p v-if="!completed">Aucune manche n'est terminée : il n'y a pas encore de score à garder.</p>
      <p v-else-if="!canStop">Pour terminer la partie, validez d'abord la manche corrigée.</p>
      <p v-else-if="ongoing">La manche en cours ne comptera pas dans le classement.</p>
      <button v-if="canStop" type="button" class="btn primary" @click="$emit('stop')">Terminer et voir le podium</button>
      <button v-if="canPause" type="button" class="btn" @click="$emit('pause')">Mettre en pause</button>
      <button v-if="canPause" type="button" class="btn" aria-haspopup="dialog" @click="$emit('players')">Modifier un joueur</button>
      <button type="button" class="btn" @click="discard">{{ logged ? 'Abandonner les changements' : 'Supprimer la partie' }}</button>
      <button type="button" class="btn quiet" @click="dialog?.close()">{{ canPause ? 'Continuer à jouer' : 'Annuler' }}</button>
    </div>
  </dialog>
</template>

<style scoped>
dialog {
  width: 100%;
  max-width: 480px;
  max-height: 100dvh;
  margin: auto auto 0;
  border: 0;
  user-select: none;
  color: inherit;
}
dialog::backdrop {
  background: rgb(0 0 0 / 0.55);
}
.choices {
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.choices p {
  color: var(--soft);
}
.danger {
  background: var(--red);
}
</style>
