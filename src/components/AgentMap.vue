<template>
  <div ref="scroller" class="map-scroll">
    <div class="map" :style="{ width: W + 'px', height: H + 'px' }" aria-hidden="true">
      <!-- bands -->
      <div
        v-for="b in bands"
        :key="b.key"
        class="band"
        :style="{ left: b.x + 'px', top: b.y + 'px', width: b.w + 'px', height: b.h + 'px' }"
      >
        <span class="legend" :class="b.align">{{ b.label }}</span>
      </div>

      <!-- lines: one svg behind the boxes -->
      <svg class="lines" :width="W" :height="H" :viewBox="`0 0 ${W} ${H}`">
        <path v-for="(l, i) in lines" :key="i" :d="l.d" :class="l.kind" />
      </svg>

      <!-- stats pillar -->
      <div class="pillar" :style="{ top: pillar.y + 'px', height: pillar.h + 'px' }">
        <span><b>{{ map.pillar.roles }} roles</b></span>
        <span class="muted">{{ map.pillar.sessions }} sessions</span>
        <span class="accent">{{ map.pillar.working }} working</span>
      </div>

      <!-- repos and their tasks -->
      <template v-for="r in repos" :key="r.key">
        <div class="repo" :style="{ left: r.x + 'px', top: r.y - 13 + 'px' }">
          <span class="repo-name">{{ r.name }}</span>
          <span v-if="r.tasks.length" class="count">{{ r.tasks.length }}</span>
        </div>
        <template v-for="t in r.tasks" :key="t.key">
          <span class="task-mark" :class="t.state" :style="{ left: t.x + 'px', top: t.y + 'px' }"></span>
          <span class="task-text" :class="r.side" :style="{ left: t.textX + 'px', top: t.y - 15 + 'px' }">
            {{ t.text }}<br /><span :class="t.state">{{ t.status }}</span>
          </span>
        </template>
      </template>

      <!-- agents -->
      <div
        v-for="a in agents"
        :key="a.id"
        class="agent"
        :class="a.state"
        :style="{ left: a.x + 'px', top: a.y - 22 + 'px' }"
      >
        <b>{{ a.name }}<span v-if="a.star" class="star"> ★</span></b>
        <span class="agent-status">{{ a.status }}</span>
      </div>
    </div>

    <!-- The picture is decorative for screen readers; this list says the same. -->
    <ul class="sr-only">
      <li v-for="a in map.agents" :key="a.id">{{ a.name }}: {{ a.status }}</li>
      <li v-for="r in repos" :key="'sr-' + r.key">
        {{ r.name }}<template v-for="t in r.tasks" :key="'sr-' + t.key">, {{ t.text }} ({{ t.status }})</template>
      </li>
    </ul>
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'

const props = defineProps({ map: { type: Object, required: true } })

// On a narrow screen the map scrolls sideways; start with the desk in view.
const scroller = ref(null)
onMounted(() => {
  const el = scroller.value
  if (el && el.scrollWidth > el.clientWidth) el.scrollLeft = (el.scrollWidth - el.clientWidth) / 2
})

// Fixed drawing size; the wrapper scrolls sideways on narrow screens.
const W = 1076
const REPO_W = 168
const REPO_GAP = 60
const AGENT_W = 114
const AGENT_GAP = 70

const COL = { left: 366, right: 600 } // agent columns (left edge)
const REPO_X = { left: 150, right: 758 } // repo boxes (left edge)

const sideOf = (s) => (s === 'right' ? 'right' : 'left')

const H = computed(() => {
  const most = Math.max(0, ...props.map.groups.map((g) => g.repos.length))
  const perCol = Math.max(
    props.map.agents.filter((a) => sideOf(a.side) === 'left').length,
    props.map.agents.filter((a) => sideOf(a.side) === 'right').length
  )
  return Math.max(340, most * REPO_GAP + 120, perCol * AGENT_GAP + 140)
})

const stackY = (i, n, gap) => Math.round(H.value / 2 + (i - (n - 1) / 2) * gap)

const agents = computed(() => {
  const out = []
  for (const side of ['left', 'right']) {
    const col = props.map.agents.filter((a) => sideOf(a.side) === side)
    col.forEach((a, i) => out.push({ ...a, side, x: COL[side], y: stackY(i, col.length, AGENT_GAP) }))
  }
  return out
})

const agentById = computed(() => Object.fromEntries(agents.value.map((a) => [a.id, a])))

const repos = computed(() => {
  const out = []
  for (const g of props.map.groups) {
    const side = sideOf(g.side)
    g.repos.forEach((r, i) => {
      const y = stackY(i, g.repos.length, REPO_GAP)
      const tasks = (r.tasks ?? []).slice(0, 2).map((t, j, all) => {
        const ty = all.length === 1 ? y : y + (j === 0 ? -14 : 14)
        const x = side === 'left' ? REPO_X.left - 12 : REPO_X.right + REPO_W + 12
        return { ...t, key: `${g.side}-${i}-${j}`, x, y: ty, textX: side === 'left' ? x - 128 : x + 12 }
      })
      out.push({ ...r, key: `${g.side}-${i}`, side, x: REPO_X[side], y, tasks })
    })
  }
  return out
})

