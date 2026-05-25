import { createRouter, createWebHistory } from 'vue-router'
import { isLoggedIn } from '@/utils/auth'

const router = createRouter({
  history: createWebHistory(),
  routes: [
    {
      path: '/login',
      name: 'login',
      component: () => import('@/views/LoginView.vue'),
      meta: { guest: true },
    },
    {
      path: '/',
      component: () => import('@/layout/MainLayout.vue'),
      meta: { requiresAuth: true },
      children: [
        {
          path: '',
          redirect: '/market',
        },
        {
          path: 'market',
          name: 'market',
          component: () => import('@/views/MarketView.vue'),
          meta: { title: '行情概览' },
        },
        {
          path: 'explore',
          name: 'explore',
          component: () => import('@/views/ExploreView.vue'),
          meta: { title: '标的查询' },
        },
        {
          path: 'global',
          name: 'global',
          component: () => import('@/views/GlobalView.vue'),
          meta: { title: '全球股指' },
        },
        {
          path: 'bond',
          name: 'bond',
          component: () => import('@/views/BondView.vue'),
          meta: { title: '债券收益率' },
        },
        {
          path: 'watchlist',
          name: 'watchlist',
          component: () => import('@/views/WatchlistView.vue'),
          meta: { title: '自选管理' },
        },
        {
          path: 'alerts',
          name: 'alerts',
          component: () => import('@/views/AlertsView.vue'),
          meta: { title: '涨跌提醒' },
        },
        {
          path: 'monitor',
          name: 'monitor',
          component: () => import('@/views/LogView.vue'),
          meta: { title: '系统监控' },
        },
        {
          path: 'logs',
          redirect: '/monitor',
        },
      ],
    },
    { path: '/:pathMatch(.*)*', redirect: '/market' },
  ],
})

router.beforeEach((to) => {
  if (to.meta.requiresAuth && !isLoggedIn()) {
    return { name: 'login', query: { redirect: to.fullPath } }
  }
  if (to.meta.guest && isLoggedIn()) {
    return { path: '/market' }
  }
  return true
})

export default router
