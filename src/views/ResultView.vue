<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import ArtImage from '../components/ArtImage.vue'
import type { ArtName } from '../components/art'
import ScoreSheet from '../components/ScoreSheet.vue'
import { standings } from '../domain/scoring'
import { gameFeats, type Feat } from '../domain/stats'
import { longDate, plural, points } from '../format'
import { resultText, share } from '../share'
import { useGameStore } from '../stores/game'

const props = defineProps<{ id: string }>()
const store = useGameStore()
const router = useRouter()
const confirmDelete = ref(false)

const game = computed(() => store.state.history.find((g) => g.id === props.id))
const ranking = computed(() => (game.value ? standings(game.value).map((s) => ({ ...s, name: game.value!.players[s.index]!.name })) : []))
const winners = computed(() => ranking.value.filter((s) => s.rank === 1).map((s) => s.name))
const title = computed(() => {
  const names = new Intl.ListFormat('fr').format(winners.value)
  return winners.value.length > 1 ? `${names}, Capitaines ex æquo` : `${names}, Capitaine des Sept Mers`
})
const podium = computed(() => ranking.value.slice(0, 3))
const feats = computed(() => (game.value ? gameFeats(game.value) : []))

const FEATS: Record<Feat['kind'], { art: ArtName; text: (feat: Feat, rounds: number) => string }> = {
  bids: { art: 'butin', text: (f, rounds) => `a tenu ${plural(f.value, 'pari')} sur ${rounds}.` },
  pirates: { art: 'pirate', text: (f) => `a capturé ${plural(f.value, 'pirate')}.` },
  zero: { art: 'leviathan', text: (f) => `a raté ${plural(f.value, 'pari')} à zéro.` },
  round: { art: '14noir', text: (f) => `a marqué ${points(f.value)} points en une manche.` },
}

const SHARE_LABELS = { idle: 'Partager', shared: 'Partager', copied: 'Copié', failed: 'Échec' }
const shareState = ref<keyof typeof SHARE_LABELS>('idle')

async function shareResult() {
  if (game.value) shareState.value = await share(resultText(game.value))
}

function correct(round: number) {
  store.resume(props.id, round)
  router.replace({ name: 'game' })
}

function remove() {
  store.remove(props.id)
  router.replace({ name: 'log' })
}
</script>

<template>
  <main v-if="game" class="screen">
    <div class="scroll">
      <h1>{{ title }}</h1>
      <p class="date">{{ longDate(game.finishedAt ?? game.startedAt) }}, {{ plural(game.rounds.length, 'manche') }}</p>
      <ol class="podium">
        <li v-for="(s, i) in podium" :key="s.index" :class="['place', `place-${i + 1}`]">
          <span class="rank display">{{ s.rank }}</span>
          <ArtImage v-if="i === 0" name="capitaine" :size="124" class="hat" />
          <span><strong class="display">{{ s.name }}</strong><b>{{ points(s.total) }} pts</b></span>
        </li>
      </ol>
      <ul v-if="ranking.length > 3" class="others">
        <li v-for="s in ranking.slice(3)" :key="s.index"><span>{{ s.rank }}. {{ s.name }}</span><span>{{ points(s.total) }} pts</span></li>
      </ul>
      <section v-if="feats.length" class="feats">
        <h2>Faits d'armes</h2>
        <p v-for="feat in feats" :key="feat.kind"><ArtImage :name="FEATS[feat.kind].art" :size="38" /><span><strong>{{ feat.name }}</strong> {{ FEATS[feat.kind].text(feat, game.rounds.length) }}</span></p>
      </section>
      <section class="rounds">
        <h2>Feuille de score</h2>
        <p>{{ store.state.current ? 'Terminez la partie en cours avant de corriger celle-ci.' : 'Touchez une manche pour la corriger.' }}</p>
        <ScoreSheet :game="game" :locked="!!store.state.current" @correct="correct" />
      </section>
      <!-- La confirmation change de côté, pour qu'un double appui ne supprime rien. -->
      <div v-if="confirmDelete" class="two manage">
        <button type="button" class="btn quiet" @click="remove">Oui, la supprimer</button>
        <button type="button" class="btn quiet" @click="confirmDelete = false">Non, la garder</button>
      </div>
      <div v-else class="two manage">
        <button type="button" class="btn quiet delete" @click="confirmDelete = true">Supprimer la partie</button>
      </div>
    </div>
    <nav class="dock three">
      <RouterLink class="btn primary" :to="{ name: 'new' }">Revanche</RouterLink>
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
.three {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 8px;
}
.three .btn {
  padding: 6px;
}
.rounds {
  padding: 24px 16px 0;
}
.rounds p {
  padding: 2px 0 10px;
  font-size: 15px;
  color: var(--soft);
}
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
ol,
ul {
  list-style: none;
  margin: 0;
  padding: 0;
}
.podium {
  position: relative;
  width: 390px;
  height: 330px;
  left: 50%;
  margin-left: -195px;
  transform-origin: top center;
}
@media (max-width: 389px) {
  .podium {
    transform: scale(0.9);
  }
}
@media (max-width: 345px) {
  .podium {
    transform: scale(0.8);
  }
}
.place {
  position: absolute;
  background: var(--card);
  color: var(--ink);
  border-radius: 14px;
  box-shadow: 0 6px 0 var(--felt-deep);
  display: flex;
  flex-direction: column;
  justify-content: space-between;
}
.place strong,
.place b {
  display: block;
  line-height: 1.15;
}
.place strong {
  overflow: hidden;
  text-overflow: ellipsis;
}
.place-1 {
  z-index: 1;
  left: 118px;
  top: 28px;
  width: 154px;
  height: 262px;
  padding: 18px;
  border-radius: 16px;
  background: var(--gold);
}
.place-1 .rank {
  font-size: 54px;
  line-height: 1;
}
.place-1 strong {
  font-size: 32px;
}
.place-1 b {
  font-size: 20px;
}
.hat {
  position: absolute;
  left: 15px;
  top: 58px;
}
.place-2,
.place-3 {
  top: 88px;
  width: 136px;
  height: 200px;
  padding: 14px 11px;
}
.place-2 .rank,
.place-3 .rank {
  font-size: 38px;
  line-height: 1;
}
.place-2 strong,
.place-3 strong {
  font-size: 21px;
  max-width: 92px;
}
.place-2 {
  left: 14px;
  transform: rotate(-9deg);
}
.place-2 .rank {
  color: var(--red);
}
.place-3 {
  right: 14px;
  transform: rotate(9deg);
  text-align: right;
}
.place-3 strong {
  margin-left: auto;
}
.place-3 .rank {
  color: #8a5f00;
}
.others {
  padding: 0 20px;
  display: flex;
  flex-direction: column;
  gap: 10px;
  font-size: 17px;
  font-weight: 700;
}
.others li {
  display: flex;
  justify-content: space-between;
  gap: 12px;
}
.feats {
  padding: 24px 20px 0;
  display: flex;
  flex-direction: column;
  gap: 10px;
  font-size: 17px;
}
.feats p {
  display: flex;
  align-items: center;
  gap: 12px;
}
.manage {
  padding: 20px 12px;
}
.delete {
  grid-column: 2;
}
.missing {
  justify-content: center;
  gap: 20px;
  padding: 20px;
  text-align: center;
}
</style>
