<script setup lang="ts">
import { computed, ref, useTemplateRef, watch } from 'vue'
import { bonusCap, canAddLoot, canUseHarry, changeTricks, cycleBonus, lootCount, removeLoot } from '../domain/round'
import { BONUS_RULES, hasGhost, LOOT_POINTS, maxDestroyed } from '../domain/rules'
import { isRoundValid, scoreRound, trickGap } from '../domain/scoring'
import type { BonusKey, Game, PlayerRound, Round } from '../domain/types'
import { plural, signed } from '../format'
import { NOBODY, useGameStore } from '../stores/game'
import { BONUS_UI } from './bonusUi'
import ArtImage from './ArtImage.vue'
import SegmentedControl from './SegmentedControl.vue'
import { useSelectedRow } from './useSelectedRow'

const props = defineProps<{ game: Game; round: Round }>()
const store = useGameStore()

const { selected } = store
const list = useTemplateRef('list')
useSelectedRow(list, selected)
const pickingAlly = ref(false)
// Annuler peut changer de joueur pendant le choix de l'allié : la question ne vaut plus pour personne.
watch(selected, () => (pickingAlly.value = false), { flush: 'sync' })

const settings = computed(() => props.game.settings)
const scores = computed(() => scoreRound(props.round, settings.value))
const entry = computed(() => props.round.entries[selected.value]!)
const score = computed(() => scores.value[selected.value]!)
const gap = computed(() => trickGap(props.round))
const valid = computed(() => isRoundValid(props.round))
const destroyable = computed(() => maxDestroyed(settings.value, props.round.cards))

const status = computed(() => {
  const expected = props.round.cards - props.round.destroyed
  if (gap.value < 0) return `${plural(-gap.value, 'pli')} en trop`
  if (gap.value === 0) return `${plural(expected, 'pli')} sur ${expected}`
  return hasGhost(props.game.players.length) ? `${plural(gap.value, 'pli')} pour Barbe Grise` : `${plural(gap.value, 'pli')} à attribuer`
})

const tiles = computed(() =>
  BONUS_RULES.filter((rule) => rule.max(settings.value) > 0).map((rule) => {
    const noTrick = score.value.tricks === 0 && !rule.withoutTrick
    const count = entry.value.bonuses[rule.key] ?? 0
    return {
      ...BONUS_UI[rule.key],
      key: rule.key,
      points: rule.points,
      count,
      noTrick,
      // Un bonus déjà noté reste toujours modifiable, même s'il ne compte plus.
      disabled: !count && (noTrick || bonusCap(props.round, selected.value, rule.key, settings.value) === 0),
    }
  }),
)

const loot = computed(() => lootCount(props.round, selected.value))

const note = computed(() => {
  if (!score.value.made) {
    if (settings.value.scoring === 'rascal') return Math.abs(score.value.bid - score.value.tricks) === 1 ? 'Pari raté : moitié des bonus' : 'Pari raté : bonus perdus'
    return settings.value.bonusOnMiss ? 'Pari raté : comptés' : 'Pari raté : non comptés'
  }
  return score.value.tricks === 0 ? 'Aucun pli remporté' : ''
})

/** Le pari et les bonus déjà notés, pour s'y retrouver sans ouvrir le panneau. */
function caption(index: number): string {
  const { bid, harry } = props.round.entries[index]!
  const { bonus, wager } = scores.value[index]!
  const extra = bonus + wager
  return `Pari ${harry ? `${bid} → ${bid! + harry}` : bid}${extra ? `, bonus ${signed(extra)}` : ''}`
}

const allies = computed(() => props.game.players.map((p, index) => ({ ...p, index })).filter((p) => p.index !== selected.value))

const harry = computed({
  get: () => entry.value.harry,
  set: (value: PlayerRound['harry']) => store.act((_, round) => (round.entries[selected.value]!.harry = value)),
})
const wager = computed({
  get: () => entry.value.wager,
  set: (value: PlayerRound['wager']) => store.act((_, round) => (round.entries[selected.value]!.wager = value)),
})
const harryOptions = computed(() =>
  ([-1, 0, 1] as const).map((value) => ({ value, text: signed(value), disabled: !canUseHarry(props.round, selected.value, value) })),
)

/** Ouvre les bonus d'un joueur ; un second appui les referme. */
function toggle(index: number) {
  selected.value = selected.value === index ? NOBODY : index
}

/** Le bouton pressé disparaît avec le panneau : le focus revient sur la ligne du joueur. */
function closePanel() {
  const row = list.value?.children[selected.value]
  selected.value = NOBODY
  row?.querySelector('button')?.focus({ preventScroll: true })
}

function tricks(index: number, delta: number) {
  // Panneau ouvert, il suit le joueur ; fermé, il le reste pour laisser voir toute la table.
  if (selected.value !== NOBODY && selected.value !== index) toggle(index)
  const next = scores.value[index]!.tricks + delta
  if (next >= 0 && next <= props.round.cards) store.act((_, round) => changeTricks(round, index, delta))
}

