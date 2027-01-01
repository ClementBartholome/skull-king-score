<script setup lang="ts">
import { computed } from 'vue'
import ArtImage from '../components/ArtImage.vue'
import { standings } from '../domain/scoring'
import { points } from '../format'
import { useGameStore } from '../stores/game'

const { state, schedule } = useGameStore()

const progress = computed(() => {
  const game = state.current
  if (!game) return ''
  const [leader, second] = standings(game)
  const where = `Manche ${game.rounds.length} sur ${schedule.value.length}`
  if (!leader || (game.rounds.length === 1 && game.phase !== 'score')) return where
  return second?.rank === 1
    ? `${where}, égalité à ${points(leader.total)} pts`
    : `${where}, ${game.players[leader.index]!.name} mène avec ${points(leader.total)} pts`
})
</script>

<template>
  <main class="screen">
    <div class="scroll">
      <h1>Skull King</h1>
      <div class="fan" aria-hidden="true">
        <div class="side left"><ArtImage name="pirate" :size="104" /></div>
        <div class="side right"><ArtImage name="sirene" :size="104" /></div>
        <div class="front"><ArtImage name="skullking" :size="142" /></div>
      </div>
      <section v-if="state.current" class="paper current">
        <h2>Partie en cours</h2>
        <p>{{ progress }}</p>
        <RouterLink class="btn primary" :to="{ name: 'game' }">Reprendre</RouterLink>
      </section>
      <p v-else class="intro">Une personne note, tout le monde joue. Les points se comptent tout seuls.</p>
    </div>
    <nav class="dock two">
      <RouterLink class="btn" :class="{ primary: !state.current }" :to="{ name: 'new' }">Nouvelle partie</RouterLink>
      <RouterLink class="btn" :to="{ name: 'log' }">Carnet de bord</RouterLink>
    </nav>
  </main>
</template>

<style scoped>
h1 {
  padding: 26px 20px 0;
  font-size: 44px;
}
.fan {
  position: relative;
  width: 390px;
  height: 318px;
  left: 50%;
  margin-left: -195px;
  transform-origin: top center;
}
@media (max-width: 389px) {
  .fan {
    transform: scale(0.9);
  }
}
@media (max-width: 345px) {
  .fan {
    transform: scale(0.8);
  }
}
.fan > div {
  position: absolute;
  border: 5px solid var(--card);
  border-radius: 15px;
  box-shadow: 0 7px 0 var(--felt-deep);
}
.side {
  top: 54px;
  width: 150px;
  height: 216px;
}
.side img {
  position: absolute;
  top: 14px;
}
.left {
  left: 16px;
  transform: rotate(-13deg);
  background: var(--gold);
}
.left img {
  left: 2px;
}
.right {
  right: 16px;
  transform: rotate(13deg);
  background: #a9dccf;
}
.right img {
  right: 2px;
}
.front {
  left: 111px;
  top: 24px;
  width: 168px;
  height: 256px;
  background: var(--red);
  display: flex;
  align-items: center;
  justify-content: center;
}
.current {
  margin: 0 16px 20px;
  padding: 18px;
}
.current h2 {
  font-size: 24px;
}
.current p {
  padding: 6px 0 16px;
  color: var(--muted);
  font-weight: 600;
}
.intro {
  padding: 8px 32px 24px;
  font-size: 18px;
  text-align: center;
  text-wrap: balance;
}
</style>
