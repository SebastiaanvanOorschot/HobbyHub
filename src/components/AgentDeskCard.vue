<template>
  <!-- Hidden until a real feed has loaded: no empty box, no made-up numbers. -->
  <section v-if="state === 'ok' && feed" class="agent-card-wrap" aria-label="Agent desk">
    <router-link to="/agents" class="agent-card">
      <div class="agent-card-head">
        <div class="agent-card-title">
          <span class="material-symbols-outlined title-icon" aria-hidden="true">terminal</span>
          <h2>Agent desk</h2>
          <span class="tagline">— my home server, working</span>
        </div>
        <span class="status-pill" :class="feed.status.state">
          <span class="status-dot" aria-hidden="true"></span>{{ feed.status.text }}
        </span>
      </div>

      <div class="agent-stats">
        <div v-for="s in stats" :key="s.label" class="agent-stat">
          <span class="stat-value" :class="{ 'is-waiting': s.waiting }">{{ s.value }}</span>
          <span class="stat-label">{{ s.label }}</span>
        </div>
      </div>

      <div class="agent-card-foot">
        <span class="latest">
          <span class="glyph" aria-hidden="true">&gt;</span>
          {{ feed.latest.text }} · {{ ago(feed.latest.at) }}
          <span class="cursor" aria-hidden="true"></span>
        </span>
        <span class="open">Open dashboard →</span>
      </div>
    </router-link>
  </section>
</template>

<script setup>
import { computed } from 'vue'
import { ago, percent, useAgentDesk } from '../agent-desk/useAgentDesk'

const { feed, state } = useAgentDesk()

const stats = computed(() => {
  const s = feed.value.stats
  return [
    { value: s.tasksDone7d, label: 'tasks done · 7 days' },
    { value: s.prsMerged7d, label: 'PRs merged · 7 days' },
    { value: s.waiting, label: 'waiting on Sebastiaan', waiting: s.waiting > 0 },
    { value: percent(s.uptime30d), label: 'server uptime · 30 days' }
  ]
})
</script>

<style scoped>
.agent-card-wrap {
  width: 100%;
  max-width: 800px;
}

.agent-card {
  display: block;
  padding: 1.5rem 1.75rem;
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: 12px;
  color: inherit;
  text-decoration: none;
  transition: border-color 0.15s, box-shadow 0.2s;
}

.agent-card:hover,
.agent-card:focus-visible {
  border-color: var(--accent);
  box-shadow: 0 0 18px rgba(16, 185, 129, 0.15);
}

.agent-card-head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
}

.agent-card-title {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  flex-wrap: wrap;
}

.title-icon {
  font-variation-settings: 'FILL' 0, 'wght' 300, 'GRAD' 0, 'opsz' 24;
  color: var(--accent);
  font-size: 1.5rem;
}

h2 {
  font-size: 1.1rem;
  color: var(--text-strong);
}

.tagline {
  font-size: 0.75rem;
  color: var(--text-subtle);
}

.status-pill {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.25rem 0.65rem;
  border-radius: 999px;
  font-size: 0.72rem;
  color: var(--text-muted);
  background: var(--terminal-bg);
  border: 1px solid var(--border);
}

.status-pill.working {
  color: #a7f3d0;
  background: #0f2a22;
  border-color: #14532d;
}

.status-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: var(--text-subtle);
}

.working .status-dot {
  background: var(--accent);
  animation: pulse 2s ease-in-out infinite;
}

.agent-stats {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 0.75rem;
  margin-top: 1.25rem;
}

.agent-stat {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
  padding: 0.85rem 1rem;
  background: var(--terminal-bg);
  border: 1px solid var(--border);
  border-radius: 8px;
}

.agent-stat .stat-value {
  font-size: 1.6rem;
  font-weight: 700;
  color: var(--text-strong);
}

.agent-stat .stat-value.is-waiting {
  color: var(--waiting);
}

.agent-stat .stat-label {
  font-size: 0.68rem;
  color: var(--text-muted);
}

.agent-card-foot {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
  margin-top: 1.1rem;
  padding-top: 1rem;
  border-top: 1px dashed var(--border);
  font-size: 0.75rem;
}

.latest {
  color: var(--text-muted);
}

.glyph {
  color: var(--accent);
  font-weight: 700;
}

.open {
  color: var(--accent);
  font-weight: 700;
}

.cursor {
  display: inline-block;
  width: 0.55em;
  height: 1em;
  margin-left: 0.15em;
  background: var(--accent);
  vertical-align: text-bottom;
  animation: blink 1s step-start infinite;
}

@keyframes blink {
  50% {
    opacity: 0;
  }
}

@keyframes pulse {
  50% {
    opacity: 0.35;
  }
}

@media (max-width: 640px) {
  .agent-stats {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (prefers-reduced-motion: reduce) {
  .cursor,
  .working .status-dot {
    animation: none;
  }
}
</style>
