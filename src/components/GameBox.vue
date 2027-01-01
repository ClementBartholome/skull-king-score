<script setup lang="ts">
import type { RouteLocationRaw } from 'vue-router'
import ArtImage from './ArtImage.vue'
import type { ArtName } from './art'

/** Boîte de jeu vue de face, aux couleurs de la vraie mais avec nos propres dessins : épaisseur au-dessus et à droite, étiquette sur la planche. */
defineProps<{ name: string; art: ArtName; game: 'skull-king' | 'mind-up'; players: string; tag: [string, string]; playing: boolean; to: RouteLocationRaw }>()
</script>

<template>
  <RouterLink class="box" :class="game" :to="to">
    <span class="shadow" /><span class="top" /><span class="side" />
    <span class="front">
      <span class="cover"><ArtImage :name="art" :size="112" /></span>
      <span class="name display">{{ name }}</span>
      <span class="players" :class="{ playing }">{{ playing ? 'En cours' : players }}</span>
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
  --base: #5a2412;
  --light: #7a3a20;
  --deep: #2f1108;
  --strip: #2a0f07;
  --title: #f7b52c;
}
.mind-up {
  --base: #7a1422;
  --light: #a32a3a;
  --deep: #3d0810;
  --strip: #4d0b15;
  --title: var(--card);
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
  justify-content: center;
  margin-top: 12px;
}
.cover img {
  max-width: 100%;
  height: 100%;
  max-height: 116px;
  margin: auto;
  object-fit: contain;
}
/* Un mot par ligne, comme sur un couvercle. */
.name {
  flex: none;
  width: min-content;
  margin: 8px auto 20px;
  color: var(--title);
  font-size: clamp(36px, 12.6vw, 49px);
  line-height: 0.88;
  text-align: center;
}
.mind-up .name {
  transform: rotate(-8deg);
}
.players {
  flex: none;
  padding: 10px 0 11px;
  background: var(--strip);
  color: var(--card);
  font-size: 14px;
  font-weight: 600;
  line-height: 1;
  text-align: center;
}
.playing {
  background: var(--gold);
  color: var(--ink);
  font-weight: 700;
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
    margin-bottom: 14px;
  }
}
@media (max-height: 660px) {
  .cover {
    margin-top: 8px;
  }
  .name {
    margin: 2px auto 8px;
    font-size: min(12.6vw, 6.6vh, 44px);
  }
}
/* Plus la place pour un dessin lisible : le titre suffit. */
@media (max-height: 520px) {
  .cover {
    display: none;
  }
  .name {
    margin: auto;
  }
}
</style>
