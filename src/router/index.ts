import { createRouter, createWebHashHistory } from 'vue-router'
import { useGameStore } from '../stores/game'
import HomeView from '../views/HomeView.vue'

// Le mode « hash » évite toute configuration serveur sur un hébergement statique.
export const router = createRouter({
  history: createWebHashHistory(),
  routes: [
    { path: '/', name: 'home', component: HomeView },
    { path: '/nouvelle', name: 'new', component: () => import('../views/NewGameView.vue') },
    {
      path: '/partie',
      name: 'game',
      component: () => import('../views/GameView.vue'),
      beforeEnter: () => (useGameStore().state.current ? true : { name: 'home' }),
    },
    { path: '/resultat/:id', name: 'result', component: () => import('../views/ResultView.vue'), props: true },
    { path: '/carnet', name: 'log', component: () => import('../views/LogView.vue') },
    { path: '/:rest(.*)*', redirect: { name: 'home' } },
  ],
})