const bands = computed(() => {
  const h = H.value
  const labels = Object.fromEntries(props.map.groups.map((g) => [sideOf(g.side), g.label]))
  return [
    { key: 'l', x: 4, y: 20, w: 326, h: h - 40, label: labels.left ?? '', align: 'end' },
    { key: 'c', x: 350, y: 44, w: 380, h: h - 88, label: 'THE DESK', align: 'center' },
    { key: 'r', x: 746, y: 20, w: 326, h: h - 40, label: labels.right ?? '', align: 'start' }
  ]
})

const pillar = computed(() => ({ y: 76, h: H.value - 152 }))

function curve(x1, y1, x2, y2) {
  const mx = (x1 + x2) / 2
  return `M ${x1} ${y1} C ${mx} ${y1} ${mx} ${y2} ${x2} ${y2}`
}

const lines = computed(() => {
  const out = []
  for (const r of repos.value) {
    const a = agentById.value[r.agent]
    if (a) {
      const repoEdge = r.side === 'left' ? r.x + REPO_W : r.x
      const agentEdge = r.side === 'left' ? a.x : a.x + AGENT_W
      // An agent on the other side: aim at its nearer edge.
      const edge = a.side === r.side ? agentEdge : r.side === 'left' ? a.x : a.x + AGENT_W
      out.push({ d: curve(repoEdge, r.y, edge, a.y), kind: 'repo' })
    }
    for (const t of r.tasks) {
      const from = r.side === 'left' ? r.x : r.x + REPO_W
      out.push({ d: curve(from, r.y, t.x, t.y), kind: 'repo' })
    }
  }
  for (const l of props.map.links ?? []) {
    const a = agentById.value[l.from]
    const b = agentById.value[l.to]
    if (!a || !b) continue
    const [p, q] = a.x < b.x ? [a, b] : [b, a]
    out.push({ d: curve(p.x + AGENT_W, p.y, q.x, q.y), kind: 'dashed' })
  }
  return out
})
</script>

<style scoped>
.map-scroll {
  overflow-x: auto;
  padding: 1.5rem 0;
  background: #0b1018;
  border: 1px solid var(--line);
  border-radius: 12px;
  box-shadow: 0 0 24px rgba(16, 185, 129, 0.08);
}

.map {
  position: relative;
  margin: 0 auto;
  font-size: 0.7rem;
  line-height: 1.35;
}

.band {
  position: absolute;
  background: #0d131c;
  border: 1px solid var(--line);
  border-radius: 14px;
}

.legend {
  position: absolute;
  top: -8px;
  padding: 0 8px;
  background: #0b1018;
  border-left: 1px solid var(--line);
  border-right: 1px solid var(--line);
  font-size: 0.62rem;
  line-height: 16px;
  letter-spacing: 3px;
  color: var(--accent-3);
  white-space: nowrap;
}

.legend.start {
  left: 18px;
}

.legend.end {
  right: 18px;
}

.legend.center {
  left: 50%;
  transform: translateX(-50%);
}

.lines {
  position: absolute;
  inset: 0;
  overflow: visible;
  fill: none;
}

.lines .repo {
  stroke: var(--accent);
  stroke-width: 1.6;
  opacity: 0.85;
}

.lines .dashed {
  stroke: var(--accent-3);
  stroke-width: 1.6;
  stroke-dasharray: 4 5;
}

.pillar {
  position: absolute;
  left: 490px;
  width: 100px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 0.35rem;
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: 12px;
  font-size: 0.75rem;
}

.muted {
  color: var(--text-muted);
}

.accent {
  color: var(--accent);
}

.repo {
  position: absolute;
  width: 168px;
  height: 26px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  padding: 0 10px;
  background: #0a0f16;
  border: 1.5px solid var(--accent);
  border-radius: 6px;
  white-space: nowrap;
  overflow: hidden;
}

.repo-name {
  overflow: hidden;
  text-overflow: ellipsis;
}

.count {
  color: var(--text-muted);
}

.task-mark {
  position: absolute;
  width: 8px;
  height: 8px;
  margin: -4px 0 0 -4px;
  border-radius: 50%;
  background: var(--text-muted);
}

.task-mark.working {
  width: 12px;
  height: 12px;
  margin: -6px 0 0 -6px;
  border: 2px solid var(--text-strong);
  background: var(--accent);
  box-shadow: 0 0 8px rgba(16, 185, 129, 0.7);
}

.task-text {
  position: absolute;
  width: 116px;
  color: var(--text);
}

.task-text.left {
  text-align: right;
}

.task-text .working {
  color: var(--accent);
}

.task-text .idle {
  color: var(--text-muted);
}

.agent {
  position: absolute;
  width: 114px;
  height: 44px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  text-align: center;
  background: #0a0f16;
  border: 1.5px solid var(--accent);
  border-radius: 8px;
  font-size: 0.72rem;
}

.agent-status {
  font-size: 0.66rem;
  color: var(--accent);
}

.agent .star {
  color: var(--accent);
}

.agent.working {
  box-shadow: 0 0 14px rgba(16, 185, 129, 0.3);
}

.agent.idle .agent-status {
  color: var(--text-muted);
}

.agent.waiting {
  border-color: var(--waiting);
}

.agent.waiting .agent-status {
  color: var(--waiting);
}

.agent.empty {
  background: transparent;
  border: 1.5px dashed #3b4a5c;
}

.agent.empty .agent-status {
  color: var(--text-muted);
}

.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip: rect(0 0 0 0);
  white-space: nowrap;
}
</style>
