<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import PlayerCard from '../../../components/PlayerCard.vue'
import { points, signed } from '../../../format'
import { addCard, type Match, nextToCount, questions, removeCard } from '../domain/match'
import { CARDS_PER_COLOR, columnsOf, countOf, objectiveById, objectiveStatus } from '../domain/objectives'
import { handSize, isEntryComplete, scoreRound } from '../domain/scoring'
import { type CardColor, COLORS, type ObjectiveId, type Round } from '../domain/types'
import { useMindUpStore } from '../store'
import ColorSymbol from './ColorSymbol.vue'
import { COLOR_UI, objectiveUrl } from './ui'

const props = defineProps<{ match: Match; round: Round; index: number }>()
const store = useMindUpStore()
const { selected } = store

/** Joueurs à compter : un retardataire n'a rien dans les manches d'avant son arrivée. */
const present = computed(() => props.match.players.map((player, i) => ({ player, i })).filter(({ i }) => !props.round.entries[i]!.absent))
const hand = computed(() => handSize(props.index))
const entry = computed(() => props.round.entries[selected.value]!)
const scores = computed(() => scoreRound(props.round))
const complete = computed(() => isEntryComplete(entry.value, props.index))
const next = computed(() => nextToCount(props.round, props.index, selected.value))
const left = computed(() => hand.value - entry.value.cards.length)

/** Total tapé au clavier, encore incomplet : il ne rejoint la manche qu'une fois valide. */
const typing = ref<string | null>(null)
const numberOf = (text: string): number | null => (/\d/.test(text) ? Number(text) + 0 : null)
// « Annuler » change le total ou le joueur : la frappe en cours n'a plus cours.
watch([selected, () => entry.value.announced], ([player, announced], [before]) => {
  if (typing.value !== null && (player !== before || numberOf(typing.value) !== announced)) typing.value = null
})
/** Joueur que l'on compte carte par carte alors que la table annonce ses totaux. */
const byCards = ref<number | null>(null)
const untouched = computed(() => entry.value.announced === null && !entry.value.cards.length && entry.value.bonus === 0)
const announcing = computed(
  () => typing.value !== null || entry.value.announced !== null || (store.state.announcing && untouched.value && byCards.value !== selected.value),
)
const typed = computed(() => typing.value ?? (entry.value.announced === null ? '' : String(entry.value.announced)))

function press(key: string) {
  const digits = typed.value.replace('-', '')
  let text = typed.value
  if (key === '⌫') text = text.slice(0, -1)
  else if (key === '−') text = text.startsWith('-') ? digits : `-${digits}`
  else if (digits.length < 2) text = text === '0' ? key : text + key
  typing.value = text
  const value = numberOf(text)
  if (value !== entry.value.announced) store.editEntry((e) => (e.announced = value))
}

function toggleAnnounced() {
  if (announcing.value) {
    typing.value = null
    byCards.value = selected.value
    // Si d'autres ont annoncé leur total, ce joueur est une exception : le suivant retrouve le clavier.
    store.state.announcing = props.round.entries.some((e, i) => i !== selected.value && e.announced !== null)
    if (entry.value.announced !== null) store.editEntry((e) => (e.announced = null))
  } else {
    byCards.value = null
    store.state.announcing = true
    typing.value = ''
  }
}

function select(index: number) {
  typing.value = null
  selected.value = index
}

const label = (index: number): string => {
  const e = props.round.entries[index]!
  return isEntryComplete(e, props.index) ? points(scores.value[index]!.total) : e.cards.length ? '…' : '–'
}

const detail = computed(() => {
  if (announcing.value) return 'Total annoncé, bonus et objectif compris'
  if (!entry.value.cards.length) return 'Ses cartes, de gauche à droite'
  const { bonus, objectives } = scores.value[selected.value]!
  const counted = complete.value ? `${hand.value} cartes` : `${entry.value.cards.length} cartes sur ${hand.value}`
  return `${counted}, bonus ${signed(bonus)}${complete.value && props.round.objectives.length ? `, objectif ${signed(objectives)}` : ''}`
})
/** Les objectifs ne comptent qu'une fois la main complète : avant, ils feraient monter et descendre le score. */
const total = computed(() => {
  if (announcing.value) return typed.value.replace('-', '−') || '–'
  const score = scores.value[selected.value]!
  return points(complete.value ? score.total : score.columns + score.bonus)
})

