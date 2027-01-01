<script setup lang="ts">
import { computed, useTemplateRef } from 'vue'
import PlayerCard from './PlayerCard.vue'
import { dealerIndex } from '../domain/round'
import { totals } from '../domain/scoring'
import type { Game, Round } from '../domain/types'
import { plural, points } from '../format'
import { useGameStore } from '../stores/game'
import { useSelectedRow } from './useSelectedRow'

const props = defineProps<{ game: Game; round: Round }>()
const store = useGameStore()

const { selected } = store
useSelectedRow(useTemplateRef('list'), selected)
const sums = computed(() => totals(props.game))
const dealer = computed(() => dealerIndex(props.game))
const missing = computed(() => props.round.entries.filter((e) => e.bid === null).length)
const announced = computed(() => props.round.entries.reduce((sum, e) => sum + (e.bid ?? 0), 0))
</script>

<template>
  <div v-if="game.editing === null" class="status">
    <p><strong>{{ game.players[dealer]!.name }}</strong> distribue et commence</p>
    <button type="button" aria-label="Passer la donne au joueur suivant" @click="store.passDealer()">Changer</button>
  </div>
  <div ref="list" class="scroll list">
    <template v-for="(player, i) in game.players" :key="i">
      <button v-if="!round.entries[i]!.absent" :data-player="i" type="button" class="row paper" :aria-pressed="selected === i" @click="selected = i">
        <PlayerCard :name="player.name" :color="player.color" :height="36" />
        <span class="name">{{ player.name }}</span>
        <span class="total">{{ points(sums[i]!) }} pts</span>
        <span class="bid display" :class="{ empty: round.entries[i]!.bid === null }">{{ round.entries[i]!.bid }}</span>
      </button>
    </template>
  </div>
  <div class="dock">
    <div class="head">
      <h2 aria-live="polite">Pari de {{ game.players[selected]!.name }}</h2>
      <span>{{ plural(announced, 'pli') }} pour {{ plural(round.cards, 'carte') }}</span>
    </div>
    <div class="pad" :style="{ '--columns': Math.min(6, Math.max(4, round.cards + 1)) }">
      <button v-for="n in round.cards + 1" :key="n" type="button" class="paper display" :aria-pressed="round.entries[selected]!.bid === n - 1" @click="store.bid(n - 1)">{{ n - 1 }}</button>
    </div>
    <button type="button" class="btn primary" :disabled="missing > 0" @click="store.goTo('play')">{{ missing ? `Encore ${plural(missing, 'pari')}` : 'Yo-ho-ho ! Lancer la manche' }}</button>
  </div>
</template>

<style scoped>
.list {
  padding: 6px 16px;
  display: flex;
  flex-direction: column;
  gap: 8px;
  scroll-padding: 6px;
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
  grid-template-columns: repeat(var(--columns), minmax(0, 1fr));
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
