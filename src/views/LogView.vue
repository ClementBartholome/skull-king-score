<script setup lang="ts">
import { computed } from 'vue'
import ArtImage from '../components/ArtImage.vue'
import { standings } from '../domain/scoring'
import { playerStats } from '../domain/stats'
import type { Game } from '../domain/types'
import { longDate, plural, points } from '../format'
import { useGameStore } from '../stores/game'

const { state } = useGameStore()
const stats = computed(() => playerStats(state.history))
const percent = (made: number, bids: number) => (bids ? Math.round((100 * made) / bids) : 0)

function headline(game: Game): string {
  const [first, second] = standings(game).map((s) => ({ ...s, name: game.players[s.index]!.name }))
  if (second!.rank > 1) return `${first!.name} devant ${second!.name}`
  const leaders = standings(game).filter((s) => s.rank === 1).map((s) => game.players[s.index]!.name)
  return `${new Intl.ListFormat('fr').format(leaders)} à égalité`
}
</script>

<template>
  <main class="screen">
    <div class="scroll content">
      <header>
        <div>
          <h1>Carnet de bord</h1>
          <p v-if="state.history.length">{{ plural(state.history.length, 'partie') }}</p>
        </div>
        <RouterLink class="icon-btn" :to="{ name: 'home' }" aria-label="Retour à l'accueil">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
        </RouterLink>
      </header>

      <div v-if="!state.history.length" class="empty">
        <ArtImage name="butin" :size="150" />
        <p>Le coffre est vide. Terminez une partie pour lancer le classement de l'équipage.</p>
      </div>

      <template v-else>
        <section v-for="s in stats" :key="s.name" class="player">
          <p class="line"><strong>{{ s.name }}</strong><strong>{{ plural(s.wins, 'victoire') }}</strong></p>
          <div class="bar" aria-hidden="true"><div :style="{ width: `${percent(s.bidsMade, s.bids)}%` }" /></div>
          <p class="detail">{{ percent(s.bidsMade, s.bids) }} % de paris tenus, {{ plural(s.games, 'partie') }}, record {{ points(s.best) }}</p>
        </section>
        <h2>Dernières parties</h2>
        <RouterLink v-for="game in state.history" :key="game.id" class="game paper" :to="{ name: 'result', params: { id: game.id } }">
          <span><strong>{{ headline(game) }}</strong><small>{{ longDate(game.finishedAt ?? game.startedAt) }}, {{ plural(game.players.length, 'joueur') }}</small></span>
          <span class="display">{{ points(standings(game)[0]!.total) }}</span>
        </RouterLink>
      </template>
    </div>
  </main>
</template>

<style scoped>
.content {
  padding: 16px 20px calc(24px + env(safe-area-inset-bottom));
  display: flex;
  flex-direction: column;
  gap: 16px;
}
header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
}
header p,
.detail {
  font-size: 14px;
  color: var(--soft);
}
.empty {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 20px;
  text-align: center;
  font-size: 18px;
  text-wrap: balance;
}
.player {
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.line {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  font-size: 17px;
}
.bar {
  height: 14px;
  border-radius: 4px;
  background: var(--felt-deep);
}
.bar div {
  height: 100%;
  border-radius: 4px;
  background: var(--gold);
}
h2 {
  margin-top: 8px;
}
.game {
  flex: none;
  min-height: 58px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 8px 16px;
  text-decoration: none;
}
.game strong,
.game small {
  display: block;
  line-height: 1.3;
}
.game small {
  font-size: 14px;
  color: var(--muted);
}
.game small::first-letter {
  text-transform: uppercase;
}
.game .display {
  font-size: 22px;
}
</style>
