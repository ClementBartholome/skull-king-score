import { createRouter, createWebHashHistory } from 'vue-router'
import { useGameStore } from '../stores/game'
import MindUpMatchView from '../games/mind-up/views/MatchView.vue'
import MindUpNewView from '../games/mind-up/views/NewMatchView.vue'
import MindUpResultView from '../games/mind-up/views/ResultView.vue'
import { useMindUpStore } from '../games/mind-up/store'
import GameView from '../views/GameView.vue'
import HomeView from '../views/HomeView.vue'
import LogView from '../views/LogView.vue'
import NewGameView from '../views/NewGameView.vue'
import ResultView from '../views/ResultView.vue'

declare module 'vue-router' {
  interface RouteMeta {
    /** Tapis de l'écran, défini dans styles.css. Sans thème, c'est celui de Skull King. */
    theme?: 'mind-up' | 'shelf'
  }
}

// Le mode « hash » évite toute configuration serveur sur un hébergement statique.
// Les vues sont importées d'un bloc : chargées à la demande, elles deviendraient introuvables
// dans une page restée ouverte pendant une mise à jour de l'app.
export const router = createRouter({
  history: createWebHashHistory(),
  routes: [
    { path: '/', name: 'home', component: HomeView, meta: { theme: 'shelf' } },
    { path: '/nouvelle', name: 'new', component: NewGameView },
    {
      path: '/partie',
      name: 'game',
      component: GameView,
      beforeEnter: () => (useGameStore().state.current ? true : { name: 'home' }),
    },
    { path: '/resultat/:id', name: 'result', component: ResultView, props: true },
    { path: '/mind-up/nouvelle', name: 'mind-up-new', component: MindUpNewView, meta: { theme: 'mind-up' } },
    {
      path: '/mind-up/partie',
      name: 'mind-up-match',
      component: MindUpMatchView,
      meta: { theme: 'mind-up' },
      beforeEnter: () => (useMindUpStore().state.current ? true : { name: 'home' }),
    },
    { path: '/mind-up/resultat/:id', name: 'mind-up-result', component: MindUpResultView, props: true, meta: { theme: 'mind-up' } },
    { path: '/carnet', name: 'log', component: LogView, meta: { theme: 'shelf' } },
    { path: '/:rest(.*)*', redirect: { name: 'home' } },
  ],
})

router.afterEach(({ meta }) => {
  const root = document.documentElement
  if (meta.theme) root.dataset.theme = meta.theme
  else delete root.dataset.theme
  // La barre d'état du téléphone prend la couleur du tapis.
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', getComputedStyle(root).getPropertyValue('--felt').trim())
})
