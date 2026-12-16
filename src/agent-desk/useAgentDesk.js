import { onBeforeUnmount, onMounted, ref } from 'vue'

// One URL for both views. The server decides what it returns: the public,
// redacted feed on sebaslive.xyz, the full feed on ops.sebaslive.xyz (behind
// Cloudflare Access). The page never filters private data itself, because
// anything sent to the browser can be read in its network tab.
export const FEED_URL = '/api/agent-desk/feed.json'

const REFRESH_MS = 60_000

// Fetches and checks the feed. Throws when it can't be used, so the caller can
// fall back (the homepage card hides, /agents says the desk is offline).
export async function fetchFeed(fetchImpl = globalThis.fetch) {
  const res = await fetchImpl(FEED_URL, { headers: { Accept: 'application/json' }, cache: 'no-store' })
  if (!res.ok) throw new Error(`feed answered ${res.status}`)
  return parseFeed(await res.json())
}

export function parseFeed(data) {
  if (data?.version !== 1) throw new Error('unknown feed version')
  for (const key of ['status', 'stats', 'map', 'activity', 'usage', 'thread', 'health']) {
    if (!data[key]) throw new Error(`feed is missing ${key}`)
  }
  return data
}

// Shared by the homepage card and the /agents page, so they make one request.
const feed = ref(null)
const state = ref('idle') // idle | loading | ok | error
let users = 0
let timer = null

export async function load() {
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
      feed.value = await fetchFeed()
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

// Ref-counted: the first user starts loading and the minute refresh, the last
// one to leave stops them.
export function startDesk() {
  users++
  if (users === 1) {
    void load()
    timer = setInterval(() => {
      if (document.visibilityState === 'visible') void load()
    }, REFRESH_MS)
    document.addEventListener('visibilitychange', onVisibility)
  }
  return load
}

export function stopDesk() {
  users = Math.max(0, users - 1)
  if (users === 0) {
    clearInterval(timer)
    timer = null
    document.removeEventListener('visibilitychange', onVisibility)
  }
}

export function useAgentDesk() {
  onMounted(startDesk)
  onBeforeUnmount(stopDesk)
  return { feed, state }
}

// For tests: the shared state, and a way to start from scratch.
export const deskState = { feed, state }
export function resetDesk() {
  feed.value = null
  state.value = 'idle'
}

// Uptime as shown on a tile; the feed sends null until there is data.
export function percent(value) {
  return typeof value === 'number' ? `${value}%` : '—'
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
