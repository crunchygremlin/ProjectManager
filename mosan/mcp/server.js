#!/usr/bin/env node
// server.js — mosan MCP server (zero dependencies, stdio JSON-RPC 2.0).
// Generic project log/review store. It keeps small JSON state, append-only
// notes, and change proposals on disk so work survives compaction.
// Transport only: every call reads/writes disk, no cache.
//
// Logs go to stderr; stdout is the JSON-RPC stream. Do not print to stdout.

const fs = require("fs");
const path = require("path");
const readline = require("readline");
const os = require("os");
const store = require("./store");

const PROTOCOL_VERSION = "2024-11-05";
const SERVER_INFO = { name: "mosan", version: "0.17.0" };
const SENTINEL = "MOSAN-MCP-v1";

const CONTRACT =
  "Usage contract: status first and after compaction; before a long run write step in one line with mosan_state; " +
  "state after each finished step; note for a kept fact, choice or wall; save a note by default, skip only secrets, raw logs or one-off debug chatter with no choice kept; if you state a fact or a choice in your final answer, save a Mosan note for it first; a kept choice includes keeping a default, for example keeping CRLF line ends, or a repeat count or timing bound; end order: closeout, then review, then a notes sweep (list facts and kept choices in your final-answer draft, save a note for each kept choice with no note), then mosan_propose if the review found a skill/rule change, then a final mosan_state as the last call; log after a run you will report; " +
  "read and propose before a skill/rule edit; before you edit PLAN.md or any skill, rule or instruction file, even in the middle of the work, call mosan_propose first; closeout before every final answer, even when no file changed (text then says what you checked); " +
  "skill-update contract (like the learning-skill footer): the skill or plan gets only one short sentence with its id plus a (mosan: proposal_id) pointer; the full reason, evidence, check and result stay in the proposal, never copied into the skill; a rejected proposal writes nothing to the skill; " +
  "that last state text (last_result) names each proposal id and its status (applied, rejected, or deferred), or says none found; do not end a turn on a review result; review is also the place for helped/blocked/better; " +
  "wrong-project guard: a write to a project whose root does not contain server_cwd is refused; set confirm_root:true only when the user asked you to switch projects; " +
  "for each cause in the last review, file one mosan_propose with from_review set to that review note id; " +
  "a final state (step done/complete/finished, or patch.final true) is refused while any warning is open: fix the warning, file the proposal, or close it rejected with a reason, then write the final state; " +
  "a review cause you cannot settle this turn: file one mosan_propose with from_review set, status deferred, defer_reason (why it stays open), and defer_until (when or what closes it); a deferred proposal counts as answered for its cause and does not block the final state, but it stays listed in status open_deferred until you set it applied or rejected; the server still cannot force a new turn, defer only makes the open issue legal and visible;";

