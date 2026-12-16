import { onBeforeUnmount, onMounted, ref } from 'vue'

// One URL for both views. The server decides what it returns: the public,
// redacted feed on sebaslive.xyz, the full feed on ops.sebaslive.xyz (behind
// Cloudflare Access). The page never filters private data itself, because
// anything sent to the browser can be read in its network tab.
export const FEED_URL = '/api/agent-desk/feed.json'

const REFRESH_MS = 60_000

// Shared by the homepage card and the /agents page, so they make one request.
const feed = ref(null)
const state = ref('idle') // idle | loading | ok | error
let users = 0
let timer = null

async function load() {
  if (state.value === 'idle') state.value = 'loading'
  try {
    // __AGENT_DESK_MOCK__ is a build-time constant (vite.config.js); written
    // inline so the bundler can drop this branch and the mock file.
    // eslint-disable-next-line no-undef
    if (__AGENT_DESK_MOCK__) {
      const { mockFeed } = await import('./mock.js')
      const viewer = new URLSearchParams(window.location.search).get('viewer')
      feed.value = mockFeed(viewer === 'owner' ? 'owner' : 'public')
    } else {
      const res = await fetch(FEED_URL, { headers: { Accept: 'application/json' }, cache: 'no-store' })
      if (!res.ok) throw new Error(`feed answered ${res.status}`)
      const data = await res.json()
      if (data?.version !== 1) throw new Error('unknown feed version')
      feed.value = data
    }
    state.value = 'ok'
  } catch {
    // Keep the last good feed if there was one; otherwise show nothing.
    if (!feed.value) state.value = 'error'
  }
}

function onVisibility() {
  if (document.visibilityState === 'visible') void load()
}

export function useAgentDesk() {
  onMounted(() => {
    users++
    if (users === 1) {
      void load()
      timer = setInterval(() => {
        if (document.visibilityState === 'visible') void load()
      }, REFRESH_MS)
      document.addEventListener('visibilitychange', onVisibility)
    }
  })

  onBeforeUnmount(() => {
    users--
    if (users === 0) {
      clearInterval(timer)
      timer = null
      document.removeEventListener('visibilitychange', onVisibility)
    }
  })

  return { feed, state }
}

// "12 min ago" style, from an ISO timestamp.
export function ago(iso, now = Date.now()) {
  const s = Math.max(0, Math.round((now - new Date(iso).getTime()) / 1000))
  if (s < 60) return 'just now'
  const m = Math.round(s / 60)
  if (m < 60) return `${m} min ago`
  const h = Math.round(m / 60)
  if (h < 48) return `${h} h ago`
  return `${Math.round(h / 24)} days ago`
}

// "12:31" in the visitor's own time zone.
export function clock(iso) {
  return new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false })
}
