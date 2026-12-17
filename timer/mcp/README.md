# Timer MCP

A timeout tool for command runs. Freebuff's terminal tool has a timeout,
but an MCP call has none of its own. Timer adds one, enforced by the
server, so a stuck command cannot hang the session.

## Role

Patterns, in order of preference:

1. **`timer_run`** — run now, wait up to `timeout_ms` inside the call,
   abort on expiry. Abort = SIGTERM to the process group, SIGKILL after
   `kill_after_ms`. Returns status + output tail + `job_id`.
2. **`timer_schedule` + `timer_wait`** — start a detached job, then wait
   in slices. The wait call returns on its own timeout; the job keeps
   running. Poll, wait again, or `timer_cancel`.
3. **`timer_poll` / `timer_status` / `timer_cancel`** — read or stop jobs.

Jobs run as detached workers (`jobs.js --worker <id>`), so they survive
the MCP call and the client session. The server never kills on its own;
the worker enforces the job timeout. Job files land in the store either
way, so a dropped call is readable later with `timer_status`.

## Storage

`TIMER_ROOT` (default `~/Code/.timer`):

```
.timer/
  jobs/<id>.json   {id, command{cmd,args,raw}, cwd, timeout_ms, kill_after_ms,
                    status, created_at, started_at, ended_at, pid, child_pid,
                    exit_code, signal, error, output_tail}
  logs/<id>.log    stdout+stderr (tail read on demand, never fully loaded)
```

Status values: `scheduled`, `running`, `done`, `timeout`, `failed`,
`killed`. `pid` is the worker pid (cancel target); `child_pid` is the
command pid.

## Tools

| Tool | Use |
|---|---|
| `timer_run` | `{command\|args[], cwd?, timeout_ms?, kill_after_ms?, tail_chars?}`. `timeout_ms` 0/omit = wait without limit. Cap on returned tail 100000 chars. |
| `timer_schedule` | Same start fields, returns immediately with `job_id`. |
| `timer_wait` | `{job_id, timeout_ms? (default 30000, max 600000), tail_chars?}`. Returns early when the job finishes. |
| `timer_poll` | `{job_id, tail_chars?}`. Status now, no waiting. |
| `timer_status` | `{job_id?}` for one job; no id lists recent jobs (limit default 20). |
| `timer_cancel` | `{job_id, kill_after_ms?}`. SIGTERM to the worker, which SIGTERMs the group then SIGKILLs. |

Sentinel: `TIMER-MCP-v1`. Command split honors quotes; `args[]` skips
splitting. Shell features (pipes, redirects) are not run by the server —
wrap in `bash -c` if you need them, or use the argv form.

## Install

Add to `~/.agents/mcp.json` (Freebuff) next to `mosan`:

```json
"timer": {
  "command": "node",
  "args": ["/home/danny/Code/timer/mcp/server.js"]
}
```

Zero dependencies, Node stdio JSON-RPC 2.0. Server-code edits need a
client restart.

## Test

```
node timer/mcp/test-client.js
```

Black-box over stdio against a temp `TIMER_ROOT`. Proves: quick run,
timeout abort kills the sleeper, schedule+wait, wait-timeout keeps the
job running, cancel ends it, argv form + exit code, status list, on-disk
job files.

## Limits

- The wait inside `timer_run` is only as good as the client: if the
  client drops the call, the detached worker still enforces its own
  timeout and the result lands in the store.
- Process-group kill (negative pid) on POSIX. Windows falls back to a
  plain child kill.