const TOOLS = [
  {
    name: "mosan_status",
    description:
      "You start a session, or you returned after compaction and no longer see " + SENTINEL + ". or you have lost your place.Call this first. It returns the registry and the selected project's state plus recent notes/proposals. If project is omitted, it also tries to pick the project from the current folder. Example: first call in a new project returns found:false and the registry, then you register the project. " + CONTRACT,
    inputSchema: {
      type: "object",
      properties: {
        project: { type: "string", description: "Project slug/name. Optional; when omitted, server may pick from current folder." },
        cwd: { type: "string", description: "Optional folder path used to pick a project when project is omitted." },
        recent: { type: "number", description: "How many recent notes to include (default 5, max 20)." },
      },
    },
  },
  {
    name: "mosan_project",
    description:
      "You start work on a project with no Mosan record yet, or its root or purpose just changed. Call this to register it. Example: register a new folder with its root path and a one-line purpose before the first note. Skip if the project is already registered with the same root.",
    inputSchema: {
      type: "object",
      properties: {
        project: { type: "string", description: "Project slug/name (required)." },
        root: { type: "string", description: "Project root path (optional)." },
        description: { type: "string", description: "One-line purpose (optional)." },
      },
      required: ["project"],
    },
  },
  {
    name: "mosan_state",
    description:
      "You just started or completed working on a plan step, or you just finished the review proposals. Use this to record your state. so a compacted or interupted session can resume (step, next, last_result, active_files, invariants, open_questions, goal, blocked). Example: after setup, write step='setup done', next='run the bench'. Skip if you are about to call mosan_closeout in the same turn; it writes the same fields. Do not skip the final mosan_state after review/propose: it is the required last call, it is a state write and not a note, and its last_result must name each proposal id and its status (applied or rejected), or say none found. A final state (step contains done/complete/finished, or patch.final is true) is refused while any warning is open. A deferred proposal (status deferred, with defer_reason) does not block the final state; it stays in open_deferred in status until applied or rejected. Writes to a project whose root does not contain server_cwd are refused unless confirm_root:true (set it only when the user asked you to switch projects).",
    inputSchema: {
      type: "object",
      properties: {
        project: { type: "string", description: "Project slug/name." },
        confirm_root: { type: ["boolean", "string"], description: "Set true only when the user asked you to switch projects. Allows a write when server_cwd is not under the project root." },
        patch: {
          type: "object",
          description: "Fields to update. Omit to read only.",
          properties: {
            step: { type: "string" },
            next: { type: "string" },
            last_result: { type: "string" },
            active_files: { type: "array", items: { type: "string" } },
            invariants: { type: "array", items: { type: "string" } },
            open_questions: { type: "array", items: { type: "string" } },
            goal: { type: "string" },
            blocked: {},
            meta: { type: "object" },
          },
        },
      },
      required: ["project"],
    },
  },
  {
    name: "mosan_note",
    description:
      "You just picked an option, learned a fact or something interesting a later session would need, found a solution, hit a wall, or saw something you did not expect. Save by default: a kept choice, including keeping a default (for example keeping CRLF line ends), a repeat count or a timing bound, is a decision even if it looks small. Skip only secrets, raw logs or one-off debug chatter with no choice kept. If you state a fact or a choice in your final answer, save a note for it first; do not leave it only in chat text. Save one short fact, decision, wall or lesson in two sentences or less; add files[] or a data_ref pointer if needed. Example: decision note '20 repeats for the small files, 5 for the large one'. Record a fault you made or found and fixed as kind 'lesson', even if you fixed it at once; do not leave it only in closeout or review text. Do not use for command output; use mosan_log for that. Kinds: observation, hypothesis, decision, lesson, risk, question, note.",
    inputSchema: {
      type: "object",
      properties: {
        project: { type: "string" },
        kind: { type: "string", description: "observation|hypothesis|decision|lesson|risk|question|note" },
        text: { type: "string", description: "One short fact/decision/lesson." },
        files: { type: "array", items: { type: "string" }, description: "Related file paths." },
        data_ref: { type: "object", description: "Optional pointer to backing data: {path, kind, lines, command, note}." },
        tags: { type: "array", items: { type: "string" } },
        meta: { type: "object", description: "Optional small structured fields." },
      },
      required: ["project", "text"],
    },
  },
  {
    name: "mosan_log",
    description:
      "You just ran a command whose result you will report: a test, build, benchmark, or script run. Call this now with a small summary and key numbers only, and a data_ref that points at the output file. Never paste the raw log. Example: after a bench script writes results.csv, log the outcome with data_ref to results.csv. Usual meta keys: exit_code, rows.",
    inputSchema: {
      type: "object",
      properties: {
        project: { type: "string" },
        text: { type: "string", description: "Small summary: what ran, key numbers, outcome." },
        data_ref: { type: "object", description: "Pointer to backing data: {path, kind, lines, command, note}. Optional but preferred." },
        files: { type: "array", items: { type: "string" }, description: "Files involved." },
        tags: { type: "array", items: { type: "string" } },
        meta: { type: "object", description: "Small structured metrics (counts, scores, ids)." },
      },
      required: ["project", "text"],
    },
  },
  {
    name: "mosan_read",
    description:
      "You need past context, or you are about to edit a skill, rule or instruction file. Search past notes, logs and proposals before you change a rule or debug a repeat fault. Example: before changing a rule, read notes that mention that rule. Returns newest first; filter by kind, tag or contains, or expand one item by id. Skip at session start when mosan_status already returned the recent notes you need.",
    inputSchema: {
      type: "object",
      properties: {
        project: { type: "string" },
        kind: { type: "string", description: "Filter notes by kind, or 'proposal' to read proposals." },
        id: { type: "string", description: "Expand one note/proposal by id." },
        tag: { type: "string" },
        contains: { type: "string", description: "Substring match in note text/files." },
        status: { type: "string", description: "Proposal status filter: proposed|checked|applied|rejected." },
        limit: { type: "number", description: "Max items (default 20, max 200)." },
        offset: { type: "number" },
        since: { type: "string", description: "ISO timestamp; return notes at or after it." },
      },
      required: ["project"],
    },
  },
  {
    name: "mosan_closeout",
    description:
      "You are about to give your final answer. Call this after the work, before that answer, even when no file changed; then text says what you checked and that nothing changed. End order: closeout, then mosan_review, then mosan_propose if the review found a change, then a final mosan_state as the last call. One call writes the final state plus one closeout note. Example: text='bench done; the output file has header + 6 rows', with data_ref to that file. this is also your review stage. read back your mosan writes and compare to the steps. is there a problem? note it here. if you have a goal, did you reach it? if not, note why. if you did, note what you learned. if you are blocked, note what is missing. if you are done, note what is next. pay attention",
    inputSchema: {
      type: "object",
      properties: {
        project: { type: "string" },
        text: { type: "string", description: "Small summary of finished work. Also sets last_result if last_result is omitted. " },
        step: { type: "string", description: "Final step, e.g. 'done; crawl complete'." },
        next: { type: "string", description: "Next action for the next session." },
        last_result: { type: "string", description: "Last result. Defaults to text." },
        active_files: { type: "array", items: { type: "string" } , description: "files for the next session to open first." },
        open_questions: { type: "array", items: { type: "string" } },
        invariants: { type: "array", items: { type: "string" } },
        goal: { type: "string" },
        blocked: {},
        files: { type: "array", items: { type: "string" }, description: "Files touched. files this note is about." },
        data_ref: { type: "object", description: "Optional pointer to backing data: {path, kind, lines, command, note}." },
        tags: { type: "array", items: { type: "string" } },
        meta: { type: "object", description: "Optional small structured fields." },
      },
      required: ["project", "text"],
    },
  },
  {
    name: "mosan_review",
    description:
      "Review your work through the mosan process. call this after closeout to review what you did and verify your results. look for problems and possible enhancements. incorrect results. if working with a skill or a plan use this review process to decide and record if changes should be made to them. then use the propose tool to make those changes. Do notes sweep now: list facts and kept choices in your final-answer draft; save a mosan_note (save by default) for each kept choice with no note, including keeping a default such as CRLF line ends; if you state a fact or choice in the final answer, save a note first. Do not end the turn on this result: after the sweep, do mosan_propose if a change is due, then a final mosan_state as the last call. Example: after a closeout, review the notes and logs to see if you are blocked or if you learned something that should be added to the skill/rules. like what blocked you or a gotcha you ran into that you dont have a solution to yet, or a lesson learned. ",
    inputSchema: {
      type: "object",
      properties: {
        project: { type: "string" },
        helped: { type: "string", description: "How did Mosan help you this session?" },
        blocked: { type: "string", description: "What blocked you, or what was missing from Mosan?" },
        better: { type: "string", description: "One fix: what could Mosan do better to help you next time?" },
        text: { type: "string", description: "Optional free-text summary. If given, it becomes the note text; otherwise text is built from helped/blocked/better." },
        files: { type: "array", items: { type: "string" } },
        data_ref: { type: "object", description: "Optional pointer to backing data: {path, kind, lines, command, note}." },
        tags: { type: "array", items: { type: "string" } },
        meta: { type: "object", description: "Optional small structured fields." },
      },
      required: ["project"],
    },
  },
  {
        name: "mosan_propose",
    description:
      "You are about to edit PLAN.md, a skill, rule or instruction file, even in the middle of the work. Call this first: record target, reason, evidence note ids and the proposed change. When the proposal answers a cause in a review, set from_review to that review note id: one proposal per cause, and the server counts them against the causes in that review. Skill-update contract (like the learning-skill footer): when you apply the change, the skill or plan gets only one short sentence with its id plus a (mosan: proposal_id) pointer; keep the full reason, evidence, check and result here in the proposal, not copied into the skill. If you reject the proposal, write nothing to the skill. After your check, update status to checked, applied or rejected with the result. If you cannot settle a review cause this turn, file it deferred instead of rejected: status deferred, from_review set, defer_reason saying why it stays open, defer_until saying when or what closes it. A deferred proposal counts for its cause and does not block the final state, and it shows in status open_deferred until you apply or reject it later. After the last proposal, the next call must be a final mosan_state; its last_result names each proposal id and its status (applied, rejected, or deferred), or says none found. Example: propose a rule change with the lesson note id as evidence, add one short sentence plus (mosan: p_...) to the skill, then mark it applied after the check passes.",
    inputSchema: {
      type: "object",
      properties: {
        project: { type: "string" },
        id: { type: "string", description: "Existing proposal id to update." },
        status: { type: "string", description: "proposed|checked|applied|rejected|deferred" },
        target: { type: "string", description: "File/rule to change." },
        reason: { type: "string", description: "Why the change is needed." },
        evidence: { type: "array", items: { type: "string" }, description: "Note ids or short evidence refs." },
        change: { type: "string", description: "The proposed change (small, concrete)." },
        from_review: { type: "string", description: "Review note id this proposal answers. One proposal per cause in that review." },
        defer_reason: { type: "string", description: "Required for status deferred: why this issue stays open." },
        defer_until: { type: "string", description: "For status deferred: when or what closes it, e.g. next session or a user decision." },
        confirm_root: { type: ["boolean", "string"], description: "Set true only when the user asked you to switch projects." },
        check: { type: "string", description: "How to verify / verification result." },
        result: { type: "string", description: "Outcome after check/apply." },
        files: { type: "array", items: { type: "string" } },
        data_ref: { type: "object" },
        tags: { type: "array", items: { type: "string" } },
      },
      required: ["project"],
    },
  },
];

