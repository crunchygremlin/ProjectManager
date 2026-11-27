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

- NN dataset shape (2026-11-27): battles are **edges**, designs are **nodes** (`x [N,36]`,
  `edge_index [2,E]`, `edge_attr [E,11]`, `y [E,7]`). Tool `combat-data/tools/nnshape.py`
  (`nodes | plan | export`), contract and rules in `combat-data/nn/SCHEMA.md`. One arena index is
  one batch of edges over a shared node set, not a table of independent battles: a 5,000-fight
  single matchup is `N=2, E=5000`, one edge. Node features come from the `.design` file plus
  `catalog.txt`, never the `DESIGN|` line (its hp/mass are stale); a full-mode `ShipA`/`ShipB`
  snapshot overrides cost, hp, shield, armour, thrust (stock `Talon mk1-a` sums to 121,400 hull hp
  vs 145,680 in flight).
- Opponent tuning measured (2026-11-27): 6 designs x 30 ordered matchups x 40 reps = 1,200 flights
  in 60 s, spec `combat-data/nn-spread.txt`, index `arena-nnspread-20261127-070428.json`
  (814 decisive, 386 timeouts, 40 zero-damage). Ranking the other five designs by their record
  against one anchor disagreed with the all-pairs ranking for **4 of 6 anchors**, and the
  dominant anchor gave Kendall tau 0.00 (everything loses to it). Per-design span across five
  opponents reached 98-100 points for three of six. So: all-pairs, no anchor node; split by
  design, never by fight; hold out a weapon family; never breed outside the simulated pool.
  Eight of the nine older runs are `X vs Talon mk1-a` stars.
- All-pairs raises the cap: 32 % timeouts vs 8-11 % in the star runs at the 24,000 sensor range,
  because evenly matched ships do not close inside 90 s - the second reason `hp_frac` is the
  primary head and `win_a` is censored.
- Arena index traps (2026-11-27): `winner` is `"A:<design>"`/`"B:<design>"` (matching `"A"`
  turns every flight into a timeout); per-pair `duration` is the *arena* clock, always 90 s, so
  fight length is not in the index - `log_hits` replaces it; `outputDir` is a Windows-mapped
  path (`Z:\mnt\fire\...`) so join pair files on the basename; lite mode writes no per-pair
  json, so `hp_frac` is NaN; mark `no_engage` from `hitCount == 0`.
- Pool plan (2026-11-27): 6 hulls x 8 weapon families x 3 defences = 144 designs, 10,296
  matchups, 205,920 flights at 20 reps ~ 30 min at 114 flights/s; first cut 72 designs / 2,556
  matchups / 51,120 flights / ~7.5 min. Machine `python3` has no numpy, so `export` writes CSV
  and skips the `.npz`.
- Arena capacity (2026-11-27): fights are packed in a square grid and the universe radius is read
  from the spec in the test constructor, because the spatial quadtree is built once from the
  universe width and anything outside it lands in one unpruned corner leaf. Specs:
  `combat-data/arena-scale-{250,1000,2500,5000}.txt`. Measured lean: 1000 fights 68 s of sim
  (content 1 ms, spawn 0.7 s, write 0.1 s, peak 588 MB); 5000 fights 6:17 (71x71 grid, 14M extent,
  radius 10.1M, quadtree 33.5M, peak 1.4 GB). `STARDRIVE_COMBAT_LITE=1` keeps hit counts, damage
  aggregates and the index but no hit rows, samples or per-pair files (full output is ~390 KB/pair).
- Parallel arenas (2026-11-27): 5 x 1000 fights with an 8 s stagger, all PASS in 2:08 total
  (98-100 s per chunk instead of 68 s, 600 MB each). Required `STARDRIVE_LOG_FILE`, added to
  `Log.Initialize` and defaulted per PID in `arena.sh`: every instance opened `blackbox.log` in
  the shared runner directory and all but the first died on it.
- Chunk size beats map size (2026-11-27): per-ship-step cost rises with batch size, 4.13 us at 100
  fights, 4.13-4.51 at 250, 6.31 at 1,000, 6.97 at 5,000, and a batch always pays all 5,400
  steps because ~10% of flights reach the cap. So 8 x 250-fight chunks run in parallel finished
  2,000 flights in 52 s wall (15-17.6 s each under contention) = ~114 flights/s, against ~40/s
  for 5 x 1,000 and 13/s for one 5,000. Best throughput is many 100-250 chunks, not one big map.
  The grid is neutral for results (win% flat 86.4-92.4 across radius bands 0 to 1, no trend) and
  only saves launch overhead.
- Flights are independent random draws, not replicates of one deterministic fight: two identical
  250-fight runs differed in 58/250 labels, 45 of them timeout<->win at the 90 s cap (decisive
  outcomes flipped 10/250). Win% CI is +-4.0 at 250 flights, +-2.0 at 1,000, +-0.9 at 5,000; the
  spread of 20 blocks of 250 inside the 5,000 run was 82.8-92.0 (sd 2.26), matching theory.
  Implication: 3 flights per cell resolves nothing (era-1 grid ranking was noise), ~600 flights
  per design are needed for a 5-point difference, and a 5,000-flight run of ONE matchup is one
  training point, not 5,000 - NN data needs distinct matchups x reps.
- 90 s flights are the floor for this matchup, not a luxury: at 45 s, 949/1000 fights time out; at
  90 s, 97/1000. `Talon Slayer mk1-e1` vs `Talon mk1-a` at 5000 fights = 4389 wins, 68 losses,
  9 draws, 534 timeouts.
- `SensorMargin` now compares the nearest ship-to-ship gap (`Spacing - widest start range`) with
  the widest sensor and asks for >1.2x; the old raw-spacing check failed every 200,000-spaced run
  while the fights were in fact clean.
- StarDrive edits this session are uncommitted: `UnitTests/Ships/CombatDataCollectionTests.cs`,
  `Ship_Game/Utils/Log.cs`, `Ship_Game/Spatial/SpatialManager.cs`, `combat-data/tools/arena.sh`.
- Era-1 5x5 grid (2026-11-27): `combat-data/tools/grid.py build|report` needs an era table,
  `combat-data/era-human.json` + `combat-data/tools/era1/centre.json`; era 1 = free opening plus
  everything reachable for 1830 research points, and `Talon mk1-a` is itself a 0-point design.
  Centre = the Talon Slayer shape on ceramic plate (6 launchers, 10 plates, 4 lockers, 3 reactors,
  cost 606). 75 flights (3 per cell) in nine 9-line arena rounds; `E1 r3c2` (reactor axis) won and
  confirmed 11/12 = 92%, saved as `Talon Slayer mk1-e1` (5 launchers, 9 plates, 4 reactors, cost
  572, 85,830 hp). Runner-up `E1 r2c3` (plate) 10/12. All 16 ring-2 blends lost: gene blending
  diluted the launcher count to 5 and the cost fell to 306-395.
- Gotchas from that round: every era-1 armour is `O`-restricted, so only 1x1 plate fits beside six
  launchers (3x3 ceramic needs O cells the launchers own); `mkdesign.py` skips modules silently
  under `strict:false`, so 5 of 25 built designs carry one turret fewer than their spec; blending
  by module uid drops any gene only one parent has (fixed by picking genes per role); the arena's
  `SensorMargin > 2` assertion fails for any design with a big sensor (SubspaceSensors -> 90,909
  vs the 200,000 spacing) even though the duels write normally.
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
