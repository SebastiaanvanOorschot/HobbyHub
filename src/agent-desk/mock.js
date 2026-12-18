// Sample feed for development only (see useAgentDesk.js). It follows the feed
// format in docs/agent-desk-feed.md. In dev, on /agents:
// - ?viewer=owner: the full feed on ops.sebaslive.xyz;
// - ?scene=quiet: the other states (nothing waiting, a stale reviewer, the
//   builder testing, no plan limits, no recent events);
// - ?live=0: the grey "reconnecting" pill.

const MIN = 60_000

// Who does what in each scene; together they show every state.
function sceneAgents(scene, at) {
  if (scene === 'quiet') {
    return {
      waiting: 0,
      agents: [
        { id: 'pa', name: 'PA', note: 'Claude app', side: 'left', state: 'idle', since: at(300), status: 'idle 5 h', star: true },
        { id: 'reviewer', name: 'Reviewer', note: 'subagent', side: 'left', state: 'stale', since: at(4), status: 'stale?' },
        { id: 'me', name: 'Sebastiaan', side: 'left', state: 'waiting', since: null, status: '0 waiting' },
        { id: 'assistant', name: 'Assistant', note: 'agent VM', side: 'right', state: 'idle', since: at(40), status: 'idle 40 min', star: true },
        { id: 'builder', name: 'Builder', note: 'CI runner', side: 'right', state: 'working', since: at(1), status: 'testing' },
        { id: 'worker', name: 'Worker', note: 'subagent', side: 'right', state: 'idle', since: at(45), status: 'idle 45 min' }
      ],
      links: []
    }
  }
  return {
    waiting: 2,
    agents: [
      { id: 'pa', name: 'PA', note: 'Claude app', side: 'left', state: 'idle', since: at(8), status: 'idle 8 min', star: true },
      { id: 'reviewer', name: 'Reviewer', note: 'subagent', side: 'left', state: 'working', since: at(2), status: 'reviewing' },
      { id: 'me', name: 'Sebastiaan', side: 'left', state: 'waiting', since: at(12), status: '2 waiting' },
      { id: 'assistant', name: 'Assistant', note: 'agent VM', side: 'right', state: 'working', since: at(15), status: 'working', star: true },
      { id: 'builder', name: 'Builder', note: 'CI runner', side: 'right', state: 'idle', since: at(120), status: 'idle 2 h' },
      { id: 'worker', name: 'Worker', note: 'subagent', side: 'right', state: 'working', since: at(9), status: 'working' }
    ],
    links: [{ from: 'reviewer', to: 'assistant', kind: 'review' }]
  }
}

function sceneRecent(scene, at, priv) {
  if (scene === 'quiet') return []
  return [
    { at: at(2), who: 'reviewer', text: 'started reviewing in HobbyHub' },
    { at: at(9), who: 'worker', text: 'started working in HobbyHub' },
    { at: at(15), who: 'assistant', text: `started a session in ${priv('assistant', 'a private repo')}` },
    { at: at(15), who: 'doorbell', text: 'rang: work on GitHub' },
    { at: at(48), who: 'worker', text: `finished in ${priv('webserver', 'a private repo')}` },
    { at: at(52), who: 'doorbell', text: 'session finished' },
    { at: at(53), who: 'assistant', text: 'ended a session' }
  ]
}

function sceneLimits(scene, at) {
  if (scene === 'quiet') return { fiveHour: null, sevenDay: null, asOf: null }
  return {
    fiveHour: { usedPct: 84, resetsAt: at(-95) },
    sevenDay: { usedPct: 41.5, resetsAt: at(-3 * 24 * 60) },
    asOf: at(2)
  }
}