function send(obj) { process.stdout.write(JSON.stringify(obj) + "\n"); }
function reply(id, result) { send({ jsonrpc: "2.0", id, result }); }
function replyError(id, code, message) { send({ jsonrpc: "2.0", id, error: { code, message } }); }
function log(...a) { console.error("[mosan-mcp]", ...a); }

function textResult(obj) {
  const text = typeof obj === "string" ? obj : JSON.stringify(obj, null, 2);
  return { content: [{ type: "text", text }] };
}

function err(msg) { return textResult({ sentinel: SENTINEL, error: msg }); }

function pickFromCwd(cwd) {
  const here = path.resolve(cwd || process.cwd());
  let best = null;
  for (const p of store.listProjects()) {
    if (!p.root) continue;
    const root = path.resolve(p.root);
    if (here === root || here.startsWith(root + path.sep)) {
      if (!best || root.length > best.root.length) best = { slug: p.slug, root };
    }
  }
  return best ? best.slug : null;
}

function resolveProjectArg(args) {
  if (args.project) return { project: args.project, picked_from_cwd: null };
  const picked = pickFromCwd(args.cwd);
  return { project: picked, picked_from_cwd: picked };
}

function pathWarnings(project, files, dataRef) {
  const warnings = [];
  const reg = store.getProject(project);
  const root = reg && reg.root ? path.resolve(reg.root) : null;
  const check = (label, value) => {
    if (!value) return;
    const raw = String(value);
    let expanded = raw;
    if (raw === "~") expanded = os.homedir();
    else if (raw.startsWith("~/")) expanded = path.join(os.homedir(), raw.slice(2));
    const candidates = [];
    if (path.isAbsolute(expanded)) candidates.push(expanded);
    else if (root) candidates.push(path.join(root, expanded));
    else candidates.push(path.resolve(expanded));
    if (!candidates.some((c) => fs.existsSync(c))) {
      warnings.push(label + " path not found under project root: " + raw);
    }
  };
  if (Array.isArray(files)) for (const f of files) check("files[]", f);
  if (dataRef && typeof dataRef === "object" && dataRef.path) check("data_ref", dataRef.path);
  return warnings;
}