function tapBonus(key: BonusKey, noTrick: boolean) {
  store.act((_, round) => {
    if (noTrick) round.entries[selected.value]!.bonuses[key] = 0
    else cycleBonus(round, selected.value, key, settings.value)
  })
}

function tapLoot() {
  if (canAddLoot(props.round)) pickingAlly.value = true
  else if (loot.value) store.act((_, round) => removeLoot(round, selected.value))
}

function ally(index: number) {
  store.act((_, round) => round.loot.push([selected.value, index]))
  pickingAlly.value = false
}

function destroy() {
  store.act((_, round) => (round.destroyed = round.destroyed >= destroyable.value ? 0 : round.destroyed + 1))
}
</script>

<template>
  <div class="status">
    <p role="status" :class="{ alert: !valid }">{{ status }}</p>
    <button type="button" class="edit" aria-label="Modifier les paris" @click="store.goTo('bids')">
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20l1-5L16 4l4 4L9 19zM13.5 6.5l4 4" /></svg>Paris
    </button>
    <button v-if="destroyable" type="button" :aria-pressed="round.destroyed > 0" :aria-label="round.destroyed ? `Plis détruits : ${round.destroyed}` : undefined" @click="destroy">
      <ArtImage name="leviathan" :size="30" />{{ round.destroyed ? plural(round.destroyed, 'détruit') : 'Pli détruit' }}
    </button>
  </div>

  <div ref="list" class="scroll list">
    <div v-for="(player, i) in game.players" :key="i" class="row paper" :class="{ selected: selected === i }">
      <button type="button" class="who" :aria-expanded="selected === i" :aria-label="`Bonus de ${player.name}, ${caption(i)}`" @click="toggle(i)">
        <span class="swatch" :style="{ background: player.color }" />
        <span>
          <strong>{{ player.name }}</strong>
          <small :class="{ changed: round.entries[i]!.harry }">{{ caption(i) }}</small>
        </span>
      </button>
      <button type="button" class="step" :aria-label="`${player.name} : un pli de moins`" :disabled="scores[i]!.tricks === 0" @click="tricks(i, -1)">−</button>
      <output class="tricks display" :class="{ missed: !scores[i]!.made }" :aria-label="`Plis remportés par ${player.name}`">{{ scores[i]!.tricks }}</output>
      <button type="button" class="step" :aria-label="`${player.name} : un pli de plus`" :disabled="scores[i]!.tricks === round.cards" @click="tricks(i, 1)">+</button>
      <span class="points display" :class="{ negative: scores[i]!.total < 0 }">{{ signed(scores[i]!.total) }}</span>
    </div>
  </div>

  <div class="dock">
    <div v-if="pickingAlly" class="panel">
      <h2 class="ally"><ArtImage name="butin" :size="44" />Butin : qui est l'allié de {{ game.players[selected]!.name }} ?</h2>
      <div class="two allies">
        <button v-for="player in allies" :key="player.index" type="button" class="paper" @click="ally(player.index)">{{ player.name }}</button>
      </div>
      <div class="exits">
        <button v-if="loot" type="button" class="btn quiet" @click="store.act((_, r) => removeLoot(r, selected)), (pickingAlly = false)">Retirer ses Butins</button>
        <button type="button" class="btn quiet" @click="pickingAlly = false">Retour aux bonus</button>
      </div>
    </div>
    <p v-else-if="selected === NOBODY" class="tip">Touchez un joueur pour noter ses bonus.</p>
    <div v-else class="panel">
      <div class="head">
        <h2>Bonus de {{ game.players[selected]!.name }}</h2>
        <span>{{ note }}</span>
        <button type="button" class="close" aria-label="Refermer les bonus" @click="closePanel">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 9l7 7 7-7" /></svg>
        </button>
      </div>
      <div class="tiles">
        <button
          v-for="tile in tiles"
          :key="tile.key"
          type="button"
          class="tile paper"
          :class="{ on: tile.count }"
          :disabled="tile.disabled"
          :aria-label="`${tile.name}, ${signed(tile.points)} : ${tile.count}`"
          @click="tapBonus(tile.key, tile.noTrick)"
        >
          <ArtImage :name="tile.art" :size="36" /><span>{{ tile.label }}</span><strong>{{ signed(tile.points) }}</strong>
          <span v-if="tile.count" class="count">{{ tile.count }}</span>
        </button>
        <button v-if="settings.advancedCards" type="button" class="tile paper" :class="{ on: loot }" :disabled="!loot && !canAddLoot(round)" :aria-label="`Alliance de Butin, ${signed(LOOT_POINTS)} : ${loot}`" @click="tapLoot">
          <ArtImage name="butin" :size="36" /><span>Butin</span><strong>{{ signed(LOOT_POINTS) }}</strong>
          <span v-if="loot" class="count">{{ loot }}</span>
        </button>
      </div>
      <div v-if="settings.piratePowers" class="two powers">
        <div><small>Harry : changer le pari</small><SegmentedControl v-model="harry" label="Harry : changer le pari" :options="harryOptions" /></div>
        <div>
          <small>Rascal : points misés</small>
          <SegmentedControl v-model="wager" label="Rascal : points misés" :options="[{ value: 0, text: '0' }, { value: 10, text: '10' }, { value: 20, text: '20' }]" />
        </div>
      </div>
    </div>
    <button type="button" class="btn primary" :disabled="!valid" @click="store.validateRound()">{{ valid ? 'Valider la manche' : 'Vérifiez le nombre de plis' }}</button>
  </div>
