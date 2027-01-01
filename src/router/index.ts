import { createRouter, createWebHashHistory } from 'vue-router'
import { useGameStore } from '../stores/game'
import GameView from '../views/GameView.vue'
import HomeView from '../views/HomeView.vue'
import LogView from '../views/LogView.vue'
import NewGameView from '../views/NewGameView.vue'
import ResultView from '../views/ResultView.vue'

// Le mode « hash » évite toute configuration serveur sur un hébergement statique.
// Les vues sont importées d'un bloc : chargées à la demande, elles deviendraient introuvables
// dans une page restée ouverte pendant une mise à jour de l'app.
export const router = createRouter({
  history: createWebHashHistory(),
  routes: [
    { path: '/', name: 'home', component: HomeView },
    { path: '/nouvelle', name: 'new', component: NewGameView },
    {
      path: '/partie',
      name: 'game',
      component: GameView,
      beforeEnter: () => (useGameStore().state.current ? true : { name: 'home' }),
    },
    { path: '/resultat/:id', name: 'result', component: ResultView, props: true },
    { path: '/carnet', name: 'log', component: LogView },
    { path: '/:rest(.*)*', redirect: { name: 'home' } },
  ],
})