function withWarnings(result, warnings) {
  if (warnings && warnings.length) result.warnings = warnings;
  return result;
}

function projectRootPath(reg) {
  if (!reg || !reg.root) return null;
  let expanded = String(reg.root);
  if (expanded === "~") expanded = os.homedir();
  else if (expanded.startsWith("~/")) expanded = path.join(os.homedir(), expanded.slice(2));
  return path.resolve(expanded);
}

function rootGuardError(project, confirmRoot) {
  if (confirmRoot === true || confirmRoot === "true") return null;
  const slug = store.slugOf(project);
  const reg = store.getProject(slug);
  const root = projectRootPath(reg);
  if (!root) return null; // no root known -> cannot prove wrong
  const cwd = path.resolve(process.cwd());
  const inside = cwd === root || cwd.startsWith(root + path.sep) || root.startsWith(cwd + path.sep);
  if (inside) return null;
  // server_cwd is a sibling/outside folder. If another registered project
  // contains server_cwd, that is the correct target; otherwise refuse.
  const picked = pickFromCwd(cwd);
  const hint = picked ? ("server_cwd points to project '" + picked + "'.") : "server_cwd is not inside any registered project root.";
  return "Wrong-project guard: you are writing to project '" + slug + "' (root " + root + "), but server_cwd is " + cwd + ". " + hint + " If the user asked you to switch projects, repeat the call with confirm_root:true. Otherwise switch to the correct project.";
}

function allWarnings(slug) {
  return [...reviewProposalWarnings(slug), ...planEditWarnings(slug), ...lessonWarnings(slug), ...pointerWarnings(slug)];
}

function isFinalStatePatch(patch) {
  if (!patch || typeof patch !== "object") return false;
  if (patch.final === true || patch.final === "true") return true;
  const step = String(patch.step || "").trim().toLowerCase();
  return /\b(done|complete|completed|finished|closed)\b/.test(step);
}