const columns = computed(() => {
  const colors = columnsOf(entry.value)
  return props.round.order.map((value, i) => {
    const color = colors[i]
    return { value, color, count: color ? countOf(entry.value, color) : 0 }
  })
})

/** Résultat d'un objectif pour le joueur compté, vide tant qu'on ne peut pas le savoir. */
function outcome(id: ObjectiveId): string {
  if (announcing.value || !complete.value) return ''
  // Les comparaisons avec la table n'ont de sens qu'une fois tout le monde compté.
  const compares = ['pink-fewest', 'pink-most', 'purple-most'].includes(id)
  if (compares && next.value >= 0) return ''
  const status = objectiveStatus(props.round, id, selected.value)
  return status === 'unknown' ? '?' : status === 'met' ? signed(objectiveById(id).points) : '0'
}

/** Une couleur n'existe qu'en 12 exemplaires : au-delà, il y a une erreur de saisie. */
const excess = computed(() => COLORS.find((color) => props.round.entries.reduce((sum, e) => sum + (e.announced === null ? countOf(e, color) : 0), 0) > CARDS_PER_COLOR))

const pending = computed(() => (next.value < 0 && !excess.value ? questions(props.round) : []))
const asking = ref(false)
watch(pending, (list) => list.length || (asking.value = false))
const answers = ref<Partial<Record<ObjectiveId, number[]>>>({})

function toggleAnswer(id: ObjectiveId, player: number) {
  const winners = answers.value[id] ?? []
  answers.value[id] = winners.includes(player) ? winners.filter((p) => p !== player) : [...winners, player]
}

function advance() {
  typing.value = null
  if (next.value >= 0) store.countNext()
  else if (pending.value.length) {
    answers.value = {}
    asking.value = true
  } else store.closeRound()
}

function confirmAnswers() {
  store.decide(Object.fromEntries(pending.value.map(({ id }) => [id, answers.value[id] ?? []])))
  asking.value = false
  store.closeRound()
}

const add = (color: CardColor) => store.editEntry((e) => addCard(e, color, props.index))
const remove = (color: CardColor | undefined) => color && store.editEntry((e) => removeCard(e, color))
const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '−', '0', '⌫']
const KEY_LABELS: Record<string, string> = { '−': 'Score négatif', '⌫': 'Effacer' }
</script>

