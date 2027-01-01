<script setup lang="ts">
import type { RouteLocationRaw } from 'vue-router'
import ArtImage from './ArtImage.vue'
import type { ArtName } from './art'

/** Boîte de jeu vue de face : couvercle illustré, épaisseur au-dessus et à droite, étiquette sur la planche. */
defineProps<{ name: string; art: ArtName; game: 'skull-king' | 'mind-up'; players: string; tag: [string, string]; playing: boolean; to: RouteLocationRaw }>()
</script>

<template>
  <RouterLink class="box" :class="game" :to="to">
    <span class="shadow" /><span class="top" /><span class="side" />
    <span class="front">
      <span class="cover"><ArtImage :name="art" :size="124" /></span>
      <span class="name display">{{ name }}</span>
      <span class="players">{{ players }}</span>
      <span v-if="playing" class="flag">En cours</span>
    </span>
    <span class="tag paper"><strong>{{ tag[0] }}</strong><span>{{ tag[1] }}</span></span>
  </RouterLink>
</template>

<style scoped>
.box {
  --depth: 14px;
  position: relative;
  height: min(286px, 100% - 30px);
  margin-right: var(--depth);
  color: var(--ink);
  text-decoration: none;
}
.skull-king {
  --base: #0d5347;
  --light: #1d5b4f;
  --deep: #08362e;
  --text: #cfe6df;
  --ray: #c62f22;
  --ray-dark: #b0261a;
}
.mind-up {
  --base: #6d1521;
  --light: #8d2a37;
  --deep: #450a13;
  --text: #f3cfd0;
  --ray: #5a3a9a;
  --ray-dark: #4c2f86;
}
.shadow {
  position: absolute;
  inset: 4px -26px 0 14px;
  border-radius: 4px;
  background: #2a170d;
  opacity: 0.55;
}
.top {
  position: absolute;
  top: calc(-1 * var(--depth));
  left: 0;
  width: 100%;
  height: var(--depth);
  background: var(--light);
  transform: skewX(-45deg);
  transform-origin: bottom left;
}
.side {
  position: absolute;
  top: 0;
  left: 100%;
  width: var(--depth);
  height: 100%;
  background: var(--deep);
  transform: skewY(-45deg);
  transform-origin: top left;
}
.front {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  border: 2px solid var(--light);
  border-radius: 3px;
  background: var(--base);
}
.cover {
  flex: 1;
  min-height: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  margin: 8px 8px 0;
  padding: 8px 0;
  border-radius: 4px 4px 0 0;
  background: repeating-conic-gradient(from 7.5deg at 50% 58%, var(--ray) 0deg 15deg, var(--ray-dark) 15deg 30deg);
}
.cover img {
  max-width: 100%;
  max-height: 100%;
  object-fit: contain;
}
.name {
  flex: none;
  border: solid var(--gold);
  border-width: 3px 0;
  background: var(--card);
  font-size: clamp(21px, 6.4vw, 25px);
  line-height: 42px;
  text-align: center;
  white-space: nowrap;
}
.players {
  flex: none;
  padding: 14px 0 16px;
  color: var(--text);
  font-size: 14px;
  font-weight: 600;
  line-height: 1;
  text-align: center;
}
.flag {
  position: absolute;
  top: 12px;
  left: -2px;
  padding: 0 12px;
  border-radius: 0 14px 14px 0;
  background: var(--gold);
  font-size: 14px;
  font-weight: 700;
  line-height: 28px;
  box-shadow: 0 2px 0 rgb(0 0 0 / 0.35);
}
.tag {
  position: absolute;
  z-index: 1;
  top: calc(100% + 6px);
  right: 0;
  left: 0;
  padding: 6px 4px 7px;
  border-radius: 8px;
  font-size: 14px;
  line-height: 1.25;
  text-align: center;
  box-shadow: 0 3px 0 rgb(0 0 0 / 0.35);
}
.tag > * {
  display: block;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
@media (max-height: 700px) {
  .players {
    padding: 8px 0 9px;
  }
  .name {
    line-height: 36px;
  }
}
</style>