export function mockFeed(viewer = 'public', scene = 'busy') {
  const owner = viewer === 'owner'
  const now = Date.now()
  const at = (minAgo) => new Date(now - minAgo * MIN).toISOString()
  const priv = (real, hidden) => (owner ? real : hidden)
  const { waiting, agents, links } = sceneAgents(scene, at)

  const days = [22, 35, 18, 0, 41, 55, 30, 62, 48, 70, 38, 85, 92, 44].map((k, i) => ({
    date: new Date(now - (13 - i) * 24 * 60 * MIN).toISOString().slice(0, 10),
    tokens: k * 50_000
  }))

  return {
    version: 1,
    viewer,
    generatedAt: at(0),
    status: { state: 'working', text: priv('working on assistant#14', 'working on 1 task') },
    latest: { text: priv('reviewer approved assistant#12', 'reviewer approved PR #12 · private repo'), at: at(12) },
    stats: { tasksDone7d: 14, prsMerged7d: 9, waiting, roles: 4, uptime30d: 99.9 },

    waiting: owner && waiting
      ? [
          {
            title: 'Merge assistant#12 — plan §8.4 firewall logging',
            meta: 'approved by reviewer · labelled needs-sebastiaan',
            at: at(12),
            url: 'https://github.com/vanoorschot-dev/assistant/pulls',
            action: 'Review PR'
          },
          {
            title: 'Question in link-pilot — keep the 2026-12-09 report?',
            meta: 'the assistant is waiting for an answer',
            at: at(120),
            url: 'https://github.com/vanoorschot-dev/link-pilot/issues',
            action: 'Answer'
          }
        ]
      : [],

    map: {
      pillar: { roles: 4, sessions: 3, working: agents.filter((a) => a.state === 'working').length },
      agents,
      groups: [
        {
          side: 'left',
          label: 'PUBLIC REPOS',
          repos: [
            {
              name: 'HobbyHub',
              agent: 'pa',
              tasks: [
                { text: 'Live desk page: stream,…', status: 'in review', state: 'idle' },
                { text: 'Agent desk page', status: 'draft', state: 'idle' }
              ]
            },
            { name: 'SecretShareApp', agent: 'pa', tasks: [] },
            { name: 'illAdvisedCalendarApp', agent: 'pa', tasks: [] },
            { name: 'Resume', agent: 'pa', tasks: [] }
          ]
        },
        {
          side: 'right',
          label: 'PRIVATE REPOS',
          repos: [
            {
              name: priv('assistant', 'private repo'),
              agent: 'assistant',
              tasks: [
                { text: priv('agent-desk-event hook', 'private task'), status: 'open', state: 'working' },
                { text: priv('Samba share files VM', 'private task'), status: 'open', state: 'idle' }
              ]
            },
            {
              name: priv('link-pilot', 'private repo'),
              agent: 'builder',
              tasks: [{ text: priv('keep 12-09 report?', 'private task'), status: 'waiting', state: 'idle' }]
            },
            { name: priv('webserver', 'private repo'), agent: 'assistant', tasks: [] }
          ]
        }
      ],
      links
    },

    recent: sceneRecent(scene, at, priv),

    activity: [
      { at: at(12), role: 'reviewer', who: 'reviewer', text: priv('approved assistant#12 — firewall logging check', 'approved PR #12 · private repo') },
      { at: at(19), role: 'assistant', who: 'assistant', text: priv('pushed 3 commits to assistant/plan-8-4', 'pushed 3 commits · private repo') },
      { at: at(45), role: 'pa', who: 'PA', text: 'opened PR #2 in HobbyHub — agent desk page' },
      { at: at(63), role: 'pa', who: 'PA', text: priv('created assistant#14 — Samba share for files VM', 'created a task · private repo') },
      { at: at(151), role: 'me', who: 'Sebastiaan', text: 'merged PR #6 in SecretShareApp' },
      { at: at(176), role: 'builder', who: 'builder', text: priv('link-pilot tests passed', 'tests passed · private repo') },
      { at: at(250), role: 'server', who: priv('VM 102', 'server'), text: priv('pg_dump calendar + secretshare · 14 kept', 'nightly database backup done') },
      { at: at(700), role: 'server', who: priv('Proxmox', 'server'), text: priv('vzdump of all VMs · ok · 4 m 12 s', 'VM backups done') }
    ],

    usage: {
      days,
      sessions: 38,
      tokens: days.reduce((sum, d) => sum + d.tokens, 0),
      splitLabel: owner ? 'by repo' : 'by kind of work',
      split: owner
        ? [
            { name: 'assistant', pct: 44 },
            { name: 'SecretShareApp', pct: 23 },
            { name: 'link-pilot', pct: 19 },
            { name: 'HobbyHub', pct: 14 }
          ]
        : [
            { name: 'building', pct: 52 },
            { name: 'reviewing', pct: 21 },
            { name: 'planning', pct: 17 },
            { name: 'server upkeep', pct: 10 }
          ],
      limits: sceneLimits(scene, at)
    },

    thread: {
      title: priv('assistant#12 · firewall logging check', 'task in a private repo · content hidden'),
      url: owner ? 'https://github.com/vanoorschot-dev/assistant/pulls' : null,
      messages: [
        { at: at(80), role: 'me', who: 'Sebastiaan', text: priv('Check that VM 102 firewall logging shows dropped traffic.', 'Asks for a change.') },
        { at: at(72), role: 'pa', who: 'PA', text: priv('Plan: grep tap102i0, test DNS query to 8.8.8.8, expect DROP. OK? — OK.', 'Writes a plan, gets an OK, hands it to the assistant.') },
        { at: at(54), role: 'assistant', who: 'assistant', text: priv('Ran the test, the DROP line shows up. Opened a PR.', 'Does the work on a branch, opens a PR.') },
        { at: at(42), role: 'reviewer', who: 'reviewer', text: priv('Runbook step 3 still says tap102i1. Fix that first.', 'Asks for 1 change.') },
        { at: at(19), role: 'assistant', who: 'assistant', text: priv('Fixed the interface name in the runbook.', 'Makes the change, tests pass.') },
        { at: at(12), role: 'reviewer', who: 'reviewer', text: 'Approved. Labelled needs-sebastiaan.' }
      ]
    },

    health: [
      { name: priv('VM 102 web', 'web'), ok: true, text: priv('tunnel web2 up · 4 sites checked', 'serves this site') },
      { name: priv('VM 100 agent', 'agents'), ok: true, text: priv('Remote Control active · 1 session', '1 session running') },
      { name: priv('VM 101 builder', 'builder'), ok: true, text: priv('runner idle', 'runner idle') },
      { name: priv('pve heartbeat', 'backups'), ok: true, text: priv('vzdump 01:00 ok · last ping 3 min ago', 'last run ok') }
    ]
  }
}
