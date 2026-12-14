# Mosan

Mosan is a small local store for coding agents.
It keeps project state, short notes, closeouts, reviews, and proposals on disk.
Work survives context compaction and a new session.

Mosan was built on [Freebuff](https://freebuff.com).
It is not limited to Freebuff. It is a standard MCP server:
stdio transport, JSON-RPC 2.0, protocol `2024-11-05`, Node.js core modules only.
Any MCP-compatible harness should connect without code changes,
provided it passes tool descriptions and server instructions to the model.

Current version: 0.17.0 (`mosan/mcp/server.js`).

## Purpose

An agent with a long task can lose state: compaction cuts context,
a session can stop mid-work, and a new session starts cold.
Mosan keeps the small parts that must survive:

- Current state: step, next, last result, active files.
- Short notes: one fact, choice, or lesson per note.
- Closeout: what was done and what was checked.
- Review: helped, blocked, better, written by the same model at the end.
- Proposals: one record per review cause, linked by `from_review`.

Raw logs and large output stay in files. Mosan stores pointers only.

## Usage

1. Add the server to your harness MCP config:

   ```json
   { "command": "node", "args": ["/path/to/mosan/mcp/server.js"] }
   ```

2. Set `MOSAN_ROOT` if you want data somewhere other than `~/.mosan`.
3. Call `mosan_status` first. Register the project with `mosan_project`
   and its real root path.
4. Work. Save a note by default for each kept fact or choice.
5. End every turn in this order:

   **work → closeout → review → notes sweep → proposals → final state**

   The final `mosan_state` is the last call. Its text names each
   proposal id and status (applied, rejected, or deferred),
   or says none found.

## The self-learning loop

The loop is the point. Each turn can teach the next turn:

1. The agent works and records facts as it goes.
2. Closeout states what was done and checked.
3. The same model reviews its own work and names each cause.
4. One proposal is filed per cause, with `from_review` set.
5. Applied: the skill, plan, or rule gets one short sentence with
   its id plus a `(mosan: proposal_id)` pointer.
   Reason, evidence, check, and result stay in the proposal.
6. Rejected: a reason is filed, and nothing is written to the target.
7. Deferred: the issue stays open on purpose, with `defer_reason`
   and `defer_until`. It counts for its cause, does not block the
   final state, and shows in `open_deferred` until answered.
8. Final state names each proposal id and status.
9. The next session reads status first, then the open items.

Server checks back the loop: cause counts against `from_review`
proposals, pointer checks on applied proposals, lesson-note checks
for faults, a final-state refusal while warnings are open,
and a wrong-project guard with `confirm_root` for user-requested switches.

## Tools

| Tool | Purpose |
|---|---|
| `mosan_status` | Project state, `open_warnings`, `open_deferred`. |
| `mosan_project` | Register a project with its root path. |
| `mosan_state` | Write state; final state refused while warnings are open. |
| `mosan_note` | Save one small fact, choice, or lesson. |
| `mosan_log` | Save a short run log. |
| `mosan_read` | Search notes by kind, tag, text, or time. |
| `mosan_closeout` | Save closeout note and state in one call. |
| `mosan_review` | Save helped, blocked, better. (`mosan_survey` is a read alias.) |
| `mosan_propose` | File or update one proposal per review cause. |

Full tool table and version history: `mosan/mcp/README.md`.

## Current gotchas

Known limits are tracked as GitHub issues in this repo:

- #1 Server cannot force a new turn. A model that ends with no final
  call cannot be refused. Deferred proposals help recording only.
- #2 Server stores text and does not verify claims.
- #3 Wrong-project guard allows writes when one folder contains the
  other. Projects with no root are not guarded.
- #4 Legacy proposals link by evidence text only, not `from_review`.
- #5 `open_warnings` is absent when status picks no project.

Live proof is not code proof. Wrong-project refusals and final-state
refusals passed code tests; no live run has shown them yet.
Mark each fix honestly: seen live, seen in code test, or dry-run only.

## Tests

```sh
node --check mosan/mcp/server.js
node --check mosan/mcp/store.js
node mosan/mcp/test-client.js
```

All blocks must pass, including `ok deferred (v0.17.0)`.

## Page

A public-style page shows the flow and concept: `mosan/docs/index.md`.
It needs GitHub Pages on `/docs`. The repo is private, so the page
is visible only with repo access until the repo or the page is public.
