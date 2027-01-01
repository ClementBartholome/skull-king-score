<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import ArtImage from '../../../components/ArtImage.vue'
import type { ArtName } from '../../../components/art'
import GamePodium from '../../../components/GamePodium.vue'
import { longDate, plural, points } from '../../../format'
import { share } from '../../../share'
import RoundTable from '../components/RoundTable.vue'
import { matchStandings } from '../domain/match'
import { type Feat, matchFeats } from '../domain/stats'
import { useMindUpStore } from '../store'

const props = defineProps<{ id: string }>()
const store = useMindUpStore()
const router = useRouter()
const confirmDelete = ref(false)

const match = computed(() => store.state.history.find((m) => m.id === props.id))
const ranking = computed(() => (match.value ? matchStandings(match.value).map((s) => ({ ...s, name: match.value!.players[s.index]!.name })) : []))
const title = computed(() => {
  const winners = ranking.value.filter((s) => s.rank === 1).map((s) => s.name)
  return `${new Intl.ListFormat('fr').format(winners)} ${winners.length > 1 ? 'lisent' : 'lit'} dans vos pensées`
})
const feats = computed(() => (match.value ? matchFeats(match.value) : []))

const FEATS: Record<Feat['kind'], { art: ArtName; text: (value: number) => string }> = {
  round: { art: 'fleche', text: (v) => `a marqué ${points(v)} points en une manche.` },
  objectives: { art: 'boule', text: (v) => `a rempli ${plural(v, 'objectif')}.` },
  column: { art: 'mentaliste', text: (v) => `a réuni ${v} cartes dans une colonne.` },
}

const SHARE_LABELS = { idle: 'Partager', shared: 'Partager', copied: 'Copié', failed: 'Échec' }
const shareState = ref<keyof typeof SHARE_LABELS>('idle')

async function shareResult() {
  if (!match.value) return
  const lines = ranking.value.map(({ rank, name, total }) => `${rank}. ${name} : ${points(total)} pts`)
  shareState.value = await share([`Mind Up, ${longDate(match.value.finishedAt ?? match.value.startedAt)}`, ...lines].join('\n'))
}

function correct(round: number) {
  store.resume(props.id, round)
  router.replace({ name: 'mind-up-match' })
}

function remove() {
  store.remove(props.id)
  router.replace({ name: 'log' })
}
</script>

<template>
  <main v-if="match" class="screen">
    <div class="scroll">
      <h1>{{ title }}</h1>
      <p class="date">{{ longDate(match.finishedAt ?? match.startedAt) }}, {{ plural(match.rounds.length, 'manche') }}</p>
      <GamePodium :ranking="ranking" art="mentaliste-roi" />
      <section v-if="feats.length" class="feats">
        <h2>Coups d'éclat</h2>
        <p v-for="feat in feats" :key="feat.kind"><ArtImage :name="FEATS[feat.kind].art" :size="38" /><span><strong>{{ feat.name }}</strong> {{ FEATS[feat.kind].text(feat.value) }}</span></p>
      </section>
      <section class="rounds">
        <h2>Feuille de score</h2>
        <p>{{ store.state.current ? 'Terminez la partie en cours avant de corriger celle-ci.' : 'Touchez une manche pour la corriger.' }}</p>
        <RoundTable :match="match" :locked="!!store.state.current" @correct="correct" />
      </section>
      <!-- La confirmation change de côté, pour qu'un double appui ne supprime rien. -->
      <div class="two manage">
        <template v-if="confirmDelete">
          <button type="button" class="btn quiet" @click="remove">Oui, la supprimer</button>
          <button type="button" class="btn quiet" @click="confirmDelete = false">Non, la garder</button>
        </template>
        <button v-else type="button" class="btn quiet delete" @click="confirmDelete = true">Supprimer la partie</button>
      </div>
    </div>
    <nav class="dock three">
      <RouterLink class="btn primary" :to="{ name: 'mind-up-new' }">Revanche</RouterLink>
      <button type="button" class="btn" aria-live="polite" @click="shareResult">{{ SHARE_LABELS[shareState] }}</button>
      <RouterLink class="btn" :to="{ name: 'home' }">Terminer</RouterLink>
    </nav>
  </main>
  <main v-else class="screen missing">
    <p>Cette partie n'est plus dans le carnet.</p>
    <RouterLink class="btn primary" :to="{ name: 'home' }">Retour à l'accueil</RouterLink>
  </main>
</template>

<style scoped>
h1 {
  padding: 24px 20px 0;
  font-size: 34px;
  text-wrap: balance;
  overflow-wrap: anywhere;
}
.date {
  padding: 6px 20px 0;
  color: var(--soft);
}
.date::first-letter {
  text-transform: uppercase;
}
.feats {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 24px 20px 0;
  font-size: 17px;
}
.feats p {
  display: flex;
  align-items: center;
  gap: 12px;
}
.rounds {
  padding: 24px 16px 0;
}
.rounds > p {
  padding: 2px 0 10px;
  font-size: 15px;
  color: var(--soft);
}
.manage {
  padding: 20px 12px;
}
.delete {
  grid-column: 2;
}
.three {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 8px;
}
.three .btn {
  padding: 6px;
}
.missing {
  justify-content: center;
  gap: 20px;
  padding: 20px;
  text-align: center;
}
</style>
