#!/usr/bin/env node
// test-client.js — black-box functional test of timer server.js over stdio.
// Uses a temp TIMER_ROOT so real job data is never touched.
// Cases: quick command, timeout+kill, schedule+wait, poll, cancel, status list.
// Exit 0 = pass, 1 = fail.

const { spawn } = require("child_process");
const path = require("path");
const fs = require("fs");
const os = require("os");
const readline = require("readline");

const SERVER = path.join(__dirname, "server.js");
const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), "timer-test-"));
let nextId = 1;
const pending = new Map();

function start() {
  const env = { ...process.env, TIMER_ROOT: tmpRoot };
  const child = spawn(process.execPath, [SERVER], { stdio: ["pipe", "pipe", "pipe"], env });
  child.stderr.on("data", (d) => process.stderr.write(`[server] ${d}`));
  const rl = readline.createInterface({ input: child.stdout, crlfDelay: Infinity });
  rl.on("line", (line) => {
    const t = line.trim();
    if (!t) return;
    let msg; try { msg = JSON.parse(t); } catch { return; }
    if (msg.id !== undefined && pending.has(msg.id)) {
      const { resolve, reject } = pending.get(msg.id);
      pending.delete(msg.id);
      msg.error ? reject(new Error(JSON.stringify(msg.error))) : resolve(msg.result);
    }
  });
  return child;
}
function send(child, msg) { child.stdin.write(JSON.stringify(msg) + "\n"); }
function request(child, method, params, timeoutMs = 30000) {
  const id = nextId++;
  return new Promise((resolve, reject) => {
    pending.set(id, { resolve, reject });
    send(child, { jsonrpc: "2.0", id, method, params });
    setTimeout(() => { if (pending.has(id)) { pending.delete(id); reject(new Error(`timeout ${method} (${timeoutMs}ms)`)); } }, timeoutMs);
  });
}
function notify(child, method, params) { send(child, { jsonrpc: "2.0", method, params }); }
function assert(cond, msg) { if (!cond) throw new Error("ASSERT: " + msg); }
function call(child, name, args, ms) {
  return request(child, "tools/call", { name, arguments: args }, ms).then((r) => JSON.parse(r.content[0].text));
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function main() {
  const child = start();
  try {
    const init = await request(child, "initialize", { protocolVersion: "2024-11-05", capabilities: {}, clientInfo: { name: "test", version: "0" } });
    assert(init.serverInfo.name === "timer", "server name");
    assert(String(init.instructions).includes("TIMER-MCP-v1"), "sentinel");
    notify(child, "notifications/initialized", {});
    console.log("ok initialize");

    const tools = await request(child, "tools/list", {});
    const names = tools.tools.map((t) => t.name).sort();
    assert(names.join(",") === "timer_cancel,timer_poll,timer_run,timer_schedule,timer_status,timer_wait", "tools: " + names.join(","));
    console.log("ok tools/list");

    // 1) quick command via timer_run
    let t0 = Date.now();
    let r = await call(child, "timer_run", { command: "node -e \"console.log('hello-timer')\"", timeout_ms: 5000 });
    assert(Date.now() - t0 < 5000, "quick run fast");
    assert(r.status === "done", "quick done: " + r.status);
    assert(r.exit_code === 0, "quick exit 0");
    assert(String(r.output_tail).includes("hello-timer"), "quick output");
    console.log("ok timer_run quick");

    // 2) timeout aborts a sleeper
    t0 = Date.now();
    r = await call(child, "timer_run", { command: "node -e \"setTimeout(()=>console.log('should-not-see'),8000); console.log('started')\"", timeout_ms: 800, kill_after_ms: 500 }, 15000);
    const dt = Date.now() - t0;
    assert(dt < 6000, "timeout returned promptly: " + dt + "ms");
    assert(r.status === "timeout" || r.status === "killed", "timeout status: " + r.status);
    assert(!String(r.output_tail).includes("should-not-see"), "sleeper was killed");
    const timedOutJob = r.job_id;
    console.log(`ok timer_run timeout (${dt}ms, status=${r.status})`);

    // the killed job is readable later
    r = await call(child, "timer_status", { job_id: timedOutJob });
    assert(r.job_id === timedOutJob, "status by id");
    console.log("ok timer_status by id");

    // 3) schedule + wait
    r = await call(child, "timer_schedule", { command: "node -e \"setTimeout(()=>console.log('bg-done'),600)\"", timeout_ms: 10000 });
    assert(r.ok === true && r.job_id, "schedule");
    const bgId = r.job_id;
    r = await call(child, "timer_wait", { job_id: bgId, timeout_ms: 5000 });
    assert(r.status === "done", "bg done: " + r.status);
    assert(String(r.output_tail).includes("bg-done"), "bg output");
    console.log("ok schedule+wait");

    // 4) wait that times out (job keeps running), then cancel
    r = await call(child, "timer_schedule", { command: "node -e \"setTimeout(()=>console.log('never'),60000)\"", timeout_ms: 60000, kill_after_ms: 500 });
    const longId = r.job_id;
    t0 = Date.now();
    r = await call(child, "timer_wait", { job_id: longId, timeout_ms: 400 });
    assert(Date.now() - t0 < 3000, "wait returned on its own timeout");
    assert(r.status === "running", "still running after wait timeout: " + r.status);
    r = await call(child, "timer_poll", { job_id: longId });
    assert(r.status === "running", "poll running");
    r = await call(child, "timer_cancel", { job_id: longId, kill_after_ms: 500 });
    assert(r.ok === true, "cancel sent");
    await sleep(1500);
    r = await call(child, "timer_poll", { job_id: longId });
    assert(r.status === "killed" || r.status === "failed" || r.status === "timeout", "cancelled job ended: " + r.status);
    console.log("ok wait-timeout + poll + cancel");

    // 5) shell-free args form + failing exit code
    r = await call(child, "timer_run", { args: ["node", "-e", "process.exit(3)"], timeout_ms: 5000 });
    assert(r.status === "failed" && r.exit_code === 3, "exit 3: " + r.status + "/" + r.exit_code);
    console.log("ok args + exit code");

    // 6) status list
    r = await call(child, "timer_status", { limit: 20 });
    assert(r.count >= 5, "list count " + r.count);
    console.log("ok status list (" + r.count + ")");

    // 7) on-disk proof
    assert(fs.readdirSync(path.join(tmpRoot, "jobs")).length >= 5, "job files on disk");
    const sample = path.join(tmpRoot, "jobs", bgId + ".json");
    const doc = JSON.parse(fs.readFileSync(sample, "utf8"));
    assert(doc.status === "done", "sample job done");
    console.log("ok on-disk jobs");

    console.log("\nALL PASS  (test data root: " + tmpRoot + ")");
    child.kill();
    await sleep(200);
    fs.rmSync(tmpRoot, { recursive: true, force: true });
    process.exit(0);
  } catch (e) {
    console.error("FAIL:", e.message);
    child.kill();
    console.error("kept test data at", tmpRoot);
    process.exit(1);
  }
}
main();