function statusPayload(project, recent) {
  const projects = store.listProjects();
  const payload = {
    sentinel: SENTINEL,
    mcp: SERVER_INFO.name,
    version: SERVER_INFO.version,
    server_cwd: process.cwd(),
    data_root: store.dataRoot(),
    project_count: projects.length,
    projects: projects.map((p) => ({ slug: p.slug, name: p.name, updated: p.updated, root: p.root })),
    contract: CONTRACT,
    reload_rule: `If ${SENTINEL} is absent from your context, reload AGENTS.md/SKILL.md for the active project and call mosan_status again.`,
  };
  if (project) {
    const slug = store.slugOf(project);
    const p = store.getProject(slug);
    if (!p) {
      payload.project = { slug, found: false };
    } else {
      const state = store.getState(slug);
      const notes = store.readNotes(slug, { limit: Math.min(Math.max(parseInt(recent || 5, 10) || 5, 1), 20) });
      const proposals = store.listProposals(slug, { limit: 10 });
      const open = (proposals.proposals || []).filter((pr) => pr.status === "proposed" || pr.status === "checked");
      payload.project = {
        found: true,
        slug: p.slug,
        name: p.name,
        root: p.root,
        updated: p.updated,
        state,
        recent_notes: notes.notes,
        recent_note_count: notes.notes.length,
        total_notes: notes.total,
        open_proposals: open,
        open_proposal_count: open.length,
        open_warnings: [...reviewProposalWarnings(slug), ...planEditWarnings(slug), ...lessonWarnings(slug), ...pointerWarnings(slug), ...deferredWarnings(slug)],
        open_deferred: openDeferred(slug),
      };
    }
  }
  return payload;
}

function handleStatus(args) {
  const picked = resolveProjectArg(args);
  const payloadText = statusPayload(picked.project, args.recent);
  if (picked.picked_from_cwd) payloadText.picked_from_cwd = picked.picked_from_cwd;
  else if (!args.project) payloadText.hint = "No project was picked from the folder. server_cwd is " + process.cwd() + ". Check that folder with pwd, then register the project with mosan_project using that exact path as root. Do not guess a folder path.";
  return textResult(payloadText);
}

function handleProject(args) {
  if (!args.project) return err("project is required");
  const p = store.ensureProject(args.project, { root: args.root, description: args.description });
  const warnings = [];
  if (args.root) {
    let expanded = String(args.root);
    if (expanded === "~") expanded = os.homedir();
    else if (expanded.startsWith("~/")) expanded = path.join(os.homedir(), expanded.slice(2));
    if (!fs.existsSync(expanded)) warnings.push("Root folder does not exist: " + args.root + ". Run pwd in your terminal and register the real folder path. server_cwd is " + process.cwd() + ".");
  } else {
    warnings.push("No root was given. Run pwd and re-register with the real folder path as root. server_cwd is " + process.cwd() + ".");
  }
  return textResult(withWarnings({ sentinel: SENTINEL, ok: true, project: p, server_cwd: process.cwd() }, warnings));
}

function handleState(args) {
  if (!args.project) return err("project is required");
  const slug = store.slugOf(args.project);
  store.ensureProject(args.project);
  const guard = rootGuardError(args.project, args.confirm_root ?? (args.patch && args.patch.confirm_root));
  if (guard) return err(guard);
  if (args.patch && typeof args.patch === "object") {
    if (isFinalStatePatch(args.patch)) {
      const open = allWarnings(slug);
      if (open.length) return err("Final state refused: " + open.length + " warning(s) are open. " + open.join(" ") + " Fix each warning or close it (rejected proposal with a reason is fine), then call mosan_state again.");
    }
    const state = store.patchState(slug, args.patch);
    const warnings = [...reviewProposalWarnings(slug), ...planEditWarnings(slug), ...lessonWarnings(slug), ...pointerWarnings(slug), ...deferredWarnings(slug)];
    return textResult(withWarnings({ sentinel: SENTINEL, ok: true, action: "write", state }, warnings));
  }
  const state = store.getState(slug);
  return textResult({ sentinel: SENTINEL, ok: true, action: "read", state });
}

function handleNote(args) {
  if (!args.project) return err("project is required");
  if (!args.text) return err("text is required");
  const guard = rootGuardError(args.project, args.confirm_root);
  if (guard) return err(guard);
  const rec = store.appendNote(args.project, args);
  return textResult(withWarnings({ sentinel: SENTINEL, ok: true, note: rec }, pathWarnings(args.project, args.files, args.data_ref)));
}

function handleLog(args) {
  if (!args.project) return err("project is required");
  if (!args.text) return err("text is required");
  const guard = rootGuardError(args.project, args.confirm_root);
  if (guard) return err(guard);
  const rec = store.appendNote(args.project, {
    kind: "log",
    text: args.text,
    files: args.files,
    data_ref: args.data_ref,
    tags: args.tags,
    meta: args.meta,
  });
  return textResult(withWarnings({ sentinel: SENTINEL, ok: true, log: rec }, pathWarnings(args.project, args.files, args.data_ref)));
}

