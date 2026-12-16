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
import { MAP_WIDTH, layoutMap } from '../agent-desk/mapLayout'

const props = defineProps({ map: { type: Object, required: true } })

// On a narrow screen the map scrolls sideways; start with the desk in view.
const scroller = ref(null)
onMounted(() => {
  const el = scroller.value
  if (el && el.scrollWidth > el.clientWidth) el.scrollLeft = (el.scrollWidth - el.clientWidth) / 2
})

const layout = computed(() => layoutMap(props.map))
const W = MAP_WIDTH
const H = computed(() => layout.value.height)
const agents = computed(() => layout.value.agents)
const repos = computed(() => layout.value.repos)
const bands = computed(() => layout.value.bands)
const pillar = computed(() => layout.value.pillar)
const lines = computed(() => layout.value.lines)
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