<template>
  <template v-if="asking && pending.length">
    <div class="scroll questions">
      <p class="hint">Un total a été annoncé sans ses cartes : l'app ne peut pas comparer toute la table.</p>
      <section v-for="{ id, players } in pending" :key="id">
        <p class="objective"><img :src="objectiveUrl(id)" width="40" height="55" alt="" /><span>{{ objectiveById(id).text }}</span></p>
        <h2>Qui remplit cet objectif ?</h2>
        <div class="chips">
          <button v-for="player in players" :key="player" type="button" :aria-pressed="answers[id]?.includes(player) ?? false" @click="toggleAnswer(id, player)">
            <PlayerCard :name="match.players[player]!.name" :color="match.players[player]!.color" :height="28" />{{ match.players[player]!.name }}
          </button>
        </div>
      </section>
      <p class="hint">Le joueur qui a annoncé son total a déjà compté ses objectifs.</p>
    </div>
    <div class="dock">
      <button type="button" class="btn primary" @click="confirmAnswers">{{ pending.some(({ id }) => answers[id]?.length) ? 'Valider' : 'Personne' }}</button>
      <button type="button" class="btn quiet" @click="asking = false">Revenir au décompte</button>
    </div>
  </template>

  <template v-else>
    <div class="count">
      <div class="tabs" :style="{ gridTemplateColumns: `repeat(${present.length}, minmax(0, 1fr))` }">
        <button v-for="{ player, i } in present" :key="i" type="button" :aria-pressed="i === selected" :aria-label="`Compter ${player.name}, ${label(i)}`" @click="select(i)">
          <span>{{ player.name }}</span><strong class="display"><PlayerCard :name="player.name" :color="player.color" :height="24" />{{ label(i) }}</strong>
        </button>
      </div>

      <p v-if="round.objectives.length === 1" class="objective">
        <img :src="objectiveUrl(round.objectives[0]!)" width="32" height="44" alt="" />
        <span>{{ objectiveById(round.objectives[0]!).text }}</span>
        <strong class="display">{{ outcome(round.objectives[0]!) }}</strong>
      </p>
      <ul v-else-if="round.objectives.length" class="objectives">
        <li v-for="id in round.objectives" :key="id"><img :src="objectiveUrl(id)" width="32" height="44" :alt="objectiveById(id).text" /><strong class="display">{{ outcome(id) }}</strong></li>
      </ul>

      <div class="hand paper" :class="{ announcing }">
        <div class="head">
          <p><strong>{{ match.players[selected]!.name }}</strong><small>{{ detail }}</small></p>
          <span class="total display">{{ total }}</span>
        </div>
        <div v-if="!announcing" class="columns">
          <button
            v-for="(column, i) in columns"
            :key="i"
            type="button"
            :disabled="!column.color"
            :aria-label="column.color ? `Colonne ${column.value}, ${column.count} ${COLOR_UI[column.color].name} : retirer une carte` : `Colonne ${column.value}, vide`"
            @click="remove(column.color)"
          >
            <span class="coin display">{{ column.value }}</span>
            <template v-if="column.color">
              <span
                v-for="k in column.count"
                :key="k"
                class="card"
                :style="{ background: COLOR_UI[column.color].background, top: `calc(38px + min(${22 * (k - 1)}px, (100% - 104px) * ${(k - 1) / Math.max(1, column.count - 1)}))` }"
              ><ColorSymbol :color="column.color" :size="17" /></span>
            </template>
            <span v-if="column.count" class="sum">{{ column.count * column.value }}</span>
          </button>
        </div>
      </div>
    </div>

    <div class="dock">
      <div v-if="announcing" class="keys">
        <button v-for="key in KEYS" :key="key" type="button" class="display" :aria-label="KEY_LABELS[key]" @click="press(key)">{{ key }}</button>
      </div>
      <template v-else>
        <div class="palette">
          <button v-for="color in COLORS" :key="color" type="button" :disabled="left <= 0" :aria-label="`Ajouter une carte ${COLOR_UI[color].name}`" @click="add(color)">
            <span :style="{ background: COLOR_UI[color].background }"><ColorSymbol :color="color" :size="30" /></span>
            <small>{{ COLOR_UI[color].name }}</small>
          </button>
        </div>
        <div class="bonuses">
          <span>Bonus : {{ signed(entry.bonus) }}</span>
          <button v-for="value in [-1, 1, 2]" :key="value" type="button" class="display" :class="{ malus: value < 0 }" :aria-label="`Bonus ${signed(value)}`" @click="store.editEntry((e) => (e.bonus += value))">{{ signed(value) }}</button>
        </div>
      </template>
      <p v-if="excess" class="excess" role="alert">Plus de {{ CARDS_PER_COLOR }} cartes en {{ COLOR_UI[excess].name }} : à vérifier.</p>
      <button type="button" class="btn primary" :disabled="!complete || (next < 0 && !!excess)" @click="advance">
        {{ !complete ? (announcing ? 'Total à saisir' : left > 1 ? `Encore ${left} cartes` : 'Encore 1 carte') : next < 0 ? 'Voir le classement' : `Au tour de ${match.players[next]!.name}` }}
      </button>
      <div class="two links">
        <button type="button" class="btn quiet" @click="toggleAnnounced">{{ announcing ? 'Carte par carte' : 'Total déjà compté' }}</button>
        <button type="button" class="btn quiet" @click="store.backToSetup()">{{ round.objectives.length ? 'Ordre et objectif' : 'Ordre des cartes' }}</button>
      </div>
    </div>
  </template>
</template>

