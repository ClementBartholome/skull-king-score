<script setup lang="ts">
import { computed, ref } from 'vue'
import PlayerCard from '../components/PlayerCard.vue'
import BackupPanel from '../components/BackupPanel.vue'
import PlayersScreen from '../components/PlayersScreen.vue'
import ArtImage from '../components/ArtImage.vue'
import SegmentedControl from '../components/SegmentedControl.vue'
import { standings } from '../domain/scoring'
import { keyOf, playerStats } from '../domain/stats'
import { longDate, plural, points } from '../format'
import { matchStandings } from '../games/mind-up/domain/match'
import { playerStats as mindUpStats } from '../games/mind-up/domain/stats'
import { useMindUpStore } from '../games/mind-up/store'
import { useGameStore } from '../stores/game'

type Filter = 'all' | 'skull-king' | 'mind-up'

const { state: skullKing } = useGameStore()
const { state: mindUp } = useMindUpStore()

const managing = ref(false)
const chosen = ref<Filter>('all')
/** Les onglets n'apparaissent que si les deux jeux ont des parties. */
const both = computed(() => skullKing.history.length > 0 && mindUp.history.length > 0)
const filter = computed<Filter>(() => (both.value ? chosen.value : mindUp.history.length ? 'mind-up' : 'skull-king'))

const skullKingPlayers = computed(() => playerStats(skullKing.history))
const mindUpPlayers = computed(() => mindUpStats(mindUp.history))
/** La couleur du pion, d'après la partie la plus récente où joue chaque prénom. */
const colors = computed(() => new Map([...mindUp.history, ...skullKing.history].sort((a, b) => a.startedAt.localeCompare(b.startedAt)).flatMap((game) => game.players.map((p) => [keyOf(p.name), p.color] as const))))
const colorOf = (name: string): string => colors.value.get(keyOf(name)) ?? '#8c5a34'
const percent = (made: number, bids: number) => (bids ? Math.round((100 * made) / bids) : 0)

/** Parties gagnées par joueur, tous jeux confondus. Un même prénom désigne le même joueur. */
const wins = computed(() => {
  const players = new Map<string, { name: string; skullKing: number; mindUp: number }>()
  const add = (game: 'skullKing' | 'mindUp', stats: { name: string; wins: number }[]) => {
    for (const { name, wins } of stats) {
      const key = keyOf(name)
      const player = players.get(key) ?? { name, skullKing: 0, mindUp: 0 }
      player[game] += wins
      players.set(key, player)
    }
  }
  add('skullKing', skullKingPlayers.value)
  add('mindUp', mindUpPlayers.value)
  return [...players.values()].map((p) => ({ ...p, total: p.skullKing + p.mindUp })).sort((a, b) => b.total - a.total)
})
const mostWins = computed(() => Math.max(1, ...wins.value.map(({ total }) => total)))

function headline(players: { name: string }[], ranking: { index: number; rank: number }[]): string {
  const name = (place: number) => players[ranking[place]!.index]!.name
  if (ranking[1]!.rank > 1) return `${name(0)} devant ${name(1)}`
  return `${new Intl.ListFormat('fr').format(ranking.filter((s) => s.rank === 1).map((s) => players[s.index]!.name))} à égalité`
}

const games = computed(() => {
  const rows = [
    ...skullKing.history.map((game) => ({ game, kind: 'skull-king' as const, art: 'skullking' as const, route: 'result', label: 'Skull King', ranking: standings(game) })),
    ...mindUp.history.map((game) => ({ game, kind: 'mind-up' as const, art: 'mentaliste' as const, route: 'mind-up-result', label: 'Mind Up', ranking: matchStandings(game) })),
  ]
  return rows
    .filter(({ kind }) => filter.value === 'all' || kind === filter.value)
    .map(({ game, ranking, ...row }) => ({
      ...row,
      id: game.id,
      date: game.finishedAt ?? game.startedAt,
      players: game.players.length,
      headline: headline(game.players, ranking),
      best: ranking[0]!.total,
    }))
    .sort((a, b) => b.date.localeCompare(a.date))
})
</script>

