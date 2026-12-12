# lab-core

## 2026-12-12

- Born from the MOSAN (Sagnelli et al. 2026, MLST 7 055009) review of the
  shiplab learning structure, which found two flaws: no ledger recording
  what was changed and why (Species8472 0017-fix rationale had to be
  reconstructed from cluster `## Gaps` + zip + transcript), and
  file-splitting that still loads everything (88 KB `SKILL.md`, 986 KB
  tree). Core lives at `~/Code/lab-core/` (hub-tracked meta, not a
  nested repo): `PLAN.md`, `SPEC.md`, `templates/` (ledger-run,
  chronicle, attempt-index, lockbox).
- Pattern: SiLA four-phase run ledgers (`runs/`), one-page chronicle as
  Tier-0 load, attempt index (baseline→variant, one knob, verdict,
  evidence), `GHOST — unverified in this content` tags, lockbox
  champions excluded from tuning, T0/T1/T2 retrieval tiers.
- Deliberately NOT stolen from MOSAN: Q-vector/Bellman/A\* (unknowns are
  discrete, mapping mostly closed-form, n≈2 vs 0.11 noise floor),
  embeddings+MemoryRanker (shadowbrain over MCP exists), sub-agent
  teams (phases are roles in one session).
- First instance: `stardrive-ship-lab` (`skill/references/meta/`).
  Registered here per hub rules: `.gitignore` un-ignore, `projects.sh`
  roots, Map row above. Uncommitted at adoption — owner commits.
- 2026-12-12 — §9 Compaction detection added: hub `HUB-COMPACT-v1` sentinel + reload protocol in `~/Code/AGENTS.md` (re-read entry point, PROJECTS.md, memory/<project>.md, project AGENTS/SKILL/PLAN), SPEC §9, adoption step 10, audit B4 (`SHIPLAB-MCP-v1` pinned by test-lab-core.js). Shiplab keeps its own `SHIPLAB-MCP-v1` protocol; both apply where both exist. Uncommitted at adoption — owner commits.
