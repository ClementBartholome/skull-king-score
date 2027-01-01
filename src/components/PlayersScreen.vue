<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import PlayerCard from './PlayerCard.vue'
import PlayerSheet from './PlayerSheet.vue'
import { keyOf } from '../domain/stats'
import { plural } from '../format'
import { knownPlayers } from '../players'
import { swallowTaps, useTapGuard } from '../tapGuard'

/** Tous les joueurs, en cartes étalées. Posé par-dessus l'écran ouvert, qui garde ainsi sa saisie. */
const emit = defineEmits<{ close: [] }>()
const dialog = ref<HTMLDialogElement>()
const { ignoreTaps, guard } = useTapGuard()
onMounted(() => {
  dialog.value?.showModal()
  ignoreTaps()
})

const players = computed(knownPlayers)
const groups = computed(() =>
  [
    { title: 'Les habitués', players: players.value.filter((p) => p.regular) },
    { title: 'Seulement dans le carnet', players: players.value.filter((p) => !p.regular) },
  ].filter((group) => group.players.length),
)
const openName = ref('')
const open = computed(() => (openName.value ? players.value.find((p) => keyOf(p.name) === keyOf(openName.value)) : undefined))

function close() {
  swallowTaps()
  dialog.value?.close()
}
</script>

<template>
  <dialog ref="dialog" class="wood" data-theme="shelf" aria-labelledby="players-title" @click.capture="guard" @close="emit('close')">
    <div class="screen">
      <div class="scroll content">
        <header>
          <div>
            <h1 id="players-title" tabindex="-1" autofocus>Joueurs</h1>
            <p>Touchez un joueur pour le modifier.</p>
          </div>
          <button type="button" class="icon-btn" aria-label="Fermer" @click="close">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
          </button>
        </header>
        <!-- Repérées par leur place : une carte renommée reste le même bouton et retrouve le focus. -->
        <section v-for="group in groups" :key="group.title">
          <h2>{{ group.title }}</h2>
          <div class="players">
            <button v-for="(p, i) in group.players" :key="i" type="button" aria-haspopup="dialog" @click="openName = p.name">
              <PlayerCard :name="p.name" :color="p.color" :height="104" />
              <strong>{{ p.name }}</strong><small>{{ plural(p.wins, 'victoire') }}</small>
            </button>
          </div>
        </section>
      </div>
    </div>
    <PlayerSheet v-if="open" :player="open" @close="openName = ''" />
  </dialog>
</template>

<style scoped>
.wood {
  width: 100%;
  max-width: none;
  height: 100dvh;
  max-height: none;
  margin: 0;
  padding: 0;
  border: 0;
  background: var(--felt) var(--motif);
  color: #fff;
  user-select: none;
}
.content {
  display: flex;
  flex-direction: column;
  gap: 22px;
  padding: 16px 20px calc(24px + env(safe-area-inset-bottom));
}
header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
}
header p {
  font-size: 15px;
  color: var(--soft);
}
h1 {
  outline: none;
}
.players {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 18px 8px;
  padding-top: 16px;
}
.players button {
  display: grid;
  justify-items: center;
  line-height: 1.25;
}
strong {
  max-width: 100%;
  margin-top: 8px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
small {
  font-size: 14px;
  color: var(--soft);
}
</style>
