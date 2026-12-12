# Audit — <project>

kind: audit
topic: running two-pass audit (lab-core SPEC §8)
scope: whole project — structure (A) + self-improvement process (B)

Trigger: a check failing twice in a row, any Pass-B fail, or ≥2 Pass-A
fails in one audit ⇒ RED: deep evaluation in wall shape, affected part
frozen until a fresh pass clears it. One first Pass-A fail ⇒ AMBER,
recorded debt. Fires on events (end of run, promotion, compaction,
content change), never on a calendar.

## Pass A — structure

| id | expectation | instrument | last result | status |
|---|---|---|---|---|
| A1 | chronicle present, ≤ ~320 words | `wc -w` | | |
| A2 | attempt index, lockbox, runs/ present | `ls` | | |

## Pass B — self-improvement process

| id | expectation | instrument | last result | status |
|---|---|---|---|---|
| B1 | every attempt-index row has a `runs/` ledger | row↔file check | | |
| B2 | compaction reload path exists (sentinel + reload section in entry point; SPEC §9) | `grep SENTINEL` | | |

## Log (append-only)

| date | verdict | A | B | failing ids | note |
|---|---|---|---|---|---|
| | GREEN / AMBER / RED | x/y | x/y | | |
