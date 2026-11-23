# StarDrive

Canonical copy: `/mnt/fire/StarDrive` (btrfs, NVMe). Remote `TeamStarDrive/StarDrive`, branch `main`.

## 2026-11-22

- Last build: 2026-11-18 02:32 (`obj/Debug/StarDrive.dll`, `UnitTests/bin/Debug/*`,
  untracked `game/StarDrive`). Source edited through 2026-11-21, so the build is
  stale, not current. Artifacts are disposable.
- Exploration all uncommitted: `docs/era-explorer/`, `docs/kit-plan.md`,
  `docs/milestones.html`, `docs/modding-exploration-plan.md`, `docs/ai-driven-tests.md`,
  `UnitTests/AITests/Empire/TreatyVsWarPlanTests.cs`,
  `UnitTests/Ships/FreighterHullCarrierTests.cs`, `.mailmap`, `AGENTS.md`.
- `docs/kit` is a separate repo (`SDBlackBox/StarDrive-community-kit`) nested inside;
  11 modified files, all from a single afternoon (2026-11-22 14:18-14:22).
- Submodules `SDNative/NanoMesh` and `SDNative/ReCpp` are uninitialized (empty dirs).
- Review bar: `AGENTS.md` -> `.claude/skills/self-review-before-commit/stardrive-checklist.md`.
- Open question: move to `~/Code`? Stayed on `/mnt/fire` for NVMe speed. Revisit only
  if launch friction outweighs it. No symlinks or hardcoded `/mnt/fire` paths in build
  files; only 3 generated docs mention the old path.
