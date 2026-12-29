// Composables
import { createRouter, createWebHistory } from 'vue-router'
import Data from '@/store/modules/data'
import { isAuthenticated } from '@/plugins/auth'

const routes = [
  {
    path: '/login',
    name: 'pages.login',
    component: () => import('@/views/Login.vue'),
  },
  {
    path: '/',
    component: () => import('@/layouts/default/Default.vue'),
    meta: { requiresAuth: true },
    children: [
      {
        path: '/',
        name: 'pages.home',
        component: () => import('@/views/Home.vue'),
      },
      {
        path: '/inbounds',
        name: 'pages.inbounds',
        component: () => import('@/views/Inbounds.vue'),
      },
      {
        path: '/clients',
        name: 'pages.clients',
        component: () => import('@/views/Clients.vue'),
      },  
      {
        path: '/outbounds',
        name: 'pages.outbounds',
        component: () => import('@/views/Outbounds.vue'),
      },
      {
        path: '/services',
        name: 'pages.services',
        component: () => import('@/views/Services.vue'),
      },
      {
        path: '/endpoints',
        name: 'pages.endpoints',
        component: () => import('@/views/Endpoints.vue'),
      },
      {
        path: '/rules',
        name: 'pages.rules',
        component: () => import('@/views/Rules.vue'),
      },
      {
        path: '/tls',
        name: 'pages.tls',
        component: () => import('@/views/Tls.vue'),
      },
      {
        path: '/basics',
        name: 'pages.basics',
        component: () => import('@/views/Basics.vue'),
      },
      {
        path: '/dns',
        name: 'pages.dns',
        component: () => import('@/views/Dns.vue'),
      },
      {
        path: '/admins',
        name: 'pages.admins',
        component: () => import('@/views/Admins.vue'),
      },
      {
        path: '/settings',
        name: 'pages.settings',
        component: () => import('@/views/Settings.vue'),
      },
    ],
  },
]

const router = createRouter({
  history: createWebHistory((window as Window & { BASE_URL?: string }).BASE_URL),
  routes,
})

let pollTimer: ReturnType<typeof setTimeout> | null = null
let pollGen = 0
let pollingActive = false

const clearPollTimer = () => {
  if (pollTimer !== null) {
    clearTimeout(pollTimer)
    pollTimer = null
  }
}

const scheduleDataPoll = (gen: number) => {
  if (!pollingActive || gen !== pollGen || document.hidden) return
  clearPollTimer()
  pollTimer = setTimeout(async () => {
    pollTimer = null
    if (!pollingActive || gen !== pollGen || document.hidden) return
    await Data().loadData()
    scheduleDataPoll(gen)
  }, 10000)
}

const runAndScheduleDataPoll = () => {
  clearPollTimer()
  if (!pollingActive || document.hidden) return
  const gen = ++pollGen
  void Data().loadData().then(() => {
    scheduleDataPoll(gen)
  })
}

const onVisibilityChange = () => {
  if (!pollingActive) return
  if (document.hidden) {
    pollGen++
    clearPollTimer()
  } else {
    runAndScheduleDataPoll()
  }
}

export const startDataPolling = () => {
  if (pollingActive) return
  pollingActive = true
  document.addEventListener('visibilitychange', onVisibilityChange)
  if (!document.hidden) {
    runAndScheduleDataPoll()
  } else {
    void Data().loadData()
  }
}

export const stopDataPolling = () => {
  if (!pollingActive && pollTimer === null) return
  pollingActive = false
  pollGen++
  clearPollTimer()
  document.removeEventListener('visibilitychange', onVisibilityChange)
}

// Navigation guard to check authentication state
router.beforeEach((to) => {
  // The session cookie is HttpOnly, so this is a flag the panel keeps itself.
  const authenticated = isAuthenticated()

  // If the route requires authentication and the user is not authenticated, redirect to /login
  if (to.meta.requiresAuth && !authenticated) {
    stopDataPolling()
    return '/login'
  }
  if (to.path === '/login' && authenticated) {
    // If already authenticated and visiting /login, redirect to '/'
    return '/'
  }

  // Load default data
  if (to.path !== '/login') {
    startDataPolling()
  } else {
    stopDataPolling()
  }
})

export default router
