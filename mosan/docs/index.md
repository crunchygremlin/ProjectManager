---
title: Mosan — a small memory and self-review store for coding agents
layout: default
---

# Mosan

Mosan is a small local store for coding agents.
It keeps project state, short notes, and change proposals on disk.
Work can survive context compaction and a new session.
The agent reads the record and continues.

Mosan was built on [Freebuff](https://freebuff.com).
It is not limited to Freebuff.

## Does it work on other harnesses?

Yes, with normal care. Mosan is a standard MCP server:

- Transport: stdio, JSON-RPC 2.0.
- Protocol: `2024-11-05`.
- Runtime: Node.js. Core modules only; no packages to install.
- Files: `server.js` and `store.js` in `mosan/mcp/`.
- Data: JSON and JSONL files under `MOSAN_ROOT`, or `~/.mosan` by default.

Any harness that speaks MCP over stdio should connect without code changes.
The harness must give the model the tool descriptions and the server instructions.
That is where the end-of-work contract lives.
A harness that hides descriptions will weaken the flow.

## The flow

![Work, closeout, review, propose, final state](flow.png)

1. **Work.** The agent does the task.
2. **Closeout.** One short note says what was done and what was checked.
   Review reads this note, so closeout comes first.
3. **Review.** The same model reviews its own work.
   It records what helped, what blocked it, and what would be better.
4. **Propose.** Each blocked or better item gets one proposal.
   A proposal records target, reason, evidence, and change.
   Status ends as applied, rejected, or deferred.
5. **Final state.** The last call names each proposal id and its status,
   or says none found. Then the turn ends.

A fault found and fixed also gets a `lesson` note.
A kept choice gets a note, even a kept default such as CRLF line ends.
A proposal that changes a skill or plan leaves one short sentence there,
plus a `(mosan: proposal_id)` pointer. Full detail stays in the proposal.

## The self-learning loop

The loop is the point. Each turn can teach the next turn:

1. The agent works and records facts as it goes.
2. At closeout it states what was done and checked.
3. It reviews its own work and names each cause.
4. It files one proposal per cause, linked with `from_review`.
5. An applied proposal changes one short sentence in a skill, plan, or rule.
   The sentence carries a `(mosan: proposal_id)` pointer.
6. A rejected proposal files a reason and writes nothing to the target.
7. A deferred proposal stays open, with a reason and a closing condition.
8. The final state names each proposal id and status.
9. The next session reads status first, then the open items.

No second model judges the work. The same model reviews at the end
of its own process, and the server counts causes against proposals.

## Tools

| Tool | Purpose |
|---|---|
| `mosan_status` | Read project state, open warnings, open deferred proposals. |
| `mosan_project` | Register a project with its root path. |
| `mosan_state` | Write state. A final state is refused while warnings are open. |
| `mosan_note` | Save one small fact, choice, or lesson. |
| `mosan_log` | Save a short run log. Raw logs stay in files, not in Mosan. |
| `mosan_read` | Search notes by kind, tag, text, or time. |
| `mosan_closeout` | Save the closeout note and state in one call. |
| `mosan_review` | Save helped, blocked, and better. |
| `mosan_propose` | File or update one change proposal per review cause. |

## Current limits

These are known. Each one has a GitHub issue:

- [#1 Server cannot force a new turn](https://github.com/crunchygremlin/ProjectManager/issues/1)
- [#2 Server stores text, does not verify claims](https://github.com/crunchygremlin/ProjectManager/issues/2)
- [#3 Wrong-project guard allows ancestor writes](https://github.com/crunchygremlin/ProjectManager/issues/3)
- [#4 Legacy proposals link by evidence text only](https://github.com/crunchygremlin/ProjectManager/issues/4)
- [#5 open_warnings absent when no project is picked](https://github.com/crunchygremlin/ProjectManager/issues/5)

See the [issue list](https://github.com/crunchygremlin/ProjectManager/issues)
for each limit, its evidence, and its current state.
The repo is private, so the page links work for people with access.

## Use it

1. Add the server to your harness MCP config:

   ```json
   { "command": "node", "args": ["/path/to/mosan/mcp/server.js"] }
   ```

2. Set `MOSAN_ROOT` if you want data somewhere other than `~/.mosan`.
3. Start a session and call `mosan_status` first.
4. Register the project with `mosan_project` and its real root path.
5. Work. End with closeout, review, proposals, final state, in that order.

Run the code tests:

```sh
node --check mosan/mcp/server.js
node --check mosan/mcp/store.js
node mosan/mcp/test-client.js
```

All blocks must pass.

## Built on Freebuff

Mosan was designed, built, and tested with Freebuff.
Test runs used fresh Freebuff sessions in tmux, cold prompts,
and a comparison of chat, files, and the Mosan record.
The server itself has no Freebuff code and no Freebuff dependency.
