<script setup lang="ts">
import { computed, ref } from 'vue'
import { totals } from '../domain/scoring'
import type { Game, Round } from '../domain/types'
import { plural, points } from '../format'
import { useGameStore } from '../stores/game'

const props = defineProps<{ game: Game; round: Round }>()
const store = useGameStore()

const firstMissing = () => Math.max(0, props.round.entries.findIndex((e) => e.bid === null))
const selected = ref(firstMissing())
const sums = computed(() => totals(props.game))
const missing = computed(() => props.round.entries.filter((e) => e.bid === null).length)
const announced = computed(() => props.round.entries.reduce((sum, e) => sum + (e.bid ?? 0), 0))

function pick(bid: number) {
  const index = selected.value
  store.act((_, round) => (round.entries[index]!.bid = bid))
  // Passe au prochain joueur sans pari, en suivant l'ordre de la table.
  const count = props.round.entries.length
  for (let step = 1; step < count; step++) {
    const next = (index + step) % count
    if (props.round.entries[next]!.bid === null) {
      selected.value = next
      return
    }
  }
}
</script>

<template>
  <div class="scroll list">
    <button v-for="(player, i) in game.players" :key="i" type="button" class="row paper" :aria-pressed="selected === i" @click="selected = i">
      <span class="swatch" :style="{ background: player.color }" />
      <span class="name">{{ player.name }}</span>
      <span class="total">{{ points(sums[i]!) }} pts</span>
      <span class="bid display" :class="{ empty: round.entries[i]!.bid === null }">{{ round.entries[i]!.bid }}</span>
    </button>
  </div>
  <div class="dock">
    <div class="head">
      <h2>Pari de {{ game.players[selected]!.name }}</h2>
      <span>{{ plural(announced, 'pli') }} pour {{ plural(round.cards, 'carte') }}</span>
    </div>
    <div class="pad">
      <button v-for="n in round.cards + 1" :key="n" type="button" class="paper display" :aria-pressed="round.entries[selected]!.bid === n - 1" @click="pick(n - 1)">{{ n - 1 }}</button>
    </div>
    <button type="button" class="btn primary" :disabled="missing > 0" @click="store.startPlay()">{{ missing ? `Encore ${plural(missing, 'pari')}` : 'Yo-ho-ho ! Lancer la manche' }}</button>
  </div>
</template>

<style scoped>
.list {
  padding: 6px 16px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.row {
  flex: none;
  min-height: 62px;
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 0 8px 0 14px;
  border-radius: 10px;
  text-align: left;
  color: var(--ink);
  background: var(--card);
  box-shadow: 0 2px 0 var(--felt-deep);
}
.row[aria-pressed='true'] {
  box-shadow: 0 0 0 3px var(--gold);
}
.name {
  flex: 1;
  font-weight: 600;
  font-size: 18px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.total {
  flex: none;
  font-size: 14px;
  color: var(--muted);
}
.bid {
  flex: none;
  width: 48px;
  height: 46px;
  border-radius: 7px;
  background: var(--felt);
  color: #fff;
  font-size: 28px;
  display: flex;
  align-items: center;
  justify-content: center;
}
.bid.empty {
  background: #e6e4dc;
}
.dock {
  display: flex;
  flex-direction: column;
  gap: 12px;
}
.head {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  gap: 12px;
}
.head span {
  flex: none;
  font-size: 14px;
  color: var(--soft);
}
.pad {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 8px;
}
.pad button {
  height: 54px;
  border-radius: 9px;
  font-size: 26px;
  background: var(--card);
  color: var(--ink);
}
.pad button[aria-pressed='true'] {
  background: var(--gold);
}
@media (max-height: 700px) {
  .row {
    min-height: 52px;
  }
  .bid {
    height: 40px;
  }
  .pad button {
    height: 46px;
  }
}
</style>
