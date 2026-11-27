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
- The community kit moved out to `~/Code/kit` on 2026-11-23 — see `kit.md`; it used to
  be nested here.
- Submodules `SDNative/NanoMesh` and `SDNative/ReCpp` are uninitialized (empty dirs).
- Review bar: `AGENTS.md` -> `.claude/skills/self-review-before-commit/stardrive-checklist.md`.
- Open question: move to `~/Code`? Stayed on `/mnt/fire` for NVMe speed. Revisit only
  if launch friction outweighs it. No symlinks or hardcoded `/mnt/fire` paths in build
  files; only 3 generated docs mention the old path.

## 2026-11-27

- Nine-duel arena (2026-11-27): `CollectNineDuelsOnOneMap` in
  `UnitTests/Ships/CombatDataCollectionTests.cs` spawns nine pairs on a 3x3 grid 200,000 apart
  (7.3x the 24,000 sensor) and runs them in one loop. Entry `TestRunner.dll arena <spec>`,
  wrapper `combat-data/tools/arena.sh`, spec `combat-data/arena-gN.txt`. Per-pair output
  `duel-<round>-<i>-*.json|hits.csv|samples.csv` plus an `arena-*.json` index.
- The arena must re-issue `OrderAttackSpecificTarget` every second: with several ships per
  empire the AI drops the target after a warp overshoot and every pair ends `AwaitingOrders`
  with the opponent 2.4M away and zero damage taken.
- `combat-data/tools/evolve.py --round gN --specs genN --out genN+1 --tag gN+1` ranks a round
  ((dealt+1)/(taken+1), void when dealt 0 / separated past 4x start), keeps the elite and
  emits eight one-axis mutants, printing each child's L1 distance from it.
- Three rounds, 27 fights: one kill (ArmoredMissile at 18,000 range beat Talon with 928 taken),
  best sustained exchange 1.94 (armour traded for magazines), four voids. Two batteries landed
  zero: a 1,000-range plasma mount and a photon battery. `PolaronCannon` needs 1,049 power per
  shot. Filter mutation candidates to real turrets with `powerfire <= 50` and range >= 4,000,
  and keep `IsTurret` in `catalog.txt`.
- Looped to a champion (2026-11-27): g4 = eight mutants of the G3 V1 missile boat, and 7 of
  9 killed Talon. Centre `AI G4 V0` then flew nine identical flights and killed all nine
  (1,017,211 dealt vs 16,608 taken). Saved as `Talon Slayer mk1` in `combat-data/champions/`
  (spec + generated `.design`); page `docs/champion-talon-slayer.md`.
- `combat-data/tools/confirm.py` is the stop condition: it writes an arena spec with one design
  in every slot and `--report TAG` prints kills/losses/voids, exiting 0 only above 50%.
- `evolve.py --stamp` reads one arena invocation. g3 had been flown sixteen times under one tag
  and the old loader mixed all 147 duel files into a single ranking.
- Write-up: `docs/combat-design-loop-arena.md`.
- Five-pass frigate design loop written up in `docs/combat-design-loop.md`. Designs in
  `game/Content/ShipDesigns/Prototypes/AI P1..P5 Anvil.design` (untracked).
- Harness is now parametric: `STARDRIVE_COMBAT_A/_B/_SECONDS/_TAG`; runner has `matrix` and
  `dump` modes; `combat-data/tools/` holds `mkdesign.py` (packs a spec into a hull and routes
  the power network), `verify.py`, `variant.py`, `parallel.sh`, `analyze.py`.
- Power: a conduit only carries power if it orthogonally touches a PowerPlant or another
  powered conduit (`SlotStruct.CanSlotSupportModule`, `PowerGrid.ConnectPowerConduits`).
  `Restrictions.IOE` fits any cell; matching is letter-intersection, not subset.
- Two `Shield_1KW` cost ~2,800 mass (speed 181 -> 19). `ArmoredTurret` is fixed-arc; fixed
  guns are useless at turn rate 0.01. Concentrate one weapon family.
- Concurrent Wine runs race on `StarDrive.user.config`; stagger starts ~10 s and retry.

## 2026-11-26

- Headless combat data collector: `UnitTests/Ships/CombatDataCollectionTests.cs` plus the
  opt-in `Ship_Game/Ships/CombatTelemetry.cs` hook (`ShipModule.Damage/Die`,
  `Weapon.SpawnSalvo/FireBeam`). Starts `Ling mk1` (Player/Human) vs `Metving mk1-a`
  (Enemy/Cordrazine) 24,000 apart (max sensor), runs the game AI, writes a summary JSON
  plus per-hit and per-second CSVs to `combat-data/` (gitignored).
- Latest verified: `duel-20261126-234217.*`, 111.7 s, 531 damage ticks, A wins. A 25
  techs / 6,168 strength; B 7 techs / 1,330 strength. A warps the first leg at ~4,501;
  B is destroyed near 20% hull. One clean dataset kept.
- Build/run: `/mnt/fire/.dotnet8/dotnet build UnitTests/SDUnitTests.csproj
  -p:EnableWindowsTargeting=true`; Wine prefix moved to `/mnt/fire/.wine-stardrive`;
  `TestRunner.dll combat` from `UnitTests/bin/Debug`; temporary `StarField.cs` symlink
  removed after the build.
- Guide traps: `OrdinanceCapacity` (i) vs `OrdnanceAddedPerSecond` (a); module `Mass`
  needs `GetActualMass`; `TechsNeeded` needs `ShipDesignUtils.MarkDesignsUnlockable`.
- Shadowbrain's primary PGlite store is corrupt (`doctor` only opens an ephemeral repo);
  11 merge-ready entries live at `memory/shadowbrain-seed-stardrive-2026-11-26.jsonl`
  and were validated on a fresh `SHADOWBRAIN_HOME`. Do not reset or replace the store
  without backing it up.
