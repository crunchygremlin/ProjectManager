# Mosan MCP

Root-level per-project log, state, and review MCP for `~/Code`.
It is the write-side companion to per-project read servers such as
stardrive-ship-lab. Nothing existing changes; Mosan is an add-on.

## Role

- **Mosan records work.** Small JSON state, append-only notes, and change
  proposals. It is our own notes on the process.
- **Project MCPs publish knowledge.** Example: shiplab serves the skill
  tree. A user of shiplab needs no Mosan.
- **The main model judges.** Mosan does no thinking and needs no second
  LLM. It stores pointers and summaries only. Backing data stays in its
  own file and is reached through `data_ref`.

## Storage

All data lives under `MOSAN_ROOT` (default `~/Code/.mosan`):

```
.mosan/
  projects.json                        registry: slug -> {name, root, updated}
  projects/<slug>/
    state.json                         {step, next, last_result, active_files,
                                        invariants, open_questions, goal, blocked}
    notes.jsonl                        append-only: {id, ts, kind, text, files,
                                        data_ref, tags, meta}
    proposals.json                     {proposals: [{id, status, target, reason,
                                        evidence, change, check, result, ...}]}
```

JSON read/write process: every call reads from disk; writes go to a temp
file then rename (atomic). Notes are append-only JSONL. No cache, so a
restart loses nothing and edits are visible live.

`data_ref` is a pointer only: `{path, kind, lines, command, note}`.
It is optional for notes, preferred for logs. Raw logs never enter Mosan;
the log entry holds a small summary plus the pointer.

## Tools

| Tool | When to call |
|---|---|
| `mosan_status` | First call at session start and after compaction. Returns sentinel, registry, and selected project state/notes/proposals, plus `server_cwd` (the folder the server runs in) and, for the selected project, `open_warnings` (the same review-cause, plan-edit, missing-lesson and missing-pointer warnings other calls return). If `project` is omitted it tries to pick from the current folder (`cwd`); if no project is picked it returns a `hint`: run `pwd`, then register with that exact path as root, do not guess a folder path. |
| `mosan_project` | Register a project once (`{project, root, description}`). Warns if the root folder does not exist, or if no root was given: run `pwd` and register the real folder path. |
| `mosan_state` | `{project, patch?}`. Read, or write when the step changes: step, next, last_result, active_files, invariants, open_questions, goal, blocked. A write also returns the review-cause, plan-edit, missing-lesson and missing-pointer warnings, so a missing proposal, lesson note or `(mosan: proposal_id)` pointer shows up before the turn ends. A final state write (step text contains done/complete/finished/closed, or `patch.final: true`) is refused while any warning is open; fix the warning, file or close the proposal, then write the final state. A `deferred` proposal does not block the final state (see Deferred issues below). |
| `mosan_note` | On a decision, lesson, risk or kept fact. Save by default: a kept choice, including keeping a default (for example keeping CRLF line ends), a repeat count or a timing bound, is a decision even if small. Skip only secrets, raw logs or one-off debug chatter with no choice kept. If you state a fact or choice in the final answer, save a note for it first. Keep `text` short; use `files[]`, `tags[]`, and `data_ref`. Kinds: observation, hypothesis, decision, lesson, risk, question, note. A fault you made or found and fixed is a `lesson` note, even if fixed at once. For command output use `mosan_log`, not `mosan_note`. |
| `mosan_log` | After a run/check. A note of kind `log` with a small summary and a `data_ref` pointer. Usual meta keys: `exit_code`, `rows`. |
| `mosan_closeout` | Before every final answer, even when no file changed. One call: patches state and appends one `closeout` note. It warns on missing path refs (`~/` paths expand to the home folder), if the last review named a cause in `blocked` or `better` with no `mosan_propose` after it, if a note says a plan/skill/rule file was edited with no proposal after it, if a fault was fixed with no `lesson` note, and if an applied proposal has no pointer line in its target file. It can hint when a goal has no decision/lesson note, and when the closeout names a fault or bug with no `lesson` note. It skips a duplicate closeout with the same text within 60 seconds. |
| `mosan_review` | After closeout: review the work, verify results against backing data, and decide if a skill/rule/plan needs a change (then `mosan_propose`). Also records `helped`/`blocked`/`better` for how Mosan helped. Saved as one `review` note. (`mosan_survey` is accepted as an alias; old `survey` notes still read as `review`.) Do a notes sweep after the review: list facts and kept choices in the final-answer draft, save a note for each kept choice with no note. Do not end a turn on this call; the final `mosan_state` is the last call and names each proposal id and status, or none found. |
| `mosan_read` | To search past notes/logs/proposals for context or debug a repeat fault, and before changing a skill/rule. Newest first; filter by kind/tag/contains/since, expand one item by `id`. `kind:"proposal"` or a `status` reads proposals instead. A read by `id` returns `found:false` and `not_found:<id>` when the item is missing; it never rejects, so a caller can search, then expand each id in the result list. |
| `mosan_links` | Read incoming and outgoing graph links for one note/proposal/node id (SQLite). Links come from `evidence`, `from_review`, `files`, `data_ref`, `target_file`, and ids mentioned in text, plus manual links. Missing id returns `found:false` with empty lists. |
| `mosan_node` | Create a generic graph node (for example a knob) with a stable id, for later Linking. Use `mosan_note` for facts/lessons. |
| `mosan_link` | Add one manual edge (`src`, `rel`, `dst`). Duplicates are ignored. File destinations use `file:<path>`. |
| `mosan_propose` | Before editing PLAN.md or a skill/rule file, even in the middle of the work. Record target, reason, evidence (note ids), and the change. Set `from_review` to the review note id when the proposal answers a cause in that review: one proposal per cause, and the server counts `from_review` proposals against the real causes in that review (older proposals linked only by `evidence` still count). Skill-update contract (like the learning-skill footer): the skill/plan gets one short sentence with its id plus a `(mosan: proposal_id)` pointer; full reason/evidence/check/result stay in the proposal; a rejected proposal writes nothing to the skill. Update status (proposed → checked → applied/rejected) with check/result after verification. If a review cause cannot be settled this turn, file it `deferred`: `from_review` set, `defer_reason` (why it stays open), `defer_until` (when or what closes it). |

