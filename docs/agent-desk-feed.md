# Agent desk feed (version 1)

The homepage card and the `/agents` page read one JSON file:
`GET /api/agent-desk/feed.json` (same origin as the page).

**The server decides what is in it.** On `sebaslive.xyz` it returns the public
feed, with private repo names, task text and server details already replaced.
On `ops.sebaslive.xyz` (behind Cloudflare Access) it returns the full feed. The
page never hides private data itself: whatever reaches the browser can be read
in its network tab.

Until the `agent-desk` service exists, production has no feed: the homepage
card stays hidden and `/agents` says the desk is offline. In development
(`npm run dev`) the page uses `src/agent-desk/mock.js`; add `?viewer=owner` to
the URL to see the full feed. A build with `VITE_AGENT_DESK_MOCK=1` also uses
the mock (for previews only, never for the live site).

## Shape

All times are ISO 8601 strings in UTC. Fields marked *owner* are empty or
redacted in the public feed.

| Field | Type | Notes |
|---|---|---|
| `version` | `1` | The page ignores any other version. |
| `viewer` | `"public"` \| `"owner"` | Which feed this is. |
| `generatedAt` | time | |
| `status` | `{ state: "working" \| "idle", text }` | Pill in the header and on the card. |
| `latest` | `{ text, at }` | Last line on the homepage card. |
| `stats` | `{ tasksDone7d, prsMerged7d, waiting, roles, uptime30d }` | Numbers; `uptime30d` in percent, or `null` while unknown (shown as —). |
| `waiting` | `[{ title, meta, at, url, action }]` | *owner*; `[]` in the public feed. |
| `map.pillar` | `{ roles, sessions, working }` | |
| `map.agents` | `[{ id, name, note?, side: "left" \| "right", state, status, star? }]` | `state`: `working`, `idle`, `waiting` (Sebastiaan) or `empty` (a planned role). |
| `map.groups` | `[{ side, label, repos: [{ name, agent, tasks: [{ text, status, state }] }] }]` | One group per side. `agent` is an agent `id`; at most 2 tasks per repo are drawn. Private names *owner*. |
| `map.links` | `[{ from, to, kind: "review" }]` | Dashed lines between agents. |
| `activity` | `[{ at, role, who, text }]` | Newest first. `role`: `me`, `pa`, `assistant`, `reviewer`, `builder`, `server`. |
| `usage` | `{ days: [{ date, tokens }], sessions, tokens, splitLabel, split: [{ name, pct }] }` | `date` is `YYYY-MM-DD`. Public split is by kind of work, owner split by repo. |
| `thread` | `{ title, url \| null, messages: [{ at, role, who, text }] }` | One finished task. Text *owner*. |
| `health` | `[{ name, ok, text }]` | Server tiles. Details *owner*. |