function handleRead(args) {
  if (!args.project) return err("project is required");
  if (args.kind === "proposal" || args.status) {
    const out = store.listProposals(args.project, { status: args.status, id: args.id, limit: args.limit });
    return textResult({ sentinel: SENTINEL, ok: true, type: "proposals", ...out });
  }
  const out = store.readNotes(args.project, {
    id: args.id, kind: args.kind, tag: args.tag, contains: args.contains, since: args.since,
    limit: args.limit, offset: args.offset,
  });
  return textResult({ sentinel: SENTINEL, ok: true, type: "notes", ...out });
}

function reviewCauseText(note) {
  const meta = note && note.meta && typeof note.meta === "object" ? note.meta : {};
  if (meta.blocked) return String(meta.blocked);
  return String((note && note.text) || "");
}

function isRealCauseText(text) {
  const t = String(text || "").trim().toLowerCase();
  if (!t) return false;
  const noCause = [
    /^nothing blocked(\.|$)/,
    /^nothing blocked this turn\.?$/,
    /^no blockers?\.?$/,
    /^none\.?$/,
    /^none found\.?$/,
    /^n\/a\.?$/,
    /^no change needed\.?$/,
    /^no changes needed\.?$/,
    /^nothing needed\.?$/,
    /^no further changes? needed\.?$/,
    /^no rule change (needed|found)\.?$/,
  ];
  if (noCause.some((re) => re.test(t))) {
    // Real reviews often start with a no-cause phrase and then add a real cause.
    const rest = t
      .replace(/^nothing blocked this turn\.?\s*:?\s*/, "")
      .replace(/^nothing blocked\.?\s*:?\s*/, "")
      .replace(/^no change needed\.?\s*:?\s*/, "")
      .replace(/^nothing needed\.?\s*:?\s*/, "")
      .trim();
    if (!rest) return false;
    if (/^(no blockers?|none|none found|n\/a|no changes? needed|nothing needed)\.?$/.test(rest)) return false;
    return rest.length >= 12;
  }
  return t.length >= 12;
}

function reviewCauseCount(rev) {
  const meta = rev && rev.meta && typeof rev.meta === "object" ? rev.meta : {};
  let n = 0;
  if (isRealCauseText(meta.blocked)) n++;
  if (isRealCauseText(meta.better)) n++;
  if (!n && isRealCauseText(reviewCauseText(rev))) n++;
  return n;
}

function reviewProposalWarnings(slug) {
  const warnings = [];
  const reviews = (store.readNotes(slug, { kind: "review", limit: 200 }).notes || []).slice().reverse();
  if (!reviews.length) return warnings;
  const rev = reviews[reviews.length - 1];
  const needed = reviewCauseCount(rev);
  if (!needed) return warnings;
  const proposals = (store.listProposals(slug, { limit: 200 }).proposals || []);
  const linkedCount = proposals.filter((p) => p.from_review === rev.id).length;
  const legacyCount = proposals.filter((p) => Array.isArray(p.evidence) && p.evidence.includes(rev.id)).length;
  if (linkedCount >= needed) return warnings;
  // Back-compat: proposals filed before from_review existed satisfy the count via evidence.
  if (linkedCount === 0 && legacyCount >= needed) return warnings;
  warnings.push("Last review " + rev.id + " named " + needed + " cause(s), but only " + linkedCount + " proposal(s) have from_review set to it. File one mosan_propose per cause with from_review:\"" + rev.id + "\" (rejected with a reason is fine), then a final mosan_state.");
  return warnings;
}

function planEditWarnings(slug) {
  const warnings = [];
  const notes = (store.readNotes(slug, { limit: 200 }).notes || []).slice().reverse();
  let hit = null;
  for (const n of notes) {
    if (n.kind === "review" || n.kind === "closeout") continue;
    const t = String(n.text || "");
    const fileHit = /(PLAN\.md|plan file|skill file|rule file|AGENTS\.md|instruction file)/i.test(t);
    const verbHit = /\b(fixed|edited|rewrote|changed|updated)\b/i.test(t);
    if (fileHit && verbHit) hit = n;
  }
  if (!hit) return warnings;
  const proposals = (store.listProposals(slug, { limit: 200 }).proposals || []);
  const covered = proposals.some((p) => String(p.ts || "") >= String(hit.ts || "") || String(p.updated || "") >= String(hit.ts || ""));
  if (!covered) {
    warnings.push("Note " + hit.id + " says a plan/skill/rule file was edited, but no mosan_propose came after it. Call mosan_propose before you edit PLAN.md or any skill/rule file; the file gets only one short sentence plus a (mosan: proposal_id) pointer.");
  }
  return warnings;
}