SQLite node store (v0.18.0): data lives in one SQLite file at `<data_root>/mosan.db` (WAL mode, busy timeout 5s, short `BEGIN IMMEDIATE` transactions). Tables: `projects`, `states`, `nodes`, `edges`, `tags`. Notes, proposals and generic nodes are all rows in `nodes`; `edges` holds the relations (see `mosan_links`). Reads run as SQL. The old JSON store stays in `store_json.js` as a fallback: if `node:sqlite` is unavailable (Node < 22.5), the server logs a warning and uses the JSON store instead. `mosan_status` reports `storage.engine` (`sqlite` or `json-legacy`). To migrate existing JSON data, run `node -e` with `store.importAllLegacy()`; imports are idempotent (existing ids are kept). The JSON files under `projects/` are not deleted by migration.

Model tracking (v0.19.0): each note, log, closeout, review, proposal and generic node saves a `model` field that names the model that made it. The server fills the field in this order: the call's `model` argument, the call's `_meta.model`, a `model` field in the client's `clientInfo` at session start, then the `MOSAN_MODEL` setting (environment variable). When none of these is set, `model` is null, as it is for all rows made before v0.19.0. A proposal keeps the model from when it was created; later updates do not change it. Read notes or proposals for one model with the `model` filter on `mosan_read`; `mosan_links` and `mosan_status` (as `session_model`) also show it. The fallback JSON store (`store_json.js`) saves the same field.

Wrong-project guard (v0.16.0): a write (`mosan_state`, `mosan_note`, `mosan_log`, `mosan_closeout`, `mosan_review`, `mosan_propose`) to a project whose registered root does not contain `server_cwd` (and is not contained by it) is refused. The error names the correct project for `server_cwd`. Set `confirm_root: true` only when the user asked you to switch projects. Projects with no root are not guarded (the server cannot prove the target is wrong).

Deferred issues (v0.17.0): a proposal with `status: "deferred"`, `from_review` set, a `defer_reason`, and a `defer_until` answers its review cause, so the final state is not refused for that cause. Deferred proposals do not block the final state. They stay visible: `mosan_status` lists them in `open_deferred` and in `open_warnings`, and state/closeout/review replies warn about each one. Set the proposal `applied` or `rejected` (or supersede it) when it is answered; the warning then clears. Filing `deferred` without a `defer_reason` returns a warning. The server still cannot force a new turn: deferral makes an open issue legal and findable, it does not make the model come back.

Every tool description leads with its trigger in past-event words ("You just ran a command whose result you will report…"), then a skip line where two calls write the same fields. The full usage contract lives in the server `instructions` field and on `mosan_status` only; it is not repeated on the other tools.

Sentinel: `MOSAN-MCP-v1`. If it is absent from context, compaction
happened: reload the project's AGENTS/SKILL and call `mosan_status` again.

## Install

Freebuff (home machine) reads `~/.agents/mcp.json`. Add:

```json
"mosan": {
  "command": "node",
  "args": ["/home/danny/Code/mosan/mcp/server.js"]
}
```

Content edits (notes, state) are live; server-code edits need a client
restart. Zero dependencies, Node stdio JSON-RPC 2.0, same shape as
stardrive-ship-lab.

## Test

```
node mosan/mcp/test-client.js
```

Black-box over stdio against a temp `MOSAN_ROOT`. Proves: sentinel and
contract surface, exact tool set, project/state/note/log round-trip,
read-back filters and expand-by-id, proposal lifecycle, status bundle,
per-project isolation, error guards, and on-disk JSON files.

## Rules

- Mosan is an index, not a second source of truth. Never copy a skill
  file or a matrix into Mosan; link to it with `files[]`/`data_ref`.
- One short rule keeps it used: call `mosan_status` at start and after
  compaction. The tools themselves carry the rest of the contract.
