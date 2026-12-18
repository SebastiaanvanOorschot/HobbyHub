import { describe, expect, it } from 'vitest'
import { LIMIT_WARN_PCT, limitBars, limitLevel } from '../src/agent-desk/limits'
import { displayName, flowCards, liveState, recentEvents, workerRepoName } from '../src/agent-desk/live'
import { mockFeed } from '../src/agent-desk/mock'

describe('liveState', () => {
  it('keeps the states the page knows', () => {
    for (const state of ['working', 'idle', 'stale', 'empty']) expect(liveState({ state })).toBe(state)
  })
  it('shows waiting only when something waits', () => {
    expect(liveState({ state: 'waiting' }, 2)).toBe('waiting')
    expect(liveState({ state: 'waiting' }, 0)).toBe('idle')
  })
  it('draws an unknown or missing agent as idle', () => {
    expect(liveState({ state: 'dancing' })).toBe('idle')
    expect(liveState(undefined)).toBe('idle')
  })
})

describe('displayName', () => {
  it('calls the assistant Secretary and leaves other names alone', () => {
    expect(displayName({ id: 'assistant', name: 'Assistant' })).toBe('Secretary')
    expect(displayName({ id: 'pa', name: 'PA' })).toBe('PA')
  })
})

describe('flowCards', () => {
  it('shows the five roles in order', () => {
    const cards = flowCards(mockFeed().map, 2)
    expect(cards.map((c) => c.name)).toEqual(['Sebastiaan', 'Secretary', 'Worker', 'Reviewer', 'Builder'])
  })

  it('labels each state and feeds the connector into working roles', () => {
    const cards = flowCards(mockFeed().map, 2)
    const byId = Object.fromEntries(cards.map((c) => [c.id, c]))
    expect(byId.me).toMatchObject({ state: 'waiting', label: 'WAITING', fedIn: false, doing: '2 waiting' })
    expect(byId.assistant).toMatchObject({ state: 'working', label: 'WORKING', fedIn: true })
    expect(byId.builder).toMatchObject({ state: 'idle', label: 'IDLE', fedIn: false })
  })

  it('shows a stale role and nothing waiting in the quiet scene', () => {
    const quiet = mockFeed('public', 'quiet')
    const byId = Object.fromEntries(flowCards(quiet.map, quiet.stats.waiting).map((c) => [c.id, c]))
    expect(byId.me.state).toBe('idle')
    expect(byId.reviewer).toMatchObject({ state: 'stale', label: 'STALE?', fedIn: false })
    expect(byId.builder.fedIn).toBe(true)
  })

  it('shows a role missing from the feed as idle', () => {
    const [me, secretary] = flowCards({ agents: [] })
    expect(me).toMatchObject({ state: 'idle', doing: 'idle', since: null })
    expect(secretary.fedIn).toBe(false)
  })
})

describe('recentEvents', () => {
  const at = (m) => `2026-12-18T07:${String(m).padStart(2, '0')}:00.000Z`

  it('puts the newest on top whatever order they arrive in', () => {
    const list = recentEvents([
      { at: at(1), who: 'worker', text: 'a' },
      { at: at(5), who: 'reviewer', text: 'c' },
      { at: at(3), who: 'assistant', text: 'b' }
    ])
    expect(list.map((e) => e.text)).toEqual(['c', 'b', 'a'])
    expect(list[1].name).toBe('secretary')
  })

  it('keeps the keys of older events when a new one arrives', () => {
    const before = [{ at: at(1), who: 'worker', text: 'finished' }, { at: at(1), who: 'worker', text: 'finished' }]
    const after = [{ at: at(2), who: 'doorbell', text: 'rang' }, ...before]
    const oldKeys = recentEvents(before).map((e) => e.key)
    expect(new Set(oldKeys).size).toBe(2)
    expect(recentEvents(after).slice(1).map((e) => e.key)).toEqual(oldKeys)
  })

  it('drops broken events, handles a missing list and keeps at most the limit', () => {
    expect(recentEvents(undefined)).toEqual([])
    expect(recentEvents([{ at: 'never', who: 'x', text: 'y' }, { at: at(1), who: 'x' }])).toEqual([])
    const many = Array.from({ length: 30 }, (_, i) => ({ at: at(i), who: 'worker', text: `e${i}` }))
    expect(recentEvents(many)).toHaveLength(20)
    expect(recentEvents(many)[0].text).toBe('e29')
  })
})

describe('workerRepoName', () => {
  it('reads the repo from the worker’s last event', () => {
    expect(workerRepoName(mockFeed().recent)).toBe('HobbyHub')
  })
  it('gives null when the last worker event is not a start', () => {
    expect(workerRepoName([{ at: '2026-12-18T07:00:00Z', who: 'worker', text: 'finished in HobbyHub' }])).toBeNull()
    expect(workerRepoName([])).toBeNull()
  })
})

describe('limits', () => {
  it('turns amber from 80 %, judged on the shown value', () => {
    expect(LIMIT_WARN_PCT).toBe(80)
    expect(limitLevel(79.4)).toBe('ok')
    expect(limitLevel(79.5)).toBe('high')
    expect(limitLevel(80)).toBe('high')
    expect(limitLevel(100)).toBe('high')
  })

  it('makes two labelled bars from the feed', () => {
    const [five, week] = limitBars({ fiveHour: { usedPct: 84, resetsAt: 'R1' }, sevenDay: { usedPct: 41.5, resetsAt: 'R2' }, asOf: 'A' })
    expect(five).toMatchObject({ label: '5-hour window', pct: 84, level: 'high', resetsAt: 'R1', missing: false })
    expect(week).toMatchObject({ label: 'Weekly', pct: 42, level: 'ok', resetsAt: 'R2' })
  })

  it('marks unknown windows as missing', () => {
    expect(limitBars(null).every((b) => b.missing)).toBe(true)
    expect(limitBars({ fiveHour: null, sevenDay: { usedPct: 10, resetsAt: 'R' } }).map((b) => b.missing)).toEqual([true, false])
    expect(limitBars({ fiveHour: { usedPct: 'lots' } })[0].missing).toBe(true)
  })

  it('keeps a bar inside its track', () => {
    expect(limitBars({ fiveHour: { usedPct: 130 } })[0].pct).toBe(100)
    expect(limitBars({ fiveHour: { usedPct: -5 } })[0].pct).toBe(0)
  })
})
