// Positions for the agent map (AgentMap.vue), worked out from the feed's
// `map` object. Plain functions, so they can be tested without a browser.

// Fixed drawing size; the page lets it scroll sideways on narrow screens.
export const MAP_WIDTH = 1076
export const REPO_W = 168
export const AGENT_W = 114
const REPO_GAP = 60
const AGENT_GAP = 70

const COL = { left: 366, right: 600 } // agent columns (left edge)
const REPO_X = { left: 150, right: 758 } // repo boxes (left edge)
const MAX_TASKS = 2

export const sideOf = (s) => (s === 'right' ? 'right' : 'left')

export function mapHeight(map) {
  const most = Math.max(0, ...map.groups.map((g) => g.repos.length))
  const perCol = Math.max(
    map.agents.filter((a) => sideOf(a.side) === 'left').length,
    map.agents.filter((a) => sideOf(a.side) === 'right').length
  )
  return Math.max(340, most * REPO_GAP + 120, perCol * AGENT_GAP + 140)
}

// Centre y of item i out of n, stacked around the middle of the map.
export function stackY(i, n, gap, height) {
  return Math.round(height / 2 + (i - (n - 1) / 2) * gap)
}

export function curve(x1, y1, x2, y2) {
  const mx = (x1 + x2) / 2
  return `M ${x1} ${y1} C ${mx} ${y1} ${mx} ${y2} ${x2} ${y2}`
}

export function layoutMap(map) {
  const height = mapHeight(map)

  const agents = []
  for (const side of ['left', 'right']) {
    const col = map.agents.filter((a) => sideOf(a.side) === side)
    col.forEach((a, i) => agents.push({ ...a, side, x: COL[side], y: stackY(i, col.length, AGENT_GAP, height) }))
  }
  const agentById = Object.fromEntries(agents.map((a) => [a.id, a]))

  const repos = []
  for (const g of map.groups) {
    const side = sideOf(g.side)
    g.repos.forEach((r, i) => {
      const y = stackY(i, g.repos.length, REPO_GAP, height)
      const tasks = (r.tasks ?? []).slice(0, MAX_TASKS).map((t, j, all) => {
        let ty = y
        if (all.length > 1) ty = j === 0 ? y - 14 : y + 14
        const x = side === 'left' ? REPO_X.left - 12 : REPO_X.right + REPO_W + 12
        return { ...t, key: `${side}-${i}-${j}`, x, y: ty, textX: side === 'left' ? x - 128 : x + 12 }
      })
      repos.push({ ...r, key: `${side}-${i}`, side, x: REPO_X[side], y, tasks })
    })
  }

  const labels = Object.fromEntries(map.groups.map((g) => [sideOf(g.side), g.label]))
  const bands = [
    { key: 'l', x: 4, y: 20, w: 326, h: height - 40, label: labels.left ?? '', align: 'end' },
    { key: 'c', x: 350, y: 44, w: 380, h: height - 88, label: 'THE DESK', align: 'center' },
    { key: 'r', x: 746, y: 20, w: 326, h: height - 40, label: labels.right ?? '', align: 'start' }
  ]

  const lines = []
  for (const r of repos) {
    const a = agentById[r.agent]
    if (a) {
      const repoEdge = r.side === 'left' ? r.x + REPO_W : r.x
      // Aim at the agent's edge that faces this repo's side of the map.
      const agentEdge = r.side === 'left' ? a.x : a.x + AGENT_W
      lines.push({ d: curve(repoEdge, r.y, agentEdge, a.y), kind: 'repo' })
    }
    for (const t of r.tasks) {
      const from = r.side === 'left' ? r.x : r.x + REPO_W
      lines.push({ d: curve(from, r.y, t.x, t.y), kind: 'repo' })
    }
  }
  for (const l of map.links ?? []) {
    const a = agentById[l.from]
    const b = agentById[l.to]
    if (!a || !b) continue
    const [p, q] = a.x <= b.x ? [a, b] : [b, a]
    lines.push({ d: curve(p.x + AGENT_W, p.y, q.x, q.y), kind: 'dashed' })
  }

  return { width: MAP_WIDTH, height, agents, repos, bands, pillar: { y: 76, h: height - 152 }, lines }
}
