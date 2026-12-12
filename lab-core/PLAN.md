# lab-core — plan

Status: adopted skeleton 2026-12-12. Core pattern lives here at the hub;
projects adopt it, they do not fork it. First instance: `stardrive-ship-lab`.

## Why (the two flaws this fixes in shiplab, found 2026-12-12)

1. **No attempt ledger.** Shiplab had a claim register (`evidence.md`:
   LAW/MEASURED/OPEN beliefs), seven-line reports scattered in chat, and a
   crawl ledger — but nothing recording *what was changed, why, against
   which baseline, with what result*. Worked example: the Species8472
   0017 load-fix rationale had to be reconstructed afterwards from the
   cluster `## Gaps`, a zip on disk, and a chat transcript.
2. **File-splitting does not save context.** Splitting the tree into
   registers (88 KB `SKILL.md` + 986 KB of references) still loads
   everything when building a shipset, because the retrieval unit was
   the whole file. The fix is tiered loading + section-level retrieval,
   not more splitting.

## Source: MOSAN (Sagnelli et al. 2026)

"An autonomous agentic framework for cross-campaign generalization and
sensor shift adaptation", *Machine Learning: Science & Technology* 7
055009. https://iopscience.iop.org/article/10.1088/2632-2153/ae9fb7

### Steal

| # | MOSAN piece | lab-core form |
|---|---|---|
| 1 | SiLA phase-separated append-only ledger (numbers-only analyst → theorist → decider → summarizer-critic-consolidator) | `runs/<date>-<slug>.ledger.md`, four phases, numbers before strategy |
| 2 | ~250-word Research Chronicle prepended each cycle | `<project>/chronicle.md`, one page, Tier-0 load |
| 3 | Graph edge = directed attempt with full tool args + impact vector | `attempt-index.md`: baseline→variant, one knob, hypothesis, n/seats, Δ, verdict, evidence path |
| 4 | Ghost nodes seeding cold-start graphs | `GHOST — unverified in this content` tag on seeded/stale content |
| 5 | Lockbox held-out set, queried once at the end | `lockbox.md`: champion set; tuning never scores against it |
| 6 | P1/P2/P3 semantic-memory pools | Retrieval tiers T0/T1/T2 + `pool` field in catalogs |
| 7 | (hub's own wall rule, generalised) | Running two-pass audit + RED deep-evaluation trigger (SPEC §8) |

### Do not steal

- **Q-vector / Bellman / A\*** — shiplab's own `evidence.md` argues the
  unknowns are discrete and most of the mapping is closed-form; at
  n≈2 per cell against a 0.11 noise floor, a learned value function
  learns the seat, not the ship.
- **Embeddings + learned MemoryRanker** — shadowbrain over MCP already
  covers cross-project semantic recall. Keyword + path scoring is enough.
- **Sub-agent teams** — the four SiLA phases are roles/headings inside
  one session, not separate agents.

## Structure (core, this folder)

```
lab-core/
  PLAN.md            this file — why, and in what order projects adopt
  SPEC.md            the contract every adopting project follows
  README.md          how to adopt (checklist)
  templates/
    ledger-run.md        one run, four phases
    chronicle.md         one-page Tier-0 distillation
    attempt-index.md     the attempt table schema
    lockbox.md           champion/lockbox set rules
    audit.md             two-pass audit register + log
```

Core holds *shape only*: no project numbers, no evidence, no laws.

## Adoption order

1. This core (templates + spec) — done here first, so shiplab adapts a
   fixed contract instead of inventing one mid-flight.
2. Shiplab (`stardrive-ship-lab`): chronicle, attempt index, `runs/`
   ledgers, SKILL.md §0/§10b/§11 wiring, MCP section/pool metadata.
3. Later, optionally: other hub projects adopt the ledger/chronicle
   pair. Hub mapping: `PROJECTS.md` = generated chronicle,
   `memory/<project>.md` = appendix, `history.py` = raw archive; the
   missing piece everywhere is enforced Phase-4 distillation (why, not
   just what) — the AGENTS.md "report a wall" block is already that
   shape for failures.

## Acceptance checks

- [ ] `lab-core/PLAN.md` + `SPEC.md` + 4 templates exist; core contains
      no project-specific numbers.
- [ ] Shiplab `chronicle.md` ≤ ~320 words; every claim in it traceable
      to `evidence.md`, a cluster file, or SKILL.md.
- [ ] Every shiplab attempt worth keeping has one `attempt-index.md`
      row and one `runs/*.ledger.md` with phases 1–4 separated.
- [ ] Stale/seeded content carries `GHOST — unverified in this content`.
- [ ] `SKILL.md` routes T0 (chronicle+routing) → T1 (section) → T2
      (whole file); §11 requires ledger append before reporting.
- [ ] MCP catalog exposes section offsets + pool per entry; existing
      `mcp/test-client.js` still passes.
- [ ] Hub registration: `.gitignore` un-ignores `lab-core/`,
      `projects.sh` roots, `memory/README.md` Map row, `memory/lab-core.md`.
- [ ] Audit instrumented: SPEC §8 trigger implemented as a runnable
      check (GREEN/AMBER/RED, exit ≠ 0 on RED), register + append-only
      log live in the adopting project, tests pin the trigger logic.

## Non-goals

- No Q-learning, no embeddings, no sub-agent framework, no new tooling
  beyond catalog metadata.
- No backfill of historical attempts beyond rows already verifiable on
  disk; gaps are marked `unrecorded`, never reconstructed from memory.
- No commits/pushes as part of adoption — left for the owner to review.
