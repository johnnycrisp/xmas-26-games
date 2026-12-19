import { createRouter, createWebHistory } from 'vue-router'
import HelloWorld from '../components/Home.vue'

const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', name: 'home', component: HelloWorld },
    { path: '/rory', name: 'rory', component: () => import('../views/RoryGame.vue') },
    { path: '/edie', name: 'edie', component: () => import('../views/EdieGame.vue') },
    { path: '/lyra', name: 'lyra', component: () => import('../views/LyraGame.vue') },
  ],
})

export default router