function lessonWarnings(slug) {
  const warnings = [];
  const notes = (store.readNotes(slug, { limit: 200 }).notes || []).slice().reverse();
  if (!notes.some((n) => n.kind === "lesson")) {
    const fault = notes.find((n) => n.kind !== "review" && /\b(faults?|bugs?|broke|broken|fixed|repaired)\b/i.test(String(n.text || "")));
    if (fault) warnings.push("A note (" + fault.id + ") says a fault or bug was found or fixed, but there is no lesson note. Save one mosan_note with kind \"lesson\" naming the fault and the fix.");
  }
  return warnings;
}

function pointerWarnings(slug) {
  const warnings = [];
  const reg = store.getProject(slug);
  const root = reg && reg.root ? path.resolve(reg.root) : process.cwd();
  const proposals = (store.listProposals(slug, { limit: 200 }).proposals || []).filter((p) => p.status === "applied");
  for (const p of proposals) {
    const candidates = [];
    for (const f of (Array.isArray(p.files) ? p.files : [])) {
      if (typeof f === "string" && f) candidates.push(f);
    }
    const target = String(p.target || "");
    if (/\bPLAN\.md\b/i.test(target)) candidates.push("PLAN.md");
    for (const m of target.match(/[A-Za-z0-9_./-]+\.(md|txt|rst|py|js|ts|json|yaml|yml)/g) || []) candidates.push(m);
    const seen = new Set();
    for (const raw of candidates) {
      let fp = String(raw);
      if (fp === "~") fp = os.homedir(); else if (fp.startsWith("~/")) fp = path.join(os.homedir(), fp.slice(2));
      fp = path.isAbsolute(fp) ? fp : path.join(root, fp);
      if (seen.has(fp)) continue; seen.add(fp);
      if (!fs.existsSync(fp)) continue;
      let text = ""; try { text = fs.readFileSync(fp, "utf8"); } catch { continue; }
      if (!text.includes("(mosan: " + p.id + ")")) {
        warnings.push("Applied proposal " + p.id + " has no pointer in " + raw + ". Add one short sentence with (mosan: " + p.id + ") to that file; keep full detail in the proposal.");
      }
    }
  }
  return warnings;
}

function deferredWarnings(slug) {
  const warnings = [];
  const open = (store.listProposals(slug, { limit: 200 }).proposals || []).filter((p) => p.status === "deferred");
  for (const p of open) {
    warnings.push("Deferred proposal " + p.id + " stays open" + (p.defer_reason ? ": " + p.defer_reason : " (no defer_reason set)") + (p.defer_until ? " Until: " + p.defer_until + "." : "") + " It does not block the final state. Set it applied or rejected when it is answered.");
  }
  return warnings;
}

function openDeferred(slug) {
  return (store.listProposals(slug, { limit: 200 }).proposals || []).filter((p) => p.status === "deferred");
}

function handleCloseout(args) {
  if (!args.project) return err("project is required");
  const text = args.text || args.summary;
  if (!text) return err("text is required");
  const guard = rootGuardError(args.project, args.confirm_root);
  if (guard) return err(guard);
  const slug = store.slugOf(args.project);
  store.ensureProject(args.project);

  const last = store.readNotes(slug, { limit: 1 });
  const prev = (last.notes || [])[0];
  if (prev && prev.kind === "closeout" && String(prev.text || "") === String(text)) {
    const age = Date.now() - Date.parse(prev.ts || 0);
    if (age >= 0 && age <= 60000) {
      return textResult(withWarnings({ sentinel: SENTINEL, ok: true, action: "closeout", skipped: true, reason: "same closeout text within 60s", note: prev, state: store.getState(slug) }, reviewProposalWarnings(slug)));
    }
  }

  const patch = { last_result: args.last_result || text };
  for (const k of ["step", "next", "active_files", "open_questions", "invariants", "goal", "blocked"]) {
    if (Object.prototype.hasOwnProperty.call(args, k)) patch[k] = args[k];
  }
  const state = store.patchState(slug, patch);
  const tags = Array.isArray(args.tags) ? [...new Set(["closeout", ...args.tags])] : ["closeout"];
  const note = store.appendNote(slug, {
    kind: "closeout",
    text,
    files: args.files,
    data_ref: args.data_ref,
    tags,
    meta: args.meta,
  });
  const hints = [];
  if (state.goal) {
    const recent = store.readNotes(slug, { limit: 50 }).notes || [];
    const hasDecision = recent.some((n) => n.kind === "decision" || n.kind === "lesson");
    if (!hasDecision) hints.push("Goal is set but no decision/lesson note was found. If you made a choice, add one mosan_note (kind decision or lesson).");
  }
  if (/\b(fault|bug|broke|broken)\b/i.test(text)) {
    const recentNotes = store.readNotes(slug, { limit: 50 }).notes || [];
    if (!recentNotes.some((n) => n.kind === "lesson")) hints.push("Your closeout names a fault or bug. Add a mosan_note with kind lesson naming the fault and the fix; closeout text alone is not searchable later.");
  }
  return textResult(withWarnings({ sentinel: SENTINEL, ok: true, action: "closeout", state, note, hints }, [...pathWarnings(slug, args.files, args.data_ref), ...reviewProposalWarnings(slug), ...planEditWarnings(slug), ...lessonWarnings(slug), ...pointerWarnings(slug), ...deferredWarnings(slug)]));
}

