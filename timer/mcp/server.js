#!/usr/bin/env node
// server.js — timer MCP server (zero dependencies, stdio JSON-RPC 2.0).
//
// Adds a real timeout to command runs. Two patterns:
//   timer_run   — run now, wait up to timeout_ms inside the tool call, then
//                 return tail + status. On timeout the server kills the
//                 process group (SIGTERM, then SIGKILL after kill_after_ms).
//                 The worker runs detached, so the call never blocks the
//                 server; if the client drops the call, the job keeps its
//                 own timeout and still lands in the store.
//   timer_schedule / timer_wait / timer_poll / timer_status / timer_cancel
//               — start a background job, wait in slices, poll, read, stop.
//
// Logs go to stderr; stdout is the JSON-RPC stream. Do not print to stdout.

const fs = require("fs");
const path = require("path");
const readline = require("readline");
const { spawn } = require("child_process");
const jobs = require("./jobs");

const PROTOCOL_VERSION = "2024-11-05";
const SERVER_INFO = { name: "timer", version: "0.1.0" };
const SENTINEL = "TIMER-MCP-v1";
const MAX_TAIL = 20000;

const TOOLS = [
  {
    name: "timer_run",
    description:
      "Run a command now with a real timeout inside the call. Waits up to timeout_ms, then aborts (SIGTERM, then SIGKILL after kill_after_ms) and returns status + output tail. Omit timeout_ms (or 0) to wait without a limit. Returns job_id; the job also runs detached, so timer_status can read it later. Prefer this over `timeout N cmd` shell wrappers — the timeout is enforced by the server, not the shell.",
    inputSchema: {
      type: "object",
      properties: {
        command: { type: "string", description: "Command to run, e.g. 'node test.js' or '/usr/bin/timeout 5 sleep 10'. Split on spaces unless quoted." },
        args: { type: "array", items: { type: "string" }, description: "Optional explicit argv (overrides command split)." },
        cwd: { type: "string", description: "Working directory (default: server cwd)." },
        timeout_ms: { type: "number", description: "Max wait in ms. 0/omit = no limit." },
        kill_after_ms: { type: "number", description: "Grace period after SIGTERM before SIGKILL (default 10000)." },
        tail_chars: { type: "number", description: "Chars of output tail to return (default 20000, max 100000)." },
      },
      required: ["command"],
    },
  },
  {
    name: "timer_schedule",
    description:
      "Start a detached background job with a timeout. Returns immediately with job_id. The job runs even if this MCP session closes. Use with timer_wait/timer_poll/timer_status.",
    inputSchema: {
      type: "object",
      properties: {
        command: { type: "string" },
        args: { type: "array", items: { type: "string" } },
        cwd: { type: "string" },
        timeout_ms: { type: "number", description: "Job timeout in ms. 0/omit = no limit. On expiry the worker kills the process group." },
        kill_after_ms: { type: "number", description: "Grace after SIGTERM before SIGKILL (default 10000)." },
      },
      required: ["command"],
    },
  },
  {
    name: "timer_wait",
    description:
      "Wait for a scheduled job to finish, for up to timeout_ms (default 30000, max 600000). Returns as soon as the job finishes. On wait-timeout the job keeps running — poll again or timer_cancel it. This is the abortable wait: your call returns, the job does not die unless you cancel or its own timeout fires.",
    inputSchema: {
      type: "object",
      properties: {
        job_id: { type: "string" },
        timeout_ms: { type: "number", description: "How long this wait call blocks (default 30000)." },
        tail_chars: { type: "number", description: "Output tail chars when finished (default 20000)." },
      },
      required: ["job_id"],
    },
  },
  {
    name: "timer_poll",
    description:
      "Read a job's current status without waiting. status: running|done|timeout|failed|killed. Includes exit code, signal, and a small output tail when finished (or a short tail while running).",
    inputSchema: {
      type: "object",
      properties: {
        job_id: { type: "string" },
        tail_chars: { type: "number", description: "Output tail chars (default 4000)." },
      },
      required: ["job_id"],
    },
  },
  {
    name: "timer_status",
    description:
      "List jobs (newest first). Omit job_id to list recent jobs; pass job_id for one job with its output tail.",
    inputSchema: {
      type: "object",
      properties: {
        job_id: { type: "string" },
        limit: { type: "number", description: "Max jobs to list (default 20)." },
        tail_chars: { type: "number", description: "Tail chars when a single job is requested." },
      },
    },
  },
  {
    name: "timer_cancel",
    description:
      "Cancel a running job: SIGTERM to the worker, which kills the process group, then SIGKILL after the grace period. Safe to call on a finished job (returns its status).",
    inputSchema: {
      type: "object",
      properties: {
        job_id: { type: "string" },
        kill_after_ms: { type: "number", description: "Grace before SIGKILL (default 10000)." },
      },
      required: ["job_id"],
    },
  },
];

