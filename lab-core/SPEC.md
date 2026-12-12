# lab-core SPEC

The contract. A project adopts lab-core by keeping these five artefacts
in its repo root (or its skill/references root, per its own layout) and
routing work through them. Shape only — a project fills in its own
numbers, tiers, and evidence paths.

## 1. Run ledger (`runs/<YYYY-MM-DD>-<slug>.ledger.md`)

One file per run (a build, a fix, an experiment — whatever the project
calls a unit of work). Append-only within a run; never rewrite a phase
once the next phase has started. Four phases, in order, MOSAN/SiLA:

| phase | name | rule |
|---|---|---|
| 1 | Analyst | **Numbers only.** What was measured, n, seats, conditions. No interpretation, no strategy, no adjectives about what it means. If a claim has no instrument reading, it does not appear here. |
| 2 | Theorist | 1–3 falsifiable hypotheses. Each names: the baseline, the ONE knob that changes, the predicted direction/magnitude, and the observation that would overturn it. Budget: state the step budget and reserve the last step for consolidation. |
| 3 | Decider | Execution log. Raw results appended as they land (paths to raw outputs). No history-mining mid-run; contradictions are recorded, not resolved here. |
| 4 | Consolidator | One Strategic Lesson (≤ a few lines): what is now believed, what stays OPEN, what the next run should probe. This is the only phase allowed to summarise. Failure lessons use the hub wall shape (`BLOCKED/CAUSE/LEFT/CHOICE`) when a run hit a wall. |

A run that skipped Phase 1 (no numbers) or Phase 4 (no lesson) is not
finished work; it is an anecdote with files.

## 2. Chronicle (`chronicle.md`, one page, ≤ ~320 words)

The Tier-0 load: what a fresh session reads *before* anything else
project-specific. Contents, in order:

1. Goal in one line + sign-off criteria in ≤ 6 short lines.
2. Noise floor / decision rule in one line.
3. Current state: counts that matter (open claims, corpus size, %).
4. The standing lesson(s) — Phase-4 output from finished runs, newest
   first, one line each.
5. Pointers: attempt index, lockbox, evidence/claim register, runs/.

Rules: every sentence traceable to a source on disk; dated; rewritten
(not appended) when the state changes. If it grows past a page, the
detail belongs in the evidence register and the chronicle keeps the
pointer.

## 3. Attempt index (`attempt-index.md`)

One row per attempt. This is the ledger-of-attempts the claim register
is not: it records *changes*, not beliefs.