</template>

<style scoped>
.status {
  display: flex;
  align-items: center;
  gap: 8px;
  min-height: 44px;
  padding: 0 16px;
  margin-bottom: 8px;
}
.status p {
  flex: 1;
  font-size: 15px;
  font-weight: 600;
}
.status .alert {
  color: var(--gold);
}
.status button {
  flex: none;
  display: flex;
  align-items: center;
  gap: 6px;
  height: 44px;
  padding: 0 14px 0 8px;
  border-radius: 22px;
  background: var(--felt-deep);
  font-size: 14px;
  font-weight: 600;
}
.status .edit {
  padding: 0 14px 0 12px;
}
.status button[aria-pressed='true'] {
  background: var(--gold);
  color: var(--ink);
}
.list {
  padding: 3px 16px 8px;
  display: flex;
  flex-direction: column;
  gap: 7px;
  scroll-padding: 6px;
}
.row {
  flex: none;
  display: flex;
  align-items: center;
  height: 60px;
  border-radius: 10px;
  box-shadow: 0 2px 0 var(--felt-deep);
}
.row.selected {
  box-shadow: 0 0 0 3px var(--gold);
}
.who {
  flex: 1;
  height: 100%;
  display: flex;
  align-items: center;
  gap: 10px;
  padding-left: 12px;
  text-align: left;
}
.who strong,
.who small {
  display: block;
  line-height: 1.25;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.who strong {
  font-size: 17px;
}
.who small {
  font-size: 13px;
  font-weight: 600;
  color: var(--muted);
}
.who .changed {
  color: var(--bad);
}
.step {
  flex: none;
  width: 44px;
  height: 48px;
  font-size: 26px;
  font-weight: 600;
}
.step:disabled {
  opacity: 0.3;
}
.tricks {
  flex: none;
  width: 38px;
  height: 44px;
  border-radius: 7px;
  background: var(--good);
  color: #fff;
  font-size: 26px;
  display: flex;
  align-items: center;
  justify-content: center;
}
.tricks.missed {
  background: var(--bad);
}
.points {
  flex: none;
  width: 60px;
  padding-right: 12px;
  text-align: right;
  font-size: 20px;
}
.points.negative {
  color: var(--bad);
}
.dock {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding-top: 12px;
}
.panel {
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
}
.close {
  flex: none;
  width: 44px;
  height: 36px;
  margin: -6px -10px -6px 0;
  display: flex;
  align-items: center;
  justify-content: center;
}
.tip {
  font-size: 15px;
  color: var(--soft);
  text-align: center;
  text-wrap: balance;
}
.head h2 {
  flex: 1;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.head span {
  flex: none;
  font-size: 13px;
  color: var(--soft);
}
.tiles {
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: 6px;
}
.tile {
  position: relative;
  height: 74px;
  padding: 4px 0;
  border-radius: 9px;
  background: var(--card);
  color: var(--ink);
  font-size: 12px;
  font-weight: 600;
  line-height: 1.15;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: space-between;
}
.tile.on {
  background: var(--gold);
}
.tile:disabled {
  opacity: 0.45;
}
.count {
  position: absolute;
  top: -5px;
  right: -3px;
  min-width: 22px;
  height: 22px;
  border-radius: 11px;
  background: var(--red);
  color: #fff;
  font-size: 13px;
  font-weight: 700;
  line-height: 22px;
  text-align: center;
}
.powers small {
  display: block;
  padding-bottom: 4px;
  font-size: 13px;
  font-weight: 600;
  color: var(--soft);
}
.ally {
  display: flex;
  align-items: center;
  gap: 10px;
}
.exits {
  display: flex;
}
.allies {
  max-height: 180px;
  overflow-y: auto;
}
.allies button {
  min-height: 50px;
  border-radius: 9px;
  background: var(--card);
  color: var(--ink);
  font-weight: 700;
  font-size: 17px;
}
/* Petits écrans : on resserre pour garder la table visible. */
@media (max-height: 740px) {
  .row {
    height: 52px;
  }
  .tile {
    height: 58px;
    padding: 3px 0;
  }
  .tile img {
    width: 26px;
    height: 26px;
  }
  .dock {
    gap: 8px;
    padding-bottom: calc(10px + env(safe-area-inset-bottom));
  }
  .btn.primary {
    min-height: 46px;
  }
}
</style>
