import { describe, expect, it } from 'vitest'
import { AGENT_W, MAP_WIDTH, REPO_W, curve, layoutMap, mapHeight, sideOf, stackY } from '../src/agent-desk/mapLayout'
import { mockFeed } from '../src/agent-desk/mock'

const map = mockFeed('public').map

describe('helpers', () => {
  it('treats anything but right as left', () => {
    expect(sideOf('right')).toBe('right')
    expect(sideOf('left')).toBe('left')
    expect(sideOf(undefined)).toBe('left')
  })
  it('stacks items around the middle', () => {
    expect(stackY(0, 1, 60, 400)).toBe(200)
    expect([0, 1, 2].map((i) => stackY(i, 3, 60, 400))).toEqual([140, 200, 260])
  })
  it('draws a curve from start to end', () => {
    expect(curve(0, 10, 100, 50)).toBe('M 0 10 C 50 10 50 50 100 50')
  })
  it('keeps a minimum height and grows with more repos', () => {
    expect(mapHeight({ groups: [], agents: [] })).toBe(340)
    const many = { groups: [{ side: 'left', repos: Array(8).fill({}) }], agents: [] }
    expect(mapHeight(many)).toBe(8 * 60 + 120)
  })
})

describe('layoutMap', () => {
  const out = layoutMap(map)

  it('keeps everything inside the drawing', () => {
    expect(out.width).toBe(MAP_WIDTH)
    for (const r of out.repos) {
      expect(r.x).toBeGreaterThanOrEqual(0)
      expect(r.x + REPO_W).toBeLessThanOrEqual(MAP_WIDTH)
      expect(r.y).toBeGreaterThan(0)
      expect(r.y).toBeLessThan(out.height)
    }
    for (const a of out.agents) {
      expect(a.x + AGENT_W).toBeLessThanOrEqual(MAP_WIDTH)
    }
  })

  it('puts each side on its own side', () => {
    const left = out.repos.filter((r) => r.side === 'left')
    const right = out.repos.filter((r) => r.side === 'right')
    expect(left.length).toBe(4)
    expect(right.length).toBe(3)
    expect(Math.max(...left.map((r) => r.x))).toBeLessThan(Math.min(...right.map((r) => r.x)))
  })

  it('draws one line per repo with a known agent, per task, and per link', () => {
    const repoLines = out.repos.filter((r) => out.agents.some((a) => a.id === r.agent)).length
    const taskLines = out.repos.reduce((n, r) => n + r.tasks.length, 0)
    expect(out.lines.filter((l) => l.kind === 'repo').length).toBe(repoLines + taskLines)
    expect(out.lines.filter((l) => l.kind === 'dashed').length).toBe(map.links.length)
  })

  it('draws at most two tasks per repo, spread around the repo', () => {
    const busy = {
      ...map,
      groups: [{ side: 'right', label: 'X', repos: [{ name: 'r', agent: 'nobody', tasks: [{}, {}, {}] }] }]
    }
    const [repo] = layoutMap(busy).repos
    expect(repo.tasks).toHaveLength(2)
    expect(repo.tasks[0].y).toBeLessThan(repo.y)
    expect(repo.tasks[1].y).toBeGreaterThan(repo.y)
  })

  it('skips links to agents that are not on the map', () => {
    const odd = { ...map, links: [{ from: 'ghost', to: 'pa' }] }
    expect(layoutMap(odd).lines.some((l) => l.kind === 'dashed')).toBe(false)
  })

  it('uses the group labels on the bands', () => {
    expect(out.bands.map((b) => b.label)).toEqual(['PUBLIC REPOS', 'THE DESK', 'PRIVATE REPOS'])
  })
})