<style scoped>
.count {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 0 16px 8px;
  overflow: hidden;
}
.tabs {
  flex: none;
  display: grid;
  gap: 5px;
}
.tabs button {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 54px;
  border-radius: 10px;
  background: var(--felt-deep);
  line-height: 1.15;
}
/* Sur fond sombre, le bord s'éclaircit : sinon les cartes foncées disparaissent. */
.tabs button[aria-pressed='false'],
.chips button[aria-pressed='false'] {
  --card-edge: #fffdf8;
}
.tabs button[aria-pressed='true'] {
  background: var(--card);
  color: var(--ink);
}
.tabs span {
  max-width: 100%;
  padding: 0 2px;
  overflow: hidden;
  font-size: 13px;
  font-weight: 700;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.tabs strong {
  display: flex;
  align-items: center;
  gap: 3px;
  font-size: 18px;
}
.objective {
  flex: none;
  display: flex;
  align-items: center;
  gap: 12px;
  font-size: 15px;
  font-weight: 600;
  line-height: 1.25;
}
.objective span {
  flex: 1;
}
.objective strong,
.objectives strong {
  font-size: 20px;
  color: var(--gold);
}
.objectives {
  flex: none;
  display: grid;
  grid-auto-columns: minmax(0, 1fr);
  grid-auto-flow: column;
  gap: 6px;
  margin: 0;
  padding: 0;
  list-style: none;
}
.objectives li {
  display: flex;
  align-items: center;
  gap: 5px;
  min-height: 44px;
}
.hand {
  flex: 1;
  min-height: 120px;
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 8px 12px 12px;
}
.head {
  flex: none;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}
.head strong,
.head small {
  display: block;
  line-height: 1.25;
}
.head strong {
  font-size: 18px;
}
.head small {
  font-size: 14px;
  font-weight: 600;
  color: var(--muted);
}
.total {
  flex: none;
  font-size: 42px;
}
.hand.announcing {
  flex: none;
  min-height: 0;
}
.columns {
  flex: 1;
  min-height: 0;
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: 6px;
}
.columns button {
  position: relative;
  overflow: hidden;
  border-radius: 8px;
  background: #f1e8d6;
}
.coin {
  position: absolute;
  top: 5px;
  left: 50%;
  width: 28px;
  height: 28px;
  margin-left: -14px;
  border: 2px solid var(--ink);
  border-radius: 14px;
  background: var(--gold);
  font-size: 18px;
  line-height: 24px;
  text-align: center;
}
.card {
  position: absolute;
  right: 5px;
  left: 5px;
  height: 42px;
  padding-top: 1px;
  border: 2px solid var(--ink);
  border-radius: 7px;
}
.card svg {
  display: block;
  margin: 0 auto;
}
.sum {
  position: absolute;
  right: 0;
  bottom: 2px;
  left: 0;
  font-size: 15px;
  font-weight: 700;
  line-height: 20px;
  text-align: center;
}
.dock {
  flex: none;
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding-top: 12px;
  padding-bottom: calc(6px + env(safe-area-inset-bottom));
}
.palette {
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: 8px;
}
.palette span {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 54px;
  border-radius: 10px;
}
.palette small {
  display: block;
  font-size: 13px;
  font-weight: 600;
  color: var(--soft);
}
.palette button:disabled {
  opacity: 0.45;
}
.bonuses {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 15px;
  font-weight: 600;
}
.bonuses span {
  flex: 1;
}
.bonuses button {
  width: 62px;
  height: 44px;
  border-radius: 22px;
  background: var(--card);
  color: var(--ink);
  font-size: 21px;
}
.bonuses .malus {
  background: var(--red);
  color: #fff;
}
.keys {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 8px;
}
.keys button {
  height: 46px;
  border-radius: 10px;
  background: var(--felt-light);
  font-size: 24px;
}
.links .btn {
  padding: 4px;
}
.excess {
  font-size: 15px;
  font-weight: 600;
  color: var(--gold);
}
.questions {
  display: flex;
  flex-direction: column;
  gap: 20px;
  padding: 6px 16px 16px;
}
.questions section {
  display: flex;
  flex-direction: column;
  gap: 12px;
}
.hint {
  font-size: 15px;
  color: var(--soft);
}
.chips {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}
.chips button {
  display: flex;
  align-items: center;
  gap: 8px;
  min-height: 46px;
  padding: 0 14px 0 10px;
  border-radius: 9px;
  background: var(--felt-light);
  font-weight: 700;
}
.chips button[aria-pressed='true'] {
  background: var(--gold);
  color: var(--ink);
}
/* Petit écran : les symboles suffisent à reconnaître les couleurs. */
@media (max-height: 700px) {
  .palette small {
    display: none;
  }
  .palette span {
    height: 46px;
  }
  .btn.primary {
    min-height: 48px;
  }
  .keys button {
    height: 42px;
  }
}
</style>
