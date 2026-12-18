<template>
  <ol class="flow-row">
    <template v-for="(c, i) in cards" :key="c.id">
      <li v-if="i > 0" class="connector" :class="{ fed: c.fedIn }" aria-hidden="true"><span class="spark"></span></li>
      <li class="role" :class="c.state">
        <div class="role-head">
          <b>{{ c.name }}</b>
          <span class="role-state">{{ c.label }}</span>
        </div>
        <span class="role-where">{{ c.where }}</span>
        <span class="role-doing"><span class="glyph" aria-hidden="true">&gt;</span> {{ c.doing }}</span>
        <time v-if="c.since" :datetime="c.since" class="role-since">since {{ clock(c.since) }}</time>
      </li>
    </template>
  </ol>
</template>

<script setup>
import { computed } from 'vue'
import { flowCards } from '../agent-desk/live'
import { clock } from '../agent-desk/useAgentDesk'

const props = defineProps({
  map: { type: Object, required: true },
  waiting: { type: Number, default: 0 }
})

const cards = computed(() => flowCards(props.map, props.waiting))
</script>

<style scoped>
.flow-row {
  display: flex;
  align-items: stretch;
  list-style: none;
}

.role {
  flex: 1 1 0;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
  padding: 0.9rem 1rem;
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: 10px;
}

.role-head {
  display: flex;
  flex-wrap: wrap;
  gap: 0.4rem;
  align-items: baseline;
  justify-content: space-between;
}

.role-head b {
  font-size: 0.88rem;
}

.role-state {
  font-size: 0.62rem;
  letter-spacing: 2px;
  color: var(--text-subtle);
}

.role-where,
.role-since {
  font-size: 0.66rem;
  color: var(--text-muted);
}

.role-doing {
  font-size: 0.72rem;
  color: var(--text);
  overflow-wrap: anywhere;
}

.glyph {
  color: var(--accent);
  font-weight: 700;
}

.role.working {
  border-color: var(--accent);
  animation: glow 2.4s ease-in-out infinite;
}

.role.working .role-state {
  color: var(--accent);
}

.role.waiting {
  border-color: var(--waiting);
  box-shadow: 0 0 12px rgba(251, 191, 36, 0.25);
}

.role.waiting .role-state {
  color: var(--waiting);
}

.role.stale {
  border-style: dashed;
}

.role.stale .role-state {
  color: var(--waiting);
}

.connector {
  position: relative;
  flex: 0 0 1.5rem;
  align-self: center;
  height: 1px;
  background: var(--line);
  overflow: hidden;
}

.connector .spark {
  display: none;
}

.connector.fed {
  background: var(--accent);
}

.connector.fed .spark {
  display: block;
  position: absolute;
  top: -1px;
  left: 0;
  width: 8px;
  height: 3px;
  border-radius: 2px;
  background: var(--text-strong);
  box-shadow: 0 0 6px var(--accent);
  animation: run 1.2s linear infinite;
}

@keyframes glow {
  50% {
    box-shadow: 0 0 14px rgba(16, 185, 129, 0.35);
  }
}

@keyframes run {
  from {
    transform: translateX(-8px);
  }
  to {
    transform: translateX(1.5rem);
  }
}

@keyframes run-down {
  from {
    transform: translateY(-8px);
  }
  to {
    transform: translateY(1.25rem);
  }
}

@media (max-width: 759px) {
  .flow-row {
    flex-direction: column;
  }

  .connector {
    flex: 0 0 1.25rem;
    width: 1px;
    height: auto;
  }

  .connector.fed .spark {
    top: 0;
    left: -1px;
    width: 3px;
    height: 8px;
    animation-name: run-down;
  }
}

@media (prefers-reduced-motion: reduce) {
  .role.working {
    animation: none;
    box-shadow: 0 0 14px rgba(16, 185, 129, 0.35);
  }

  .connector.fed .spark {
    animation: none;
  }
}
</style>
