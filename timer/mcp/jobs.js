#!/usr/bin/env node
// jobs.js — job store + detached worker for the timer MCP. No dependencies.
//
// A job is a JSON file under TIMER_ROOT (default ~/Code/.timer):
//   jobs/<id>.json   metadata + status
//   logs/<id>.log    stdout+stderr of the command (truncated on read)
// Metadata fields: id, command, cwd, timeout_ms, kill_after_ms,
//   started_at, pid, status (running|done|timeout|failed|killed),
//   exit_code, signal, ended_at, error, output (small tail, kept in file)
//
// The worker is this same file run as a child process (detached), so the
// command keeps running even though MCP calls come and go. The server never
// kills on its own; job files are updated at start and at end only.

const fs = require("fs");
const path = require("path");
const os = require("os");
const { spawn } = require("child_process");

function dataRoot() {
  if (process.env.TIMER_ROOT) return path.resolve(process.env.TIMER_ROOT);
  return path.join(os.homedir(), "Code", ".timer");
}
function jobsDir() { return path.join(dataRoot(), "jobs"); }
function logsDir() { return path.join(dataRoot(), "logs"); }
function jobFile(id) { return path.join(jobsDir(), `${id}.json`); }
function logFile(id) { return path.join(logsDir(), `${id}.log`); }

function uid() {
  return `job_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}
function ensureDirs() {
  fs.mkdirSync(jobsDir(), { recursive: true });
  fs.mkdirSync(logsDir(), { recursive: true });
}
function readJob(id) {
  try { return JSON.parse(fs.readFileSync(jobFile(id), "utf8")); } catch { return null; }
}
function writeJob(job) {
  ensureDirs();
  const f = jobFile(job.id);
  const tmp = f + ".tmp." + process.pid;
  fs.writeFileSync(tmp, JSON.stringify(job, null, 2) + "\n");
  fs.renameSync(tmp, f);
}
function listJobs() {
  try {
    return fs.readdirSync(jobsDir())
      .filter((n) => n.endsWith(".json"))
      .map((n) => readJob(n.slice(0, -5)))
      .filter(Boolean)
      .sort((a, b) => String(b.started_at).localeCompare(String(a.started_at)));
  } catch { return []; }
}
function readLog(id, maxChars = 20000) {
  try {
    const text = fs.readFileSync(logFile(id), "utf8");
    if (text.length <= maxChars) return { text, truncated: false, total_chars: text.length };
    return { text: text.slice(-maxChars), truncated: true, total_chars: text.length };
  } catch { return { text: "", truncated: false, total_chars: 0 }; }
}
function tailOf(id, maxChars = 4000) {
  const { text } = readLog(id, maxChars);
  return text;
}

// --- worker (runs as detached child: `node jobs.js --worker <id>`) ---------
function worker(id) {
  const job = readJob(id);
  if (!job) { console.error(`[timer-worker] no such job ${id}`); process.exit(1); }

  job.status = "running";
  job.started_at = job.started_at || new Date().toISOString();
  writeJob(job);

  const timeoutMs = Math.max(0, parseInt(job.timeout_ms || 0, 10) || 0);
  const killAfterMs = Math.max(0, parseInt(job.kill_after_ms || 10000, 10) || 10000);
  const groupKill = process.platform !== "win32";

  let child;
  try {
    child = spawn(job.command.cmd, job.command.args || [], {
      cwd: job.cwd || process.cwd(),
      env: { ...process.env, TIMER_JOB_ID: id },
      shell: false,
      detached: groupKill,
      stdio: ["ignore", "pipe", "pipe"],
    });
  } catch (e) {
    job.status = "failed";
    job.error = String(e && e.message || e);
    job.ended_at = new Date().toISOString();
    writeJob(job);
    process.exit(0);
  }

  // job.pid is the worker's own pid (for cancel fallback), not the child's.
  job.pid = process.pid;
  writeJob(job);

  const out = fs.createWriteStream(logFile(id), { flags: "w" });
  child.stdout.on("data", (d) => out.write(d));
  child.stderr.on("data", (d) => out.write(d));

  let timedOut = false;
  let killTimer = null;
  let hardTimer = null;
  let finished = false;

  function signal(sig) {
    try {
      if (groupKill && child.pid) process.kill(-child.pid, sig);
      else child.kill(sig);
    } catch { try { child.kill(sig); } catch {} }
  }

  if (timeoutMs > 0) {
    killTimer = setTimeout(() => {
      timedOut = true;
      signal("SIGTERM");
      hardTimer = setTimeout(() => signal("SIGKILL"), killAfterMs);
      hardTimer.unref();
    }, timeoutMs);
    // do not keep worker alive only for the timer
    killTimer.unref();
  }

  function finish(code, sig) {
    if (finished) return;
    finished = true;
    if (killTimer) clearTimeout(killTimer);
    if (hardTimer) clearTimeout(hardTimer);
    out.end();
    // close may be async; small delay then write final status
    setTimeout(() => {
      try {
        const cur = readJob(id) || job;
        cur.child_pid = child.pid || null;
        cur.exit_code = typeof code === "number" ? code : null;
        cur.signal = sig || null;
        cur.ended_at = new Date().toISOString();
        cur.status = timedOut ? "timeout" : (code === 0 ? "done" : "failed");
        cur.output_tail = tailOf(id, 4000);
        writeJob(cur);
      } catch (e) { console.error("[timer-worker] finish:", e && e.message); }
    }, 50);
  }

  child.on("error", (e) => {
    job.error = String(e && e.message || e);
    finish(null, null);
  });
  child.on("close", (code, sig) => finish(code, sig));

  let cancelled = false;
  process.on("SIGTERM", () => {
    if (cancelled) return;
    cancelled = true;
    try {
      const cur = readJob(id) || job;
      cur.status = "killed";
      writeJob(cur);
    } catch {}
    signal("SIGTERM");
    setTimeout(() => signal("SIGKILL"), killAfterMs);
  });
  process.on("SIGINT", () => { cancelled = true; signal("SIGTERM"); });
}

if (require.main === module && process.argv[2] === "--worker") {
  worker(process.argv[3]);
}

module.exports = {
  dataRoot, jobsDir, logsDir, jobFile, logFile,
  uid, ensureDirs, readJob, writeJob, listJobs, readLog, tailOf,
};