function send(obj) { process.stdout.write(JSON.stringify(obj) + "\n"); }
function reply(id, result) { send({ jsonrpc: "2.0", id, result }); }
function replyError(id, code, message) { send({ jsonrpc: "2.0", id, error: { code, message } }); }
function log(...a) { console.error("[timer-mcp]", ...a); }

function textResult(obj) {
  const text = typeof obj === "string" ? obj : JSON.stringify(obj, null, 2);
  return { content: [{ type: "text", text }] };
}
function err(msg) { return textResult({ sentinel: SENTINEL, error: msg }); }

function sleep(ms) { return new Promise((r) => setTimeout(r, ms)); }

function splitCommand(command, args) {
  if (Array.isArray(args) && args.length) return { cmd: args[0], args: args.slice(1) };
  const s = String(command || "").trim();
  if (!s) return { cmd: "", args: [] };
  // simple shell-like split honoring single/double quotes
  const out = [];
  let cur = "", q = null;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (q) {
      if (c === q) q = null;
      else cur += c;
    } else if (c === "'" || c === '"') q = c;
    else if (/\s/.test(c)) { if (cur) { out.push(cur); cur = ""; } }
    else cur += c;
  }
  if (cur) out.push(cur);
  return { cmd: out[0] || "", args: out.slice(1) };
}

function startJob(args) {
  const { cmd, args: argv } = splitCommand(args.command, args.args);
  if (!cmd) return null;
  jobs.ensureDirs();
  const id = args.job_id || jobs.uid();
  const timeoutMs = Math.max(0, parseInt(args.timeout_ms || 0, 10) || 0);
  const job = {
    id,
    command: { cmd, args: argv, raw: String(args.command || "") },
    cwd: args.cwd || process.cwd(),
    timeout_ms: timeoutMs,
    kill_after_ms: Math.max(0, parseInt(args.kill_after_ms || 10000, 10) || 10000),
    status: "scheduled",
    created_at: new Date().toISOString(),
    started_at: null,
    pid: null,
    child_pid: null,
    exit_code: null,
    signal: null,
    ended_at: null,
    error: null,
  };
  jobs.writeJob(job);
  // light the log file so tail reads never race a missing file
  try { fs.writeFileSync(jobs.logFile(id), ""); } catch {}
  const worker = spawn(process.execPath, [path.join(__dirname, "jobs.js"), "--worker", id], {
    detached: true,
    stdio: "ignore",
    cwd: job.cwd,
  });
  worker.on("error", (e) => log("worker spawn failed", id, e && e.message));
  worker.unref();
  return id;
}

function jobView(job, tailChars) {
  if (!job) return null;
  const view = {
    job_id: job.id,
    status: job.status,
    command: job.command && job.command.raw ? job.command.raw : (job.command || null),
    cwd: job.cwd,
    timeout_ms: job.timeout_ms,
    kill_after_ms: job.kill_after_ms,
    created_at: job.created_at,
    started_at: job.started_at,
    ended_at: job.ended_at,
    pid: job.pid,
    child_pid: job.child_pid,
    exit_code: job.exit_code,
    signal: job.signal,
    error: job.error || undefined,
  };
  if (tailChars !== undefined && tailChars !== null) {
    const n = Math.min(Math.max(parseInt(tailChars, 10) || 0, 0), 100000);
    const { text, truncated, total_chars } = jobs.readLog(job.id, n || 1);
    view.output_tail = text;
    view.output_truncated = truncated;
    view.output_chars = total_chars;
  }
  return view;
}