<template>
  <main class="screen">
    <div class="scroll cover"><div class="page">
      <header>
        <div>
          <h1>Carnet de bord</h1>
          <p v-if="games.length">{{ plural(games.length, 'partie') }}</p>
        </div>
        <RouterLink class="icon-btn" :to="{ name: 'home' }" aria-label="Retour à l'accueil">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
        </RouterLink>
      </header>

      <div v-if="!games.length" class="empty">
        <ArtImage name="butin" :size="150" />
        <p>Le coffre est vide. Terminez une partie pour lancer le classement de la tablée.</p>
      </div>

      <template v-else>
        <SegmentedControl v-if="both" v-model="chosen" label="Jeu" :options="[{ value: 'all', text: 'Tous' }, { value: 'skull-king', text: 'Skull King' }, { value: 'mind-up', text: 'Mind Up' }]" />

        <section v-if="filter === 'all'" class="wins">
          <h2>Parties gagnées</h2>
          <p v-for="p in wins" :key="p.name">
            <PlayerCard :name="p.name" :color="colorOf(p.name)" :height="30" /><strong>{{ p.name }}</strong>
            <span class="stack" aria-hidden="true">
              <span v-if="p.skullKing" class="skull-king" :style="{ width: `${(100 * p.skullKing) / mostWins}%` }" />
              <span v-if="p.mindUp" class="mind-up" :style="{ width: `${(100 * p.mindUp) / mostWins}%` }" />
            </span>
            <span class="display" role="img" :aria-label="`${p.total}, dont ${p.skullKing} à Skull King et ${p.mindUp} à Mind Up`">{{ p.total }}</span>
          </p>
          <p class="legend" aria-hidden="true"><span class="skull-king" />Skull King<span class="mind-up" />Mind Up</p>
        </section>
        <template v-else-if="filter === 'skull-king'">
          <section v-for="s in skullKingPlayers" :key="s.name" class="player">
            <p class="line"><PlayerCard :name="s.name" :color="colorOf(s.name)" :height="30" /><strong class="name">{{ s.name }}</strong><strong>{{ plural(s.wins, 'victoire') }}</strong></p>
            <div class="bar" aria-hidden="true"><div :style="{ width: `${percent(s.bidsMade, s.bids)}%` }" /></div>
            <p class="detail">{{ percent(s.bidsMade, s.bids) }} % de paris tenus, {{ plural(s.games, 'partie') }}, record {{ points(s.best) }}</p>
          </section>
        </template>
        <template v-else>
          <section v-for="s in mindUpPlayers" :key="s.name" class="player">
            <p class="line"><PlayerCard :name="s.name" :color="colorOf(s.name)" :height="30" /><strong class="name">{{ s.name }}</strong><strong>{{ plural(s.wins, 'victoire') }}</strong></p>
            <p class="detail">{{ plural(s.games, 'partie') }}, record {{ points(s.best) }}</p>
          </section>
        </template>

        <button type="button" class="manage" aria-haspopup="dialog" @click="managing = true">Modifier les joueurs</button>

        <h2>Dernières parties</h2>
        <RouterLink v-for="game in games" :key="game.kind + game.id" class="game" :class="game.kind" :to="{ name: game.route, params: { id: game.id } }">
          <ArtImage :name="game.art" :size="44" />
          <span class="what"><strong>{{ game.headline }}</strong><small><template v-if="filter === 'all'">{{ game.label }}, {{ longDate(game.date) }}</template><template v-else>{{ longDate(game.date) }}, {{ plural(game.players, 'joueur') }}</template></small></span>
          <span class="display">{{ points(game.best) }}</span>
        </RouterLink>
      </template>

      <BackupPanel />
    </div></div>
    <!-- Hors de la page : l'écran garde les couleurs du bois, pas celles du papier. -->
    <PlayersScreen v-if="managing" @close="managing = false" />
  </main>
</template>

<style scoped>
/* Le carnet de l'étagère, ouvert : reliure bleue, page en papier et sa marge rouge. */
.cover {
  display: flex;
  flex-direction: column;
  padding: 10px 10px calc(10px + env(safe-area-inset-bottom)) 20px;
  background: linear-gradient(90deg, #1c4f68 14px, #2b6f8f 14px);
}
.page {
  --soft: var(--muted);
  --felt-light: #2b6f8f;
  --felt-deep: #e3d7bf;
  flex: 1 0 auto;
  border-radius: 4px 12px 12px 4px;
  background: linear-gradient(90deg, transparent 15px, #e9a79d 15px 17px, transparent 17px) #fbf5e8;
  color: var(--ink);
  padding: 16px 16px 24px 28px;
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
  align-items: center;
  gap: 8px;
  font-size: 17px;
}
.line .name {
  flex: 1;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.page :focus-visible {
  outline-color: var(--ink);
}
.page .bar div {
  background: #2b6f8f;
}
.page .icon-btn {
  background: #2b6f8f;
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
.manage {
  align-self: flex-start;
  min-height: 44px;
  margin: -8px 0;
  font-size: 15px;
  font-weight: 600;
  text-decoration: underline;
  text-underline-offset: 4px;
}
h2 {
  margin-top: 8px;
}
.skull-king {
  background: #0d5347;
}
.mind-up {
  background: #6d1521;
}
.game {
  flex: none;
  min-height: 64px;
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 8px 16px 8px 12px;
  border-radius: 12px;
  color: #fff;
  text-decoration: none;
}
.what {
  flex: 1;
}
.game strong,
.game small {
  display: block;
  line-height: 1.3;
}
.game small {
  font-size: 14px;
}
.game small::first-letter {
  text-transform: uppercase;
}
.game .display {
  font-size: 22px;
}
.wins {
  padding-bottom: 4px;
  border-bottom: 2px solid var(--felt-deep);
}
.wins h2 {
  margin: 0;
}
.wins p {
  display: flex;
  align-items: center;
  gap: 10px;
  min-height: 42px;
}
.wins strong {
  width: 72px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.wins .display {
  width: 24px;
  font-size: 22px;
  text-align: right;
}
.stack {
  flex: 1;
  display: flex;
  gap: 3px;
}
.stack span {
  height: 24px;
  border-radius: 4px;
}
.wins .mind-up {
  background: #b3293a;
}
.wins .legend {
  min-height: 32px;
  gap: 6px;
  font-size: 14px;
  font-weight: 600;
}
.legend span {
  width: 14px;
  height: 14px;
  border-radius: 4px;
}
.legend .mind-up {
  margin-left: 12px;
}
</style>
