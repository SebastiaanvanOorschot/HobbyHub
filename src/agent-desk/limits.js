// The plan limit bars (feed `usage.limits`, see docs/agent-desk-feed.md).

// From this share used, a bar turns amber.
export const LIMIT_WARN_PCT = 80

const WINDOWS = [
  { key: 'fiveHour', label: '5-hour window' },
  { key: 'sevenDay', label: 'Weekly' }
]

// Based on the rounded value, so a bar that says "80%" is also amber.
export function limitLevel(pct) {
  return Math.round(pct) >= LIMIT_WARN_PCT ? 'high' : 'ok'
}

// One bar per window. A window the feed doesn't know (null, or no limits at
// all, e.g. no agent session yet) is `missing`: "no recent session".
export function limitBars(limits) {
  return WINDOWS.map(({ key, label }) => {
    const window = limits?.[key]
    if (typeof window?.usedPct !== 'number' || !Number.isFinite(window.usedPct)) return { key, label, missing: true }
    const pct = Math.min(100, Math.max(0, window.usedPct))
    return { key, label, missing: false, pct: Math.round(pct), level: limitLevel(pct), resetsAt: window.resetsAt ?? null }
  })
}