function handleReview(args) {
  if (!args.project) return err("project is required");
  const guard = rootGuardError(args.project, args.confirm_root);
  if (guard) return err(guard);
  const helped = args.helped ? String(args.helped).trim() : "";
  const blocked = args.blocked ? String(args.blocked).trim() : "";
  const better = args.better ? String(args.better).trim() : "";
  if (!args.text && !helped && !blocked && !better) return err("text or helped/blocked/better is required");
  const parts = [];
  if (helped) parts.push("Helped: " + helped);
  if (blocked) parts.push("Blocked: " + blocked);
  if (better) parts.push("Better: " + better);
  const text = args.text ? String(args.text) : parts.join(" | ");
  const tags = Array.isArray(args.tags) ? [...new Set(["review", ...args.tags.map((t) => (String(t) === "survey" ? "review" : t))])] : ["review"];
  const meta = { ...(args.meta && typeof args.meta === "object" ? args.meta : {}), helped, blocked, better };
  const rec = store.appendNote(args.project, {
    kind: "review",
    text,
    files: args.files,
    data_ref: args.data_ref,
    tags,
    meta,
  });
  const hints = [];
  if (isRealCauseText(blocked) || isRealCauseText(better)) hints.push("Next: do the notes sweep if needed, then file one mosan_propose per cause named in blocked/better (a rejected proposal with a reason is fine), then a final mosan_state as the last call. Do not end the turn on this review.");
  const warnings = [...pathWarnings(args.project, args.files, args.data_ref), ...reviewProposalWarnings(store.slugOf(args.project)), ...planEditWarnings(store.slugOf(args.project)), ...lessonWarnings(store.slugOf(args.project)), ...pointerWarnings(store.slugOf(args.project)), ...deferredWarnings(store.slugOf(args.project))];
  return textResult(withWarnings({ sentinel: SENTINEL, ok: true, review: rec, hints }, warnings));
}

function handlePropose(args) {
  if (!args.project) return err("project is required");
  const guard = rootGuardError(args.project, args.confirm_root);
  if (guard) return err(guard);
  const rec = store.upsertProposal(args.project, args);
  const warnings = [];
  if (rec.status === "deferred" && !rec.defer_reason) warnings.push("Deferred proposal " + rec.id + " has no defer_reason. Set defer_reason to why it stays open, and defer_until to when or what closes it.");
  return textResult(withWarnings({ sentinel: SENTINEL, ok: true, proposal: rec }, warnings));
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
        `${SENTINEL} Mosan project log/review MCP. ${CONTRACT} ` +
        `If you no longer see ${SENTINEL} in context, you were compacted — reload project AGENTS/SKILL and call mosan_status.`,
    }) : undefined;
  }
  if (method === "notifications/initialized") return undefined;
  if (method === "notifications/cancelled") return undefined;
  if (method === "ping") return hasId ? reply(id, {}) : undefined;
  if (method === "tools/list") return hasId ? reply(id, { tools: TOOLS }) : undefined;

  if (method === "tools/call") {
    const name = params && params.name;
    const args = (params && params.arguments) || {};
    try {
      if (name === "mosan_status") return hasId ? reply(id, handleStatus(args)) : undefined;
      if (name === "mosan_project") return hasId ? reply(id, handleProject(args)) : undefined;
      if (name === "mosan_state") return hasId ? reply(id, handleState(args)) : undefined;
      if (name === "mosan_note") return hasId ? reply(id, handleNote(args)) : undefined;
      if (name === "mosan_log") return hasId ? reply(id, handleLog(args)) : undefined;
      if (name === "mosan_read") return hasId ? reply(id, handleRead(args)) : undefined;
      if (name === "mosan_closeout") return hasId ? reply(id, handleCloseout(args)) : undefined;
      if (name === "mosan_review" || name === "mosan_survey") return hasId ? reply(id, handleReview(args)) : undefined; // mosan_survey kept as old alias
      if (name === "mosan_propose") return hasId ? reply(id, handlePropose(args)) : undefined;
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
  log(`starting; sentinel=${SENTINEL} data_root=${store.dataRoot()}`);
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
module.exports = { handle, TOOLS, SENTINEL, CONTRACT };
