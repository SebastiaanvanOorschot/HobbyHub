// Sample feed for development only (see useAgentDesk.js). It follows the feed
// format in docs/agent-desk-feed.md. Open /agents?viewer=owner in dev to see
// what the full feed on ops.sebaslive.xyz looks like.

const MIN = 60_000

export function mockFeed(viewer = 'public') {
  const owner = viewer === 'owner'
  const now = Date.now()
  const at = (minAgo) => new Date(now - minAgo * MIN).toISOString()
  const priv = (real, hidden) => (owner ? real : hidden)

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
    stats: { tasksDone7d: 14, prsMerged7d: 9, waiting: 2, roles: 4, uptime30d: 99.9 },

    waiting: owner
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
      pillar: { roles: 4, sessions: 3, working: 1 },
      agents: [
        { id: 'pa', name: 'PA', note: 'Claude app', side: 'left', state: 'idle', status: 'idle 8 min', star: true },
        { id: 'reviewer', name: 'Reviewer', note: 'subagent', side: 'left', state: 'working', status: 'reviewing' },
        { id: 'me', name: 'Sebastiaan', side: 'left', state: 'waiting', status: '2 waiting' },
        { id: 'assistant', name: 'Assistant', note: 'agent VM', side: 'right', state: 'working', status: 'working', star: true },
        { id: 'builder', name: 'Builder', note: 'CI runner', side: 'right', state: 'idle', status: 'idle 2 h' },
        { id: 'worker', name: 'Worker', side: 'right', state: 'empty', status: 'planned' }
      ],
      groups: [
        {
          side: 'left',
          label: 'PUBLIC REPOS',
          repos: [
            { name: 'HobbyHub', agent: 'pa', tasks: [{ text: 'Agent desk page', status: 'in review', state: 'idle' }] },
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
              tasks: [{ text: priv('Samba share files VM', 'private task'), status: 'working', state: 'working' }]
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
      links: [{ from: 'reviewer', to: 'assistant', kind: 'review' }]
    },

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
          ]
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
