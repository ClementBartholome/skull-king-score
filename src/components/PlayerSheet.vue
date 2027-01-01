<script setup lang="ts">
import { computed, nextTick, onMounted, ref } from 'vue'
import PlayerCard from './PlayerCard.vue'
import { cleanName, MAX_NAME } from '../domain/stats'
import { plural } from '../format'
import { bringBack, isTaken, type KnownPlayer, knownPlayers, mergeable, mergedColor, mergePlayers, ownerOf, updatePlayer } from '../players'
import { PLAYER_COLORS, useGameStore } from '../stores/game'
import { swallowTaps, useTapGuard } from '../tapGuard'

const props = defineProps<{ player: KnownPlayer }>()
const emit = defineEmits<{ close: [] }>()

/** Dans l'ordre de `PLAYER_COLORS`, pour les lecteurs d'écran. */
const COLOR_NAMES = ['Rouge', 'Bleu', 'Or', 'Violet', 'Noir', 'Rose', 'Turquoise', 'Brun', 'Olive', 'Gris bleu']

const dialog = ref<HTMLDialogElement>()
const heading = ref<HTMLElement>()
const { ignoreTaps, guard } = useTapGuard()
onMounted(() => {
  dialog.value?.showModal()
  ignoreTaps()
})

const mode = ref<'edit' | 'merge' | 'remove'>('edit')
/** Le panneau change sous le doigt : un double appui ne doit rien retirer ni réunir. */
async function show(next: typeof mode.value) {
  mode.value = next
  ignoreTaps()
  await nextTick()
  heading.value?.focus()
}

function close() {
  swallowTaps()
  dialog.value?.close()
  // Sans attendre l'événement « close » : un joueur renommé ou réuni fait disparaître le panneau avant.
  emit('close')
}

const name = ref(props.player.name)
const color = ref(props.player.color)
const clean = computed(() => cleanName(name.value))
const taken = computed(() => isTaken(props.player.name, clean.value))
/** Relu une seule fois : la liste parcourt toutes les parties. */
const known = computed(knownPlayers)
const swapped = computed(() => (color.value === props.player.color ? undefined : ownerOf(color.value, props.player.name, known.value)))
const colors = computed(() =>
  PLAYER_COLORS.map((value, i) => {
    const owner = value === color.value ? undefined : value === props.player.color ? swapped.value : ownerOf(value, props.player.name, known.value)
    return { value, owner: value === color.value ? clean.value : (owner?.name ?? ''), label: `${COLOR_NAMES[i]}${owner ? `, couleur de ${owner.name}` : ''}` }
  }),
)
const hint = computed(() => {
  if (taken.value) return `${clean.value} existe déjà. Si c'est la même personne, utilisez « Fusionner avec… ».`
  return swapped.value ? `${swapped.value.name} prend la couleur de ${props.player.name}.` : "Prendre la couleur d'un autre joueur échange les deux."
})
const changed = computed(() => clean.value !== props.player.name || color.value !== props.player.color)

function save() {
  if (changed.value && updatePlayer(props.player.name, clean.value, color.value)) close()
}

const candidates = computed(() => mergeable(props.player.name))
const otherName = ref('')
const other = computed(() => candidates.value.find((p) => p.name === otherName.value))
function merge() {
  if (other.value && mergePlayers(props.player.name, other.value.name)) close()
}

const store = useGameStore()
function remove() {
  store.removeFromCrew(props.player.name)
  close()
}
function restore() {
  bringBack(props.player.name)
  close()
}
</script>

