<script setup lang="ts">
import { computed } from 'vue'
import { points } from '../format'
import ArtImage from './ArtImage.vue'
import type { ArtName } from './art'

/** `art` : l'illustration du vainqueur, propre à chaque jeu. */
const props = defineProps<{ ranking: { index: number; rank: number; name: string; total: number }[]; art: ArtName }>()
const podium = computed(() => props.ranking.slice(0, 3))
/** Un prénom long rétrécit pour tenir sur la carte du vainqueur. */
const winnerSize = (name: string): string => `${Math.min(32, Math.max(18, Math.floor(200 / name.length)))}px`
</script>

<template>
  <ol class="podium">
    <li v-for="(s, i) in podium" :key="s.index" :class="['place', `place-${i + 1}`]">
      <span class="rank display">{{ s.rank }}</span>
      <ArtImage v-if="i === 0" :name="art" :size="124" class="hat" />
      <span><strong class="display" :style="i === 0 && { fontSize: winnerSize(s.name) }">{{ s.name }}</strong><b>{{ points(s.total) }} pts</b></span>
    </li>
  </ol>
  <ul v-if="ranking.length > 3" class="others">
    <li v-for="s in ranking.slice(3)" :key="s.index"><span>{{ s.rank }}. {{ s.name }}</span><span>{{ points(s.total) }} pts</span></li>
  </ul>
</template>

<style scoped>
/* Les cartes se posent de la troisième à la première. */
@keyframes deal {
  from {
    opacity: 0;
    translate: 0 60px;
  }
}
.place {
  animation: deal 0.45s cubic-bezier(0.2, 1.3, 0.4, 1) backwards;
}
.place-2 {
  animation-delay: 0.2s;
}
.place-1 {
  animation-delay: 0.5s;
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
  white-space: nowrap;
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
</style>