| column | meaning |
|---|---|
| date | YYYY-MM-DD the attempt ran |
| baseline → variant | the two artefacts/designs compared |
| the one knob | the single difference (or `none`, for a first build) |
| hypothesis | M#/claim id it tests, or `exploration` |
| n / seats | flights/reps and seat coverage |
| result | the measured delta (project's loss/metric), or `unrecorded` |
| verdict | keeps / drops / OPEN + what would overturn it |
| evidence | path to raw output or to the run ledger |

Rules: failed probes stay OPEN (never deleted); a row is superseded by
linking forward (`superseded-by` in the verdict), not by editing
history; `unrecorded` is an honest value — reconstructed numbers are
forbidden.

## 4. Ghost tag

Seeded, imported, or stale content that has not been verified in the
current content/version gets, at its head:

```
GHOST — unverified in this content (<date>, seeded from <source>)
```

Ghosts are usable as scaffolding, never citable as evidence. When a
ghost is verified, the tag is removed and the verifying run links to it.

## 5. Lockbox (`lockbox.md`)

A named set of benchmarks/champions **excluded from tuning**. Rules:

- Tuning runs may not score against the lockbox; promotion decisions
  cite the tuning evidence only.
- The lockbox is queried once, at sign-off, to validate the promoted
  design/line. Result is recorded in that run's Phase 4.
- Membership changes are themselves attempts (one index row).

## 6. Retrieval tiers (the context rule)

Splitting files saves nothing if every build loads everything. Load in
tiers; stop as soon as the question is answered:

| tier | what | when |
|---|---|---|
| T0 | chronicle + entry-point routing (skill/index) | every session, always |
| T1 | the one section/file the brief names (via section offsets) | when building or answering |
| T2 | whole large files, full registers | only when T1 contradicts itself or the question is register-wide |

Catalogs/search should carry per-entry `pool` (T0/T1/T2 by role) and,
for large files, section offsets (heading + line) so T1 reads a
section, not a file. P1/P2/P3 in MOSAN map to: same-project current
content > same-family other content > everything else — order results
that way, do not just merge them.

## 7. Provenance

Every number in artefacts 1–3 carries its source: the instrument, the
command, or the file path that printed it. A number without a source
is a memory, and memories are what this structure exists to replace.

## 8. Audit (running, event-triggered)

A root-level register of everything that should be working, evaluated
in two passes. NOT calendar-driven — reviews fire on events that
change the answer: end of a run, a promotion into the frozen steps,
a compaction reload, a content/version change. A stale "last reviewed"
date proves nothing.

**Pass A — Structure (does the machinery exist and agree with itself?):**
required artefacts present (chronicle, attempt index, lockbox, runs/);
chronicle within its word budget; every `runs/*.ledger.md` has Phases
1–4 separated; every attempt-index row's evidence path resolves;
entry-point routing cites only files on disk; catalog/search agree
with the tree (pools assigned, section offsets land on real headings);
no live reference to a ghost-tagged file as if it were evidence.

**Pass B — Self-improvement (did we follow our own process?):** every
kept result has a ledger + index row pair; failed probes stayed OPEN
(not deleted, not silently dropped); promotions trace matrix →
capability in one step; chronicle refreshed when a standing lesson
changed; lockbox never scored during tuning (sign-off queries only);
BLOCKED blocks emitted on second failure instead of third retries.
Pass B is the audit of the audit loop itself — a project that only
checks structure will happily file perfect records of a process
nobody follows.

**Every check is a row:** `id · pass · expectation · instrument/command
· last result · status`. The log is append-only; a check's history is
its rows, never an overwritten cell.

### The trigger (error limit)

Not a bare error count — the hub wall rule generalised: escalate on
repetition and on process failure, tolerate a single first failure as
recorded debt.

| state | condition | response |
|---|---|---|
| GREEN | no fails | continue; log the pass |
| AMBER | exactly 1 Pass-A fail, first occurrence | record it with the fix owed; no deep evaluation; must clear by the next audit or it escalates by the 2nd-fail rule |
| RED → deep evaluation | the SAME check fails a 2nd consecutive time, **or** any Pass-B fail, **or** ≥2 Pass-A fails in one audit | stop and evaluate deeply before more work in the affected part: root-cause in the wall shape (`BLOCKED/CAUSE` with file:line evidence, `LEFT` as a number, `CHOICE` A/B/C-stop). The affected part is **frozen** — no new attempts recorded against it — until the deep evaluation clears it. A RED that is talked past is a process fail in the next Pass B. |

Why B fails trip RED alone: a structure fail is a broken part; a
process fail is a broken loop, and the broken loop invalidates the
records the next structure pass would trust. Why repetition trips it:
one fail is where you learn; the second identical fail is evidence
the learning did not land — the same reasoning as the hub's
"emit it on the second failure, not the fifth".

**Clearing a RED:** the deep evaluation's outcome is itself an attempt
(ledger + index row). The frozen check clears only when it passes on a
fresh audit run after the fix — intent to fix does not clear it.

### Running it

Where the project has a catalog/script surface, the audit is a
command, not a read-through: it exits non-zero exactly on RED, prints
the failing check ids, and appends one log line per run
(`date · GREEN|AMBER|RED · A:x/y · B:x/y · failing ids`). The human
reads AMBER/RED lines; GREEN lines are the cost of the periodic check.
Hand-evaluated audits (no script) follow the same register, same
trigger — the script is the instrument, not the audit.

## 9. Compaction detection

Long sessions get compacted; a compacted session that trusts its memory
acts on a stale copy of the world. Every entry point carries a sentinel
line near the top:

```
SENTINEL: <PROJECT>-v1
```

When the sentinel is absent from the agent's context, the session was
compacted. The reload protocol — stated in the entry point beside the
sentinel — is: re-read the entry point, the Tier-0 artefact (chronicle,
or the hub dashboard + memory note), and the current project's entry
point; then re-derive the current step from disk, not from memory. A
sentinel with no reload protocol is a tripwire to nowhere; a reload
protocol with no sentinel never fires. Projects with their own sentinel
keep their own protocol; where a hub sentinel also exists, both apply.
Compaction is an audit trigger event (§8): a reload is followed by an
audit check of the affected part before new work is recorded against it.
