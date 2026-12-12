# lab-core

A small reusable learning structure for projects under `~/Code`:
phase-separated run ledgers, a one-page chronicle, an attempt index,
ghost tagging, a lockbox rule, tiered retrieval, a running two-pass
audit, and compaction detection. Distilled from
MOSAN (Sagnelli et al. 2026, *MLST* 7 055009) — see `PLAN.md` for what
was taken and what was deliberately left behind, and `SPEC.md` for the
contract. This folder holds shape only; no project numbers live here.

## Adopt it (checklist)

1. Copy `templates/` to your project's learning root (skill/references
   root, docs root — wherever your entry point already lives).
2. Fill `chronicle.md` from your current state. ≤ ~320 words, every
   claim traceable to a file on disk. Date it.
3. Start `attempt-index.md` with rows you can verify on disk today.
   Unknowns are `unrecorded` — never reconstructed.
4. Create `runs/`; the next unit of work gets a ledger with phases
   1→4 in order (numbers before strategy, lesson at the end).
5. Tag seeded/stale content `GHOST — unverified in this content`.
6. Name your lockbox (champions/benchmarks excluded from tuning) or
   record, in the chronicle, that none exists yet.
7. Route loading T0 → T1 → T2 in your entry point; if you have a
   catalog/search index, add per-entry pool + section offsets.
8. Wire your end-of-run procedure: ledger append + attempt row +
   chronicle refresh happen *before* the result is reported.
9. Add the audit register (`templates/audit.md`) and run it on the
   events in SPEC §8 — RED (repeat fail, any process fail, ≥2
   structure fails) freezes the affected part for deep evaluation.
10. Add a compaction sentinel + reload protocol to your entry point
    (SPEC §9): a sentinel line near the top, and the reload steps
    beside it — re-read entry point, Tier-0 artefact, memory note.

## Templates

| file | use |
|---|---|
| `templates/ledger-run.md` | one run, four phases |
| `templates/chronicle.md` | one-page Tier-0 distillation |
| `templates/attempt-index.md` | one row per attempt |
| `templates/lockbox.md` | champion set excluded from tuning |
| `templates/audit.md` | two-pass audit register + log (SPEC §8) |

First instance: `stardrive-ship-lab` (`skill/references/meta/`).
