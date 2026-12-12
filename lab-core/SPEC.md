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