<template>
  <dialog ref="dialog" class="dock" aria-labelledby="sheet-title" @click.capture="guard" @click.self="close" @close="emit('close')">
    <form v-if="mode === 'edit'" class="body" @submit.prevent="save">
      <h2 id="sheet-title" ref="heading" class="sr" tabindex="-1" autofocus>Modifier {{ player.name }}</h2>
      <div class="who">
        <PlayerCard :name="clean" :color="color" :height="92" />
        <div>
          <input v-model="name" type="text" :maxlength="MAX_NAME" autocomplete="off" autocapitalize="words" enterkeyhint="done" aria-label="Prénom" />
          <p>{{ plural(player.games, 'partie') }}, {{ plural(player.wins, 'victoire') }}</p>
        </div>
      </div>
      <div class="colors" role="group" aria-label="Couleur">
        <button v-for="c in colors" :key="c.value" type="button" :aria-pressed="c.value === color" :aria-label="c.label" @click="color = c.value">
          <PlayerCard :name="c.owner" :color="c.value" :height="44" />
        </button>
      </div>
      <p class="hint" role="status">{{ hint }}</p>
      <button type="submit" class="btn primary" :disabled="!clean || taken || !changed">Enregistrer</button>
      <div class="two">
        <button type="button" class="btn quiet" @click="show('merge')">Fusionner avec…</button>
        <button v-if="player.regular" type="button" class="btn quiet" @click="show('remove')">Retirer de la liste</button>
        <button v-else type="button" class="btn quiet" @click="restore">Remettre dans la liste</button>
      </div>
    </form>

    <div v-else-if="mode === 'merge'" class="body">
      <h2 id="sheet-title" ref="heading" tabindex="-1">{{ player.name }} est aussi…</h2>
      <p v-if="!candidates.length">{{ player.name }} a déjà joué avec tous les autres : ce sont des personnes différentes.</p>
      <template v-else>
        <div class="chips" role="group" aria-labelledby="sheet-title">
          <button v-for="p in candidates" :key="p.name" type="button" :aria-pressed="otherName === p.name" @click="otherName = p.name"><PlayerCard :name="p.name" :color="p.color" :height="28" />{{ p.name }}</button>
        </div>
        <template v-if="other">
          <div class="sum">
            <span><PlayerCard :name="player.name" :color="player.color" :height="56" />{{ plural(player.games, 'partie') }}</span><b class="display">+</b>
            <span><PlayerCard :name="other.name" :color="other.color" :height="56" />{{ plural(other.games, 'partie') }}</span><b class="display">=</b>
            <span><PlayerCard :name="other.name" :color="mergedColor(player, other)" :height="56" />{{ plural(player.games + other.games, 'partie') }}</span>
          </div>
          <p>Les parties de {{ player.name }} passent à {{ other.name }}. Une fusion ne se défait pas.</p>
        </template>
        <p v-else>Seuls apparaissent les joueurs qui n'ont jamais joué avec {{ player.name }}.</p>
        <button type="button" class="btn primary" :disabled="!other" @click="merge">{{ other ? `Tout réunir sous ${other.name}` : 'Choisir un joueur' }}</button>
      </template>
      <button type="button" class="btn quiet" @click="show('edit')">Retour</button>
    </div>

    <div v-else class="body">
      <h2 id="sheet-title" ref="heading" tabindex="-1">Retirer {{ player.name }} ?</h2>
      <p>Son prénom ne sera plus proposé pour une nouvelle partie.{{ player.seated ? ' Ses parties et ses statistiques restent dans le carnet.' : '' }}</p>
      <div class="two">
        <button type="button" class="btn" @click="show('edit')">Non, garder</button>
        <button type="button" class="btn danger" @click="remove">Oui, retirer</button>
      </div>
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
  color: inherit;
}
dialog::backdrop {
  background: rgb(0 0 0 / 0.55);
}
.body {
  display: flex;
  flex-direction: column;
  gap: 12px;
}
.body p {
  font-size: 15px;
  color: var(--soft);
}
h2 {
  outline: none;
}
.sr {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
}
.who {
  display: flex;
  align-items: center;
  gap: 14px;
}
.who > div {
  flex: 1;
  display: grid;
  gap: 6px;
}
input {
  width: 100%;
  height: 48px;
  padding: 0 14px;
  border: 2px dashed var(--dash);
  border-radius: 10px;
  background: none;
  color: #fff;
  font: inherit;
  font-size: 20px;
  font-weight: 700;
  user-select: text;
}
.colors {
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: 4px;
}
.colors button {
  display: grid;
  place-items: center;
  height: 58px;
  border-radius: 10px;
}
.colors button[aria-pressed='true'] {
  background: var(--gold);
}
/* Deux lignes d'avance : le bouton ne bouge pas quand le texte change. */
.hint {
  min-height: 2.8em;
}
/* Avec beaucoup de noms, seuls les prénoms défilent : les boutons restent visibles. */
.chips {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  max-height: 34dvh;
  overflow-y: auto;
}
.chips button {
  display: flex;
  align-items: center;
  gap: 8px;
  min-height: 46px;
  padding: 0 14px 0 10px;
  border-radius: 10px;
  background: var(--felt-light);
  font-weight: 700;
}
.chips button[aria-pressed='true'] {
  background: var(--gold);
  color: var(--ink);
}
.sum {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 12px 10px;
  border-radius: 12px;
  background: var(--felt);
}
.sum span {
  display: grid;
  justify-items: center;
  gap: 6px;
  font-size: 14px;
  font-weight: 600;
}
.sum b {
  padding-bottom: 24px;
  font-size: 28px;
  color: var(--gold);
}
.danger {
  background: var(--red);
}
.two .btn {
  padding: 4px;
}
</style>