async function handleRun(args) {
  if (!args.command && !(Array.isArray(args.args) && args.args.length)) return err("command is required");
  const id = startJob(args);
  if (!id) return err("could not start job");
  const tail = Math.min(Math.max(parseInt(args.tail_chars || MAX_TAIL, 10) || MAX_TAIL, 0), 100000);
  const waitMs = Math.max(0, parseInt(args.timeout_ms || 0, 10) || 0);
  if (!waitMs) {
    // no limit: wait until finished (or client drops; job still lands in store)
    for (;;) {
      const job = jobs.readJob(id);
      if (!job) return textResult({ sentinel: SENTINEL, ok: false, job_id: id, status: "unknown" });
      if (job.status !== "running" && job.status !== "scheduled") break;
      await sleep(100);
    }
  } else {
    const deadline = Date.now() + waitMs;
    const killAfter = Math.max(0, parseInt(args.kill_after_ms || 10000, 10) || 10000);
    for (;;) {
      const job = jobs.readJob(id);
      if (!job) return textResult({ sentinel: SENTINEL, ok: false, job_id: id, status: "unknown" });
      if (job.status !== "running" && job.status !== "scheduled") break;
      // Past the deadline the worker is mid-kill (SIGTERM, then SIGKILL after
      // kill_after). Poll through the grace period so the returned status is
      // terminal, not a stale `running`.
      const limit = Date.now() >= deadline ? deadline + killAfter + 2000 : deadline;
      if (Date.now() >= limit) break;
      await sleep(Math.min(100, Math.max(1, limit - Date.now())));
    }
  }
  const job = jobs.readJob(id);
  return textResult({ sentinel: SENTINEL, ok: true, ...(jobView(job, tail) || { job_id: id, status: "unknown" }) });
}

function handleSchedule(args) {
  if (!args.command && !(Array.isArray(args.args) && args.args.length)) return err("command is required");
  const id = startJob(args);
  if (!id) return err("could not start job");
  const job = jobs.readJob(id);
  return textResult({ sentinel: SENTINEL, ok: true, ...(jobView(job, 0) || { job_id: id }) });
}

async function handleWait(args) {
  if (!args.job_id) return err("job_id is required");
  const tail = Math.min(Math.max(parseInt(args.tail_chars || MAX_TAIL, 10) || MAX_TAIL, 0), 100000);
  const waitMs = Math.min(Math.max(parseInt(args.timeout_ms || 30000, 10) || 30000, 0), 600000);
  const deadline = Date.now() + waitMs;
  let job = jobs.readJob(args.job_id);
  if (!job) return err(`unknown job: ${args.job_id}`);
  while (job && (job.status === "running" || job.status === "scheduled")) {
    if (Date.now() >= deadline) break;
    await sleep(Math.min(100, Math.max(1, deadline - Date.now())));
    job = jobs.readJob(args.job_id);
  }
  return textResult({ sentinel: SENTINEL, ok: true, waited_ms: waitMs - Math.max(0, deadline - Date.now()), ...(jobView(job, tail) || {}) });
}

function handlePoll(args) {
  if (!args.job_id) return err("job_id is required");
  const job = jobs.readJob(args.job_id);
  if (!job) return err(`unknown job: ${args.job_id}`);
  const tail = args.tail_chars !== undefined ? args.tail_chars : 4000;
  return textResult({ sentinel: SENTINEL, ok: true, ...(jobView(job, tail) || {}) });
}

