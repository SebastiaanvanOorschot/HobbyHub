import { describe, expect, it, vi } from 'vitest'
import { FEED_URL, ago, clock, fetchFeed, parseFeed, percent } from '../src/agent-desk/useAgentDesk'
import { mockFeed } from '../src/agent-desk/mock'

const NOW = Date.parse('2026-12-16T12:00:00Z')
const minsAgo = (m) => new Date(NOW - m * 60_000).toISOString()

describe('ago', () => {
  it('says just now under a minute', () => {
    expect(ago(minsAgo(0.5), NOW)).toBe('just now')
  })
  it('counts minutes, hours and days', () => {
    expect(ago(minsAgo(12), NOW)).toBe('12 min ago')
    expect(ago(minsAgo(150), NOW)).toBe('3 h ago')
    expect(ago(minsAgo(3 * 24 * 60), NOW)).toBe('3 days ago')
  })
  it('never goes negative for times slightly in the future', () => {
    expect(ago(minsAgo(-1), NOW)).toBe('just now')
  })
})

describe('percent', () => {
  it('shows a dash until there is data', () => {
    expect(percent(99.9)).toBe('99.9%')
    expect(percent(0)).toBe('0%')
    expect(percent(null)).toBe('—')
  })
})

describe('clock', () => {
  it('gives hours and minutes', () => {
    expect(clock('2026-12-16T12:05:00Z')).toMatch(/^\d{2}:\d{2}$/)
  })
})

describe('parseFeed', () => {
  it('accepts both mock feeds', () => {
    expect(parseFeed(mockFeed('public')).viewer).toBe('public')
    expect(parseFeed(mockFeed('owner')).viewer).toBe('owner')
  })
  it('refuses another version', () => {
    expect(() => parseFeed({ ...mockFeed(), version: 2 })).toThrow('unknown feed version')
    expect(() => parseFeed(null)).toThrow()
  })
  it('refuses a feed with a missing part', () => {
    const { map: _map, ...rest } = mockFeed()
    expect(() => parseFeed(rest)).toThrow('missing map')
  })
})

describe('fetchFeed', () => {
  it('asks the feed URL without caching and returns the feed', async () => {
    const fetchImpl = vi.fn().mockResolvedValue({ ok: true, json: async () => mockFeed() })
    const feed = await fetchFeed(fetchImpl)
    expect(fetchImpl).toHaveBeenCalledWith(FEED_URL, expect.objectContaining({ cache: 'no-store' }))
    expect(feed.version).toBe(1)
  })
  it('throws on an error answer, so the page can hide the desk', async () => {
    const fetchImpl = vi.fn().mockResolvedValue({ ok: false, status: 404 })
    await expect(fetchFeed(fetchImpl)).rejects.toThrow('404')
  })
})

describe('mock feed', () => {
  it('hides private names in the public feed', () => {
    const text = JSON.stringify(mockFeed('public'))
    for (const secret of ['link-pilot', 'webserver', 'assistant#', 'VM 102', 'Samba']) {
      expect(text).not.toContain(secret)
    }
    expect(mockFeed('public').waiting).toEqual([])
  })
  it('shows them in the owner feed', () => {
    const owner = mockFeed('owner')
    expect(JSON.stringify(owner)).toContain('link-pilot')
    expect(owner.waiting.length).toBeGreaterThan(0)
  })
})

describe('loading the desk', () => {
  const doc = { visibilityState: 'visible', addEventListener: vi.fn(), removeEventListener: vi.fn() }

  async function setup(fetchImpl) {
    const mod = await import('../src/agent-desk/useAgentDesk')
    vi.stubGlobal('document', doc)
    vi.stubGlobal('fetch', fetchImpl)
    mod.resetDesk()
    return mod
  }

  it('loads the feed and marks it ok', async () => {
    const { load, deskState } = await setup(vi.fn().mockResolvedValue({ ok: true, json: async () => mockFeed() }))
    await load()
    expect(deskState.state.value).toBe('ok')
    expect(deskState.feed.value.version).toBe(1)
  })

  it('marks an error when there is no feed', async () => {
    const { load, deskState } = await setup(vi.fn().mockResolvedValue({ ok: false, status: 404 }))
    await load()
    expect(deskState.state.value).toBe('error')
    expect(deskState.feed.value).toBeNull()
  })

  it('keeps the last good feed when a refresh fails', async () => {
    const fetchImpl = vi
      .fn()
      .mockResolvedValueOnce({ ok: true, json: async () => mockFeed() })
      .mockResolvedValueOnce({ ok: false, status: 502 })
    const { load, deskState } = await setup(fetchImpl)
    await load()
    await load()
    expect(deskState.state.value).toBe('ok')
    expect(deskState.feed.value).not.toBeNull()
  })

  it('starts once for several users, refreshes every minute and stops after the last', async () => {
    vi.useFakeTimers()
    const fetchImpl = vi.fn().mockResolvedValue({ ok: true, json: async () => mockFeed() })
    const { startDesk, stopDesk } = await setup(fetchImpl)
    doc.addEventListener.mockClear()
    doc.removeEventListener.mockClear()

    startDesk()
    startDesk()
    expect(fetchImpl).toHaveBeenCalledTimes(1)
    expect(doc.addEventListener).toHaveBeenCalledTimes(1)

    await vi.advanceTimersByTimeAsync(60_000)
    expect(fetchImpl).toHaveBeenCalledTimes(2)

    // a hidden tab doesn't refresh
    doc.visibilityState = 'hidden'
    await vi.advanceTimersByTimeAsync(60_000)
    expect(fetchImpl).toHaveBeenCalledTimes(2)

    // coming back to the tab refreshes at once
    doc.visibilityState = 'visible'
    const onVisibility = doc.addEventListener.mock.calls[0][1]
    onVisibility()
    expect(fetchImpl).toHaveBeenCalledTimes(3)

    stopDesk()
    expect(doc.removeEventListener).not.toHaveBeenCalled()
    stopDesk()
    expect(doc.removeEventListener).toHaveBeenCalledTimes(1)
    await vi.advanceTimersByTimeAsync(120_000)
    expect(fetchImpl).toHaveBeenCalledTimes(3)
    vi.useRealTimers()
  })
})
