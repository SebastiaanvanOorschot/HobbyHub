// The live parts of the agent desk page: role states for the flow row and
// the map, and the "what just happened" list. Plain functions, so they can be
// tested without a browser. Feed format: docs/agent-desk-feed.md.

// The roles of the flow row, left to right. `id` is the agent id in the
// feed; the server still calls the Secretary `assistant`.
export const FLOW_ROLES = [
  { id: 'me', name: 'Sebastiaan', where: 'decides and merges' },
  { id: 'assistant', name: 'Secretary', where: 'agent VM' },
  { id: 'worker', name: 'Worker', where: 'subagent · agent VM' },
  { id: 'reviewer', name: 'Reviewer', where: 'subagent · agent VM' },
  { id: 'builder', name: 'Builder', where: 'GitHub runners + home runner' }
]

const STATE_LABELS = { working: 'WORKING', waiting: 'WAITING', idle: 'IDLE', stale: 'STALE?', empty: 'EMPTY' }

// Names used by the agent events in `recent`, as the page shows them.
const WHO_NAMES = { assistant: 'secretary' }

// The name the page shows for an agent from the feed.
export function displayName(agent) {
  return FLOW_ROLES.find((r) => r.id === agent.id)?.name ?? agent.name
}

// The state the page draws. Sebastiaan is always `waiting` in the feed, but
// only glows amber when something actually waits for him. Anything unknown
// is drawn as idle rather than guessed at.
export function liveState(agent, waitingCount = 0) {
  const state = agent?.state
  if (state === 'waiting') return waitingCount > 0 ? 'waiting' : 'idle'
  return state in STATE_LABELS ? state : 'idle'
}

// One card per role for the flow row. `fedIn` marks a working role, so the
// connector into it shows a light running along it.
export function flowCards(map, waitingCount = 0) {
  return FLOW_ROLES.map((role, i) => {
    const agent = map.agents.find((a) => a.id === role.id)
    const state = liveState(agent, waitingCount)
    return {
      ...role,
      state,
      label: STATE_LABELS[state],
      doing: agent?.status ?? 'idle',
      since: agent?.since ?? null,
      fedIn: i > 0 && state === 'working'
    }
  })
}

// The feed's `recent` events, newest on top, each with a key that stays the
// same when newer events are added (so only the new ones fade in).
export function recentEvents(recent, limit = 20) {
  const valid = (recent ?? []).filter((e) => typeof e?.text === 'string' && !Number.isNaN(Date.parse(e.at)))
  const oldestFirst = [...valid].sort((a, b) => Date.parse(a.at) - Date.parse(b.at))
  const seen = new Map()
  const keyed = oldestFirst.map((e) => {
    const base = `${e.at}|${e.who}|${e.text}`
    const n = (seen.get(base) ?? 0) + 1
    seen.set(base, n)
    return { at: e.at, who: e.who, name: WHO_NAMES[e.who] ?? e.who, text: e.text, key: `${base}|${n}` }
  })
  return keyed.reverse().slice(0, limit)
}

// The repo the worker last started working in, from `recent` (the feed has
// no separate field for it), or null.
export function workerRepoName(recent) {
  const last = recentEvents(recent).find((e) => e.who === 'worker')
  return last?.text.match(/^started working in (.+)$/)?.[1] ?? null
}