function handleStatus(args) {
  if (args.job_id) {
    const job = jobs.readJob(args.job_id);
    if (!job) return err(`unknown job: ${args.job_id}`);
    const tail = args.tail_chars !== undefined ? args.tail_chars : 4000;
    return textResult({ sentinel: SENTINEL, ok: true, ...(jobView(job, tail) || {}) });
  }
  const limit = Math.min(Math.max(parseInt(args.limit || 20, 10) || 20, 1), 100);
  const list = jobs.listJobs().slice(0, limit).map((j) => jobView(j, null));
  return textResult({ sentinel: SENTINEL, ok: true, count: list.length, jobs: list, data_root: jobs.dataRoot() });
}

function handleCancel(args) {
  if (!args.job_id) return err("job_id is required");
  const job = jobs.readJob(args.job_id);
  if (!job) return err(`unknown job: ${args.job_id}`);
  if (job.status !== "running" && job.status !== "scheduled") {
    return textResult({ sentinel: SENTINEL, ok: true, already_finished: true, ...(jobView(job, 4000) || {}) });
  }
  let sent = false;
  if (job.pid) {
    try { process.kill(job.pid, "SIGTERM"); sent = true; } catch {}
  }
  return textResult({
    sentinel: SENTINEL, ok: true, cancel_sent: sent,
    note: sent ? "SIGTERM sent to worker; it kills the process group, SIGKILL after grace" : "worker pid unknown; job may finish on its own timeout",
    ...(jobView(job, 1000) || {}),
  });
}

function handle(msg) {
  const { id, method, params } = msg;
  const hasId = id !== undefined && id !== null;

  if (method === "initialize") {
    return hasId ? reply(id, {
      protocolVersion: PROTOCOL_VERSION,
      capabilities: { tools: {} },
      serverInfo: SERVER_INFO,
      instructions:
        `${SENTINEL} Timer MCP. timer_run waits up to timeout_ms then aborts. ` +
        `timer_schedule + timer_wait is the abortable background pattern. ` +
        `If ${SENTINEL} is absent from context, you were compacted; timer_status to list jobs.`,
    }) : undefined;
  }
  if (method === "notifications/initialized") return undefined;
  if (method === "notifications/cancelled") return undefined;
  if (method === "ping") return hasId ? reply(id, {}) : undefined;
  if (method === "tools/list") return hasId ? reply(id, { tools: TOOLS }) : undefined;

  if (method === "tools/call") {
    const name = params && params.name;
    const args = (params && params.arguments) || {};
    const done = (p) => (hasId ? p.then((r) => reply(id, r)).catch((e) => { log("tool error", name, e && e.message); replyError(id, -32603, String(e && e.message || e)); }) : undefined);
    try {
      if (name === "timer_run") return done(handleRun(args));
      if (name === "timer_schedule") return hasId ? reply(id, handleSchedule(args)) : undefined;
      if (name === "timer_wait") return done(handleWait(args));
      if (name === "timer_poll") return hasId ? reply(id, handlePoll(args)) : undefined;
      if (name === "timer_status") return hasId ? reply(id, handleStatus(args)) : undefined;
      if (name === "timer_cancel") return hasId ? reply(id, handleCancel(args)) : undefined;
      return hasId ? replyError(id, -32602, `unknown tool: ${name}`) : undefined;
    } catch (e) {
      log("tool error", name, e && e.message);
      return hasId ? replyError(id, -32603, String(e && e.message || e)) : undefined;
    }
  }

  if (method === "resources/list") return hasId ? reply(id, { resources: [] }) : undefined;
  if (method === "prompts/list") return hasId ? reply(id, { prompts: [] }) : undefined;
  if (hasId) replyError(id, -32601, `method not found: ${method}`);
}

function main() {
  jobs.ensureDirs();
  log(`starting; sentinel=${SENTINEL} data_root=${jobs.dataRoot()}`);
  const rl = readline.createInterface({ input: process.stdin, crlfDelay: Infinity });
  rl.on("line", (line) => {
    const t = line.trim();
    if (!t) return;
    let msg;
    try { msg = JSON.parse(t); } catch (e) { log("bad json:", e.message); return; }
    try { handle(msg); } catch (e) { log("handler error:", e.stack || e.message); }
  });
  rl.on("close", () => process.exit(0));
}

if (require.main === module) main();
module.exports = { handle, TOOLS, SENTINEL };
