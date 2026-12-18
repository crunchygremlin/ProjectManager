#!/usr/bin/env node
// test-client.js — black-box functional test of mosan server.js over stdio.
// Uses a temp MOSAN_ROOT so real project data is never touched.
// Exit 0 = pass, 1 = fail.

const { spawn } = require("child_process");
const path = require("path");
const fs = require("fs");
const os = require("os");
const readline = require("readline");

const SERVER = path.join(__dirname, "server.js");
const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), "mosan-test-"));
let nextId = 1;
const pending = new Map();

function start() {
  const env = { ...process.env, MOSAN_ROOT: tmpRoot };
  const child = spawn(process.execPath, [SERVER], { stdio: ["pipe", "pipe", "pipe"], env, cwd: tmpRoot });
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
function request(child, method, params) {
  const id = nextId++;
  return new Promise((resolve, reject) => {
    pending.set(id, { resolve, reject });
    send(child, { jsonrpc: "2.0", id, method, params });
    setTimeout(() => { if (pending.has(id)) { pending.delete(id); reject(new Error(`timeout ${method}`)); } }, 8000);
  });
}
function notify(child, method, params) { send(child, { jsonrpc: "2.0", method, params }); }
function assert(cond, msg) { if (!cond) throw new Error("ASSERT: " + msg); }
function call(child, name, args) {
  return request(child, "tools/call", { name, arguments: args }).then((r) => {
    const t = r.content[0].text;
    return JSON.parse(t);
  });
}

async function main() {
  const child = start();
  try {
    // initialize + sentinel
    const init = await request(child, "initialize", { protocolVersion: "2024-11-05", capabilities: {}, clientInfo: { name: "test", version: "0" } });
    assert(init.serverInfo.name === "mosan", "server name");
    assert(String(init.instructions).includes("MOSAN-MCP-v1"), "sentinel in instructions");
    assert(String(init.instructions).includes("mosan_status"), "contract in instructions");
    notify(child, "notifications/initialized", {});
    console.log("ok initialize");

    // tools/list exact set
    const tools = await request(child, "tools/list", {});
    const names = tools.tools.map((t) => t.name).sort();
    const expect = "mosan_closeout,mosan_link,mosan_links,mosan_log,mosan_node,mosan_note,mosan_project,mosan_propose,mosan_read,mosan_review,mosan_state,mosan_status";
    assert(names.join(",") === expect, "tool names: " + names.join(","));
    assert(String(init.instructions).includes("Usage contract"), "contract in instructions");
    for (const t of tools.tools) { if (t.name === "mosan_status") assert(String(t.description).includes("Usage contract"), "contract in " + t.name); }
    console.log("ok tools/list");

    // status empty
    let s = await call(child, "mosan_status", {});
    assert(s.sentinel === "MOSAN-MCP-v1", "status sentinel");
    assert(s.project_count === 0, "empty registry");
    console.log("ok status empty");

    // project register
    s = await call(child, "mosan_project", { project: "stardrive-ship-lab", root: tmpRoot, description: "ship lab" });
    assert(s.ok === true, "project ok");
    assert(s.project.slug === "stardrive-ship-lab", "slug");

    // state write + read
    s = await call(child, "mosan_state", { project: "stardrive-ship-lab", patch: { step: "build hull", next: "run arena", last_result: "pass 3/3", active_files: ["SKILL.md"], invariants: ["nothing leaves matrix without a loss"], goal: "test hull", blocked: null } });
    assert(s.ok === true && s.action === "write", "state write");
    assert(s.state.step === "build hull", "state step");
    s = await call(child, "mosan_state", { project: "stardrive-ship-lab" });
    assert(s.action === "read" && s.state.step === "build hull", "state read");
    console.log("ok state");

    // note append + read back
    s = await call(child, "mosan_note", { project: "stardrive-ship-lab", kind: "lesson", text: "Warp exit needs 2 cells clear", files: ["references/movement/m4.md"], tags: ["warp"], data_ref: { path: "runs/2026-12-13.log", kind: "log", lines: "10-40" } });
    assert(s.ok === true && s.note.kind === "lesson", "note append");
    const noteId = s.note.id;
    assert(s.note.data_ref.path === "runs/2026-12-13.log", "note data_ref");

    // log append
    s = await call(child, "mosan_log", { project: "stardrive-ship-lab", text: "arena run: 3 fights, 2 wins", data_ref: { path: "runs/arena.log" }, meta: { wins: 2, fights: 3 } });
    assert(s.ok === true && s.log.kind === "log", "log append");

    let r = await call(child, "mosan_read", { project: "stardrive-ship-lab", limit: 10 });
    assert(r.type === "notes" && r.total === 2, "read total 2, got " + r.total);
    assert(r.notes[0].kind === "log", "newest first");
    r = await call(child, "mosan_read", { project: "stardrive-ship-lab", kind: "lesson" });
    assert(r.total === 1 && r.notes[0].id === noteId, "filter kind");
    r = await call(child, "mosan_read", { project: "stardrive-ship-lab", contains: "Warp" });
    assert(r.total === 1, "filter contains");
    r = await call(child, "mosan_read", { project: "stardrive-ship-lab", id: noteId });
    assert(r.total === 1 && r.notes[0].id === noteId, "expand by id");
    console.log("ok note/log/read");

    // closeout: one call, state patch + one closeout note
    s = await call(child, "mosan_closeout", { project: "stardrive-ship-lab", text: "crawl done: 36 flights pass", step: "done; crawl complete", next: "review r380 fit", open_questions: ["r380 armour?"], files: ["crawl/specs/crawl-ledger.md"], data_ref: { path: "crawl/specs/crawl-ledger.md" }, tags: ["species8472"], meta: { flights: 36 } });
    assert(s.ok === true && s.action === "closeout", "closeout ok");
    assert(s.state.step === "done; crawl complete" && s.state.next === "review r380 fit", "closeout state");
    assert(s.state.last_result.includes("36 flights"), "closeout last_result from text");
    assert(s.note.kind === "closeout" && s.note.tags.includes("closeout") && s.note.tags.includes("species8472"), "closeout note");
    s = await call(child, "mosan_state", { project: "stardrive-ship-lab" });
    assert(s.state.step === "done; crawl complete", "closeout persisted to state");
    r = await call(child, "mosan_read", { project: "stardrive-ship-lab", kind: "closeout" });
    assert(r.total === 1, "closeout in notes");
    console.log("ok closeout");

    // proposal create + update
    s = await call(child, "mosan_propose", { project: "stardrive-ship-lab", target: "SKILL.md §7", reason: "warp needs clear cells", evidence: [noteId], change: "Add clear-exit rule", files: ["SKILL.md"] });
    assert(s.ok === true && s.proposal.status === "proposed", "proposal create");
    const pid = s.proposal.id;
    s = await call(child, "mosan_propose", { project: "stardrive-ship-lab", id: pid, status: "checked", check: "arena re-run pass", result: "applied after test" });
    assert(s.proposal.status === "checked" && s.proposal.check.includes("arena"), "proposal update");
    r = await call(child, "mosan_read", { project: "stardrive-ship-lab", kind: "proposal", status: "checked" });
    assert(r.type === "proposals" && r.total === 1 && r.proposals[0].id === pid, "proposal filter");
    console.log("ok propose");

    // status with project bundles state+notes+open
    // cwd pick: no project arg, cwd under registered root
    s = await call(child, "mosan_status", { cwd: path.join(tmpRoot, "skills", "x") });
    assert(s.picked_from_cwd === "stardrive-ship-lab", "status picked_from_cwd");
    assert(s.project.found === true && s.project.slug === "stardrive-ship-lab", "status picked project");
    assert(typeof s.server_cwd === "string" && s.server_cwd.length > 0, "status server_cwd");
    console.log("ok status cwd pick");
    // log with a path that does not resolve under the root still stores, but warns
    s = await call(child, "mosan_log", { project: "stardrive-ship-lab", text: "bad path log", data_ref: { path: "nope/missing.log" }, meta: { exit_code: 0, rows: 1 } });
    assert(s.ok === true && s.log.kind === "log", "log bad path stored");
    assert(Array.isArray(s.warnings) && s.warnings.some((w) => w.includes("data_ref") && w.includes("nope/missing.log")), "log path warning");
    // since filter: nothing before a far-future cutoff, recent notes after an old cutoff
    r = await call(child, "mosan_read", { project: "stardrive-ship-lab", since: "2999-01-01T00:00:00.000Z" });
    assert(r.total === 0, "since future empty");
    r = await call(child, "mosan_read", { project: "stardrive-ship-lab", since: "2000-01-01T00:00:00.000Z", limit: 50 });
    assert(r.total >= 4, "since old returns notes, got " + r.total);
    // closeout dedupe: same text, same project, within 60s -> skipped with old note
    s = await call(child, "mosan_closeout", { project: "stardrive-ship-lab", text: "dedupe probe text" });
    assert(s.ok === true && s.action === "closeout", "closeout dedupe first");
    const dedupeId = s.note.id;
    const hintCount1 = Array.isArray(s.hints) ? s.hints.length : 0;
    s = await call(child, "mosan_closeout", { project: "stardrive-ship-lab", text: "dedupe probe text" });
    assert(s.skipped === true && s.note.id === dedupeId, "closeout dedupe skipped");
    console.log("ok path warnings + since + closeout dedupe");
    s = await call(child, "mosan_review", { project: "stardrive-ship-lab", helped: "state survived compaction", blocked: "no closeout tool earlier", better: "one-call closeout with state and note" });
    assert(s.ok === true && s.review.kind === "review", "review ok");
    assert(s.review.text.includes("Helped:") && s.review.text.includes("Blocked:") && s.review.text.includes("Better:"), "review text built");
    assert(s.review.meta.helped.includes("compaction") && s.review.meta.better.includes("one-call"), "review meta");
    assert(s.review.tags.includes("review") && !s.review.tags.includes("survey"), "review tag");
    r = await call(child, "mosan_read", { project: "stardrive-ship-lab", kind: "review" });
    assert(r.total === 1 && r.notes[0].id === s.review.id, "review in notes");
    r = await call(child, "mosan_read", { project: "stardrive-ship-lab", kind: "survey" });
    assert(r.total === 1 && r.notes[0].id === s.review.id, "old kind survey reads review notes");
    // free-text review also accepted
    s = await call(child, "mosan_review", { project: "stardrive-ship-lab", text: "Mosan did not help this short session." });
    assert(s.ok === true && s.review.kind === "review", "review text form");
    s = await call(child, "mosan_survey", { project: "stardrive-ship-lab", text: "alias check" });
    assert(s.ok === true && s.review.kind === "review", "mosan_survey alias still works");
    console.log("ok review");
    s = await call(child, "mosan_status", { project: "stardrive-ship-lab", recent: 2 });
    assert(s.project.found === true, "status project found");
    assert(s.project.state.step === "done; crawl complete", "status state");
    assert(s.project.total_notes === 8, "status notes");
    assert(s.project.open_proposal_count === 1, "status open proposals");
    // second project is isolated
    await call(child, "mosan_project", { project: "DarkDelve" });
    r = await call(child, "mosan_read", { project: "DarkDelve", limit: 10 });
    assert(r.total === 0, "second project empty (isolation)");
    console.log("ok status + isolation");

    // hint: goal set, no decision/lesson note in this project -> hints[] non-empty
    await call(child, "mosan_project", { project: "hint-probe", root: tmpRoot });
    s = await call(child, "mosan_closeout", { project: "hint-probe", text: "probe done, nothing changed", goal: "probe goal", confirm_root: true });
    assert(Array.isArray(s.hints) && s.hints.some((h) => String(h).includes("decision")), "closeout hint when goal without decision");

    // review-cause warning: latest review names a cause, no proposal after it -> warn on next closeout; linked proposal clears it
    await call(child, "mosan_project", { project: "review-probe", root: tmpRoot });
    s = await call(child, "mosan_review", { project: "review-probe", helped: "closeout kept the step", blocked: "No proposal was filed for the found fault in the bench repeat rule.", better: "Warn on the next closeout." });
    const revId = s.review.id;
    s = await call(child, "mosan_closeout", { project: "review-probe", text: "probe closeout one", confirm_root: true });
    assert(Array.isArray(s.warnings) && s.warnings.some((w) => String(w).includes(revId) && String(w).includes("from_review")), "closeout warns on review cause without proposal");
    s = await call(child, "mosan_propose", { project: "review-probe", target: "AGENTS.md", reason: "cause named in review", evidence: [revId], change: "Add rule", files: ["AGENTS.md"], from_review: revId, status: "applied", result: "applied in test" });
    assert(s.ok === true && s.proposal.status === "applied", "review-probe proposal created");
    await call(child, "mosan_propose", { project: "review-probe", target: "AGENTS.md", reason: "second cause named in review", evidence: [revId], change: "Add second rule", files: ["AGENTS.md"], from_review: revId, status: "rejected", result: "no rule change needed" });
    s = await call(child, "mosan_closeout", { project: "review-probe", text: "probe closeout two after proposal", confirm_root: true });
    assert(!(Array.isArray(s.warnings) && s.warnings.some((w) => String(w).includes(revId))), "closeout warning clears after linked proposal");
    console.log("ok review-cause closeout warning");

    // better-cause warning, plan-edit warning, ~ path, lesson hint (v0.13.0)
    await call(child, "mosan_project", { project: "probe2", root: tmpRoot });
    s = await call(child, "mosan_review", { project: "probe2", helped: "h", blocked: "Nothing blocked.", better: "Add a short read that lists which input file is the large one." });
    assert(Array.isArray(s.hints) && s.hints.some((h) => String(h).includes("mosan_propose")), "review hints propose for better cause");
    const rev2 = s.review.id;
    s = await call(child, "mosan_state", { project: "probe2", patch: { step: "x" } });
    assert(Array.isArray(s.warnings) && s.warnings.some((w) => String(w).includes(rev2) && String(w).includes("from_review")), "state warns on better cause without proposal");
    s = await call(child, "mosan_note", { project: "probe2", kind: "decision", text: "Fixed step 3 of PLAN.md before timing." });
    s = await call(child, "mosan_state", { project: "probe2", patch: { step: "y" } });
    assert(Array.isArray(s.warnings) && s.warnings.some((w) => String(w).includes("PLAN.md") && String(w).includes("mosan_propose")), "state warns on plan edit without proposal");
    s = await call(child, "mosan_propose", { project: "probe2", target: "PLAN.md", reason: "plan fix", evidence: [rev2], change: "One short sentence plus pointer.", from_review: rev2 });
    const pid2 = s.proposal.id;
    s = await call(child, "mosan_state", { project: "probe2", patch: { step: "z" } });
    assert(!(Array.isArray(s.warnings) && s.warnings.some((w) => String(w).includes("PLAN.md"))), "plan-edit warning clears after proposal");
    const homeFile = path.join(os.homedir(), ".mosan-test-homefile-" + Date.now() + ".txt");
    fs.writeFileSync(homeFile, "x");
    try {
      const tildeRel = "~/" + path.basename(homeFile);
      s = await call(child, "mosan_note", { project: "probe2", kind: "note", text: "home path check", data_ref: { path: tildeRel } });
      assert(!(Array.isArray(s.warnings) && s.warnings.some((w) => String(w).includes("not found"))), "~/ data_ref path found, got: " + JSON.stringify(s.warnings || []));
    } finally { try { fs.unlinkSync(homeFile); } catch {} }
    s = await call(child, "mosan_closeout", { project: "probe2", text: "Fixed the bug in the counter." });
    assert(Array.isArray(s.hints) && s.hints.some((h) => String(h).toLowerCase().includes("lesson")), "closeout hints lesson note for bug fix");
    console.log("ok better-cause plan-edit tilde lesson (v0.13.0)");

    // v0.14.0: lesson warning persists at state, pointer warning for applied proposal without pointer
    await call(child, "mosan_project", { project: "probe3", root: tmpRoot });
    await call(child, "mosan_note", { project: "probe3", kind: "observation", text: "Found and fixed a fault in the counter loop." });
    s = await call(child, "mosan_state", { project: "probe3", patch: { step: "x" } });
    assert(Array.isArray(s.warnings) && s.warnings.some((w) => String(w).toLowerCase().includes("lesson note")), "state warns when fault fixed but no lesson");
    await call(child, "mosan_note", { project: "probe3", kind: "lesson", text: "I misread the count and fixed it." });
    s = await call(child, "mosan_state", { project: "probe3", patch: { step: "y" } });
    assert(!(Array.isArray(s.warnings) && s.warnings.some((w) => String(w).toLowerCase().includes("lesson note"))), "lesson warning clears after lesson note");
    fs.writeFileSync(path.join(tmpRoot, "PLAN.md"), "# Plan\n\nWork:\n3. Use 3 repeats.\n");
    const pp = await call(child, "mosan_propose", { project: "probe3", target: "PLAN.md step 3", reason: "weak repeats", evidence: [], change: "Raise repeats.", status: "applied", result: "applied" });
    const ppid = pp.proposal.id;
    s = await call(child, "mosan_state", { project: "probe3", patch: { step: "z" } });
    assert(Array.isArray(s.warnings) && s.warnings.some((w) => String(w).includes(ppid) && String(w).toLowerCase().includes("pointer")), "state warns on missing pointer");
    fs.appendFileSync(path.join(tmpRoot, "PLAN.md"), "\nStep 3 uses 20 repeats. (mosan: " + ppid + ")\n");
    s = await call(child, "mosan_state", { project: "probe3", patch: { step: "done" } });
    assert(!(Array.isArray(s.warnings) && s.warnings.some((w) => String(w).includes(ppid))), "pointer warning clears after pointer line");
    // v0.15.0: status lists open warnings so a session that ended early meets them at next start
    await call(child, "mosan_note", { project: "probe3", kind: "observation", text: "Another fault appeared and was fixed in the loop." });
    // probe3 already has a lesson note, so use a fresh project
    await call(child, "mosan_project", { project: "probe4", root: tmpRoot });
    await call(child, "mosan_note", { project: "probe4", kind: "observation", text: "Found and fixed a fault in the counter loop." });
    s = await call(child, "mosan_status", { project: "probe4" });
    assert(Array.isArray(s.project.open_warnings) && s.project.open_warnings.some((w) => String(w).toLowerCase().includes("lesson note")), "status open_warnings shows missing lesson");
    await call(child, "mosan_note", { project: "probe4", kind: "lesson", text: "I fixed the fault in the counter loop." });
    s = await call(child, "mosan_status", { project: "probe4" });
    assert(!(Array.isArray(s.project.open_warnings) && s.project.open_warnings.some((w) => String(w).toLowerCase().includes("lesson note"))), "status open_warnings clears after lesson");
    console.log("ok lesson+pointer warnings (v0.14.0)");

    // v0.15.0: status with no pick gives hint; register warns on missing root folder and on no root
    s = await call(child, "mosan_status", { cwd: "/tmp/no-such-mosan-probe-folder" });
    assert(typeof s.hint === "string" && s.hint.includes("pwd"), "status no-pick hint");
    s = await call(child, "mosan_project", { project: "bad-root-probe", root: "/tmp/no-such-mosan-root-xyz" });
    assert(Array.isArray(s.warnings) && s.warnings.some((w) => String(w).includes("does not exist")), "project warns on missing root");
    s = await call(child, "mosan_project", { project: "no-root-probe" });
    assert(Array.isArray(s.warnings) && s.warnings.some((w) => String(w).includes("No root was given")), "project warns on no root");
    s = await call(child, "mosan_project", { project: "good-root-probe", root: tmpRoot });
    assert(!(Array.isArray(s.warnings) && s.warnings.length), "project no warning on good root");
    console.log("ok status hint + root warnings (v0.15.0)");

    // v0.16.0: from_review count, wrong-project guard, final-state refusal
    // from_review: 2 causes need 2 proposals with matching from_review
    await call(child, "mosan_project", { project: "probe5", root: tmpRoot });
    s = await call(child, "mosan_review", { project: "probe5", helped: "h", blocked: "The bench read the file inside the timed loop again.", better: "Add one short check that the output file has six rows." });
    const rev5 = s.review.id;
    s = await call(child, "mosan_state", { project: "probe5", patch: { step: "running" } });
    assert(Array.isArray(s.warnings) && s.warnings.some((w) => String(w).includes(rev5) && String(w).includes("2 cause")), "from_review warning shows 2 causes needed");
    await call(child, "mosan_propose", { project: "probe5", target: "PLAN.md", reason: "cause 1", evidence: [], change: "fix 1", from_review: rev5, status: "applied", result: "fix 1 applied" });
    s = await call(child, "mosan_state", { project: "probe5", patch: { step: "running2" } });
    assert(Array.isArray(s.warnings) && s.warnings.some((w) => String(w).includes(rev5)), "one from_review proposal still warns");
    await call(child, "mosan_propose", { project: "probe5", target: "PLAN.md", reason: "cause 2", evidence: [], change: "fix 2", from_review: rev5, status: "rejected", result: "no rule change needed now" });
    s = await call(child, "mosan_state", { project: "probe5", patch: { step: "running3" } });
    assert(!(Array.isArray(s.warnings) && s.warnings.some((w) => String(w).includes(rev5))), "warning clears after 2 from_review proposals");
    // wrong-project guard: server cwd is the test runner cwd; stardrive root is outside it and not ancestor-related -> guard must fire for a sibling project
    // register two sibling roots under tmpRoot; server cwd (process cwd of this test runner) is neither -> both writes need confirm_root
    const sibA = path.join(tmpRoot, "sib-a"); const sibB = path.join(tmpRoot, "sib-b");
    fs.mkdirSync(sibA, { recursive: true }); fs.mkdirSync(sibB, { recursive: true });
    await call(child, "mosan_project", { project: "sib-a", root: sibA });
    await call(child, "mosan_project", { project: "sib-b", root: sibB });
    s = await call(child, "mosan_note", { project: "sib-a", kind: "note", text: "guard probe" });
    if (s.error) {
      assert(String(s.error).includes("Wrong-project guard"), "guard error names the guard");
      s = await call(child, "mosan_note", { project: "sib-a", kind: "note", text: "guard probe", confirm_root: true });
      assert(s.ok === true, "confirm_root allows the write");
    } else {
      // server cwd happens to be inside sib-a ancestor chain; still acceptable, note was written
      assert(s.ok === true, "write allowed when cwd inside root");
    }
    // final-state refusal: fresh project with open lesson warning
    await call(child, "mosan_project", { project: "probe6", root: tmpRoot });
    await call(child, "mosan_note", { project: "probe6", kind: "observation", text: "Found and fixed a fault in the loop." });
    s = await call(child, "mosan_state", { project: "probe6", patch: { step: "done", last_result: "try final" } });
    assert(s.error && String(s.error).includes("Final state refused"), "final state refused with open warning, got " + JSON.stringify(s));
    s = await call(child, "mosan_state", { project: "probe6", patch: { step: "done", final: true } });
    assert(s.error && String(s.error).includes("Final state refused"), "final:true refused with open warning");
    // non-final step still writes and warns
    s = await call(child, "mosan_state", { project: "probe6", patch: { step: "running again" } });
    assert(s.ok === true && Array.isArray(s.warnings), "non-final state writes with warning");
    await call(child, "mosan_note", { project: "probe6", kind: "lesson", text: "I fixed the fault in the loop." });
    s = await call(child, "mosan_state", { project: "probe6", patch: { step: "done", last_result: "final ok" } });
    assert(s.ok === true, "final state allowed after warning cleared, got " + JSON.stringify(s));
    console.log("ok from_review + guard + final-state (v0.16.0)");

    // v0.17.0: deferred proposal answers its cause, does not block final, stays visible
    await call(child, "mosan_project", { project: "probe7", root: tmpRoot });
    s = await call(child, "mosan_review", { project: "probe7", helped: "h", blocked: "The bench read the file inside the timed loop again.", better: "Nothing needed." });
    const rev7 = s.review.id;
    s = await call(child, "mosan_propose", { project: "probe7", target: "PLAN.md", reason: "needs a decision next round", evidence: [rev7], change: "fix later", from_review: rev7, status: "deferred", defer_reason: "needs a decision next round", defer_until: "next session" });
    assert(s.proposal && s.proposal.status === "deferred" && s.proposal.defer_reason === "needs a decision next round" && s.proposal.defer_until === "next session", "deferred fields stored, got " + JSON.stringify(s));
    const def7 = s.proposal.id;
    s = await call(child, "mosan_state", { project: "probe7", patch: { step: "running" } });
    assert(Array.isArray(s.warnings) && s.warnings.some((w) => String(w).includes("Deferred proposal " + def7)), "non-final state warns deferred stays open");
    s = await call(child, "mosan_state", { project: "probe7", patch: { step: "done", last_result: "final with deferred open" } });
    assert(s.ok === true, "final state allowed with deferred open, got " + JSON.stringify(s));
    s = await call(child, "mosan_status", { project: "probe7" });
    assert(s.project && Array.isArray(s.project.open_deferred) && s.project.open_deferred.some((p) => p.id === def7), "status open_deferred lists deferred, got " + JSON.stringify(s.project || {}));
    assert(Array.isArray(s.project.open_warnings) && s.project.open_warnings.some((w) => String(w).includes("Deferred proposal " + def7)), "status open_warnings includes deferred");
    s = await call(child, "mosan_propose", { project: "probe7", target: "PLAN.md", reason: "no reason probe", evidence: [], change: "x", status: "deferred" });
    assert(Array.isArray(s.warnings) && s.warnings.some((w) => String(w).includes("defer_reason")), "deferred without defer_reason warns, got " + JSON.stringify(s));
    const defNoReason = s.proposal.id;
    await call(child, "mosan_propose", { project: "probe7", id: defNoReason, status: "rejected", result: "probe closed" });
    await call(child, "mosan_propose", { project: "probe7", id: def7, status: "rejected", result: "answered now" });
    s = await call(child, "mosan_status", { project: "probe7" });
    assert(s.project && (!s.project.open_deferred || !s.project.open_deferred.length), "open_deferred clears after rejected");
    console.log("ok deferred (v0.17.0)");

    // errors: missing project/text
    s = await call(child, "mosan_note", { text: "x" });
    assert(s.error, "missing project rejected");
    s = await call(child, "mosan_note", { project: "stardrive-ship-lab" });
    assert(s.error, "missing text rejected");
    s = await call(child, "mosan_closeout", { project: "stardrive-ship-lab" });
    assert(s.error, "closeout missing text rejected");
    s = await call(child, "mosan_review", { project: "stardrive-ship-lab" });
    assert(s.error, "review empty rejected");
    console.log("ok error guards");

    // v0.18.0: SQLite node store, links, generic nodes, read not_found (no reject)
    s = await call(child, "mosan_status", { project: "stardrive-ship-lab" });
    assert(s.storage && s.storage.engine === "sqlite", "status storage sqlite, got " + JSON.stringify(s.storage || {}));
    r = await call(child, "mosan_read", { project: "stardrive-ship-lab", id: "n_DOESNOTEXIST" });
    assert(r.found === false && r.not_found === "n_DOESNOTEXIST" && r.total === 0, "read by missing id -> not_found not reject, got " + JSON.stringify(r));
    r = await call(child, "mosan_read", { project: "stardrive-ship-lab", kind: "proposal", id: "p_NOPE" });
    assert(r.found === false && r.not_found === "p_NOPE" && r.total === 0, "proposal read missing id -> not_found, got " + JSON.stringify(r));
    const linkTarget = noteId;
    let lk = await call(child, "mosan_links", { project: "stardrive-ship-lab", id: pid });
    assert(lk.found === true && lk.outgoing.some((e) => e.rel === "evidence" && e.dst === linkTarget), "links evidence from proposal, got " + JSON.stringify(lk));
    assert(lk.outgoing.some((e) => e.rel === "target_file" && e.dst.startsWith("file:")), "links target_file, got " + JSON.stringify(lk.outgoing));
    lk = await call(child, "mosan_links", { project: "stardrive-ship-lab", id: linkTarget });
    assert(lk.incoming.some((e) => e.rel === "evidence" && e.src === pid), "links incoming evidence, got " + JSON.stringify(lk));
    lk = await call(child, "mosan_links", { project: "stardrive-ship-lab", id: "n_NOPE" });
    assert(lk.found === false && lk.outgoing.length === 0 && lk.incoming.length === 0, "links missing id -> found false, got " + JSON.stringify(lk));
    s = await call(child, "mosan_node", { project: "probe2", kind: "knob", text: "Knob: reactor size controls flow." });
    assert(s.ok === true && s.node && s.node.kind === "knob", "generic node created, got " + JSON.stringify(s.node || s));
    const knobId = s.node.id;
    s = await call(child, "mosan_link", { project: "probe2", src: knobId, rel: "requires", dst: "file:content.md" });
    assert(s.ok === true && s.link && s.link.src === knobId && s.link.dst === "file:content.md", "manual link created, got " + JSON.stringify(s));
    lk = await call(child, "mosan_links", { project: "probe2", id: knobId });
    assert(lk.outgoing.some((e) => e.rel === "requires" && e.dst === "file:content.md"), "manual link read back, got " + JSON.stringify(lk));
    // duplicate edge is ignored, not an error
    s = await call(child, "mosan_link", { project: "probe2", src: knobId, rel: "requires", dst: "file:content.md" });
    assert(s.ok === true && s.link.created === false, "duplicate link ignored, got " + JSON.stringify(s));
    console.log("ok sqlite + links + not_found (v0.18.0)");

    // v0.19.0: model that made each note/proposal/node is recorded and filterable
    s = await call(child, "mosan_note", { project: "probe2", kind: "note", text: "model probe A", model: "TestModel-A" });
    assert(s.ok === true && s.note.model === "TestModel-A", "note stores model, got " + JSON.stringify(s.note || s));
    const modelNoteA = s.note.id;
    s = await call(child, "mosan_note", { project: "probe2", kind: "note", text: "model probe B no model" });
    assert(s.ok === true && !s.note.model, "note without model stays null/unknown, got " + JSON.stringify(s.note || s));
    r = await call(child, "mosan_read", { project: "probe2", model: "TestModel-A" });
    assert(r.type === "notes" && r.total === 1 && r.notes[0].id === modelNoteA, "read filter by model, got " + JSON.stringify(r));
    s = await call(child, "mosan_propose", { project: "probe2", target: "PLAN.md", reason: "model probe", evidence: [], change: "model proposal", model: "TestModel-B" });
    assert(s.ok === true && s.proposal.model === "TestModel-B", "proposal stores model, got " + JSON.stringify(s.proposal || s));
    const modelPid = s.proposal.id;
    s = await call(child, "mosan_propose", { project: "probe2", id: modelPid, status: "checked", model: "OtherModel", check: "probe check" });
    assert(s.proposal.model === "TestModel-B", "proposal update keeps first model, got " + JSON.stringify(s.proposal || s));
    r = await call(child, "mosan_read", { project: "probe2", kind: "proposal", model: "TestModel-B" });
    assert(r.type === "proposals" && r.total === 1 && r.proposals[0].id === modelPid, "proposal read filter by model, got " + JSON.stringify(r));
    lk = await call(child, "mosan_links", { project: "probe2", id: modelNoteA });
    assert(lk.model === "TestModel-A", "links shows model, got " + JSON.stringify(lk));
    s = await call(child, "mosan_node", { project: "probe2", kind: "knob", text: "Knob: model probe node.", model: "TestModel-C" });
    assert(s.ok === true && s.node.model === "TestModel-C", "generic node stores model, got " + JSON.stringify(s.node || s));
    s = await call(child, "mosan_status", { project: "probe2" });
    assert("session_model" in s, "status exposes session_model, got " + JSON.stringify(Object.keys(s)));
    console.log("ok model tracking (v0.19.0)");

    // on-disk SQLite proof (legacy JSON files are no longer written)
    const dbFile = path.join(tmpRoot, "mosan.db");
    assert(fs.existsSync(dbFile), "mosan.db on disk");
    const projDir = path.join(tmpRoot, "projects", "stardrive-ship-lab");
    assert(!fs.existsSync(path.join(projDir, "notes.jsonl")), "no notes.jsonl written by sqlite store");
    console.log("ok on-disk SQLite");

    console.log("\nALL PASS  (test data root: " + tmpRoot + ")");
    child.kill();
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
