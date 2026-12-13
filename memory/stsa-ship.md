# STSA-Ship (Star Trek: Shattered Alliance) — DEPRECATED 2026-12-10

- Status: **deprecated project repo**. Knowledge and STSA tools migrated into `~/Code/stardrive-ship-lab/` on 2026-12-10 (Option B: knowledge + scripts; designs/layouts/spec txt/json/html left here as archive).
- Migrated docs: `ship-lab/skill/references/mods/stsa/records/` (16 md: line-variance, tech-crawl, crawl-ledger, race-lines, cluster-board, instrumentation-knobs, orbital-lines/doctrine, stsa-planet, e4-ships, federation/cardassia/romulan line plans, klingon-line-groups, feature-request-combat-logging #568, klingon-pack-readme).
- Migrated tools: `ship-lab/scripts/stsa/` (24 py/sh) + `scripts/stsa/mod-patches/` (0001-0004). `tech-crawl.py` not duplicated (identical to `ship-lab/crawl/tech-crawl.py`, sha256 f29d4507).
- Not migrated (intentional): `designs/` (294), `specs/layouts/` (276), arena/spec txt+json, generated `docs/` html/json, `docs/status.md`+`roster.md` snapshots (0017 numbers already in `mods/stsa/00-index.md`).
- STSA = Star Trek: Shattered Alliance (StarDrive mod, v1.60.0017 surveyed 2026-12-08). Patches 0001-0004 must be reapplied after reinstall (see migrated mod-patches).

## Prior notes

# STSA-Ship
## 2026-12-08 (0017 rebuild: broke-fix pass - ours 70->0 broken, dups 123->0; stock 90 remain)

- **Broken 189 -> 90, duplicate_names 123 -> 0, foreign 243 -> 206** (rescan 2026-12-08,
  `tools/stsa-scan.py` exit 0; designs 3895 -> 3716 incl. removed+deduped copies).
  All remaining broken are STOCK (LLM broken 70 -> 0). Dead modules 9 -> 3
  (`MeteorPart`, `TEST_ModuleAmplifier`, `TEST_ModuleShield` - decorative/test junk, left).
- **Ours fix:** deleted fed/klingons ROOT duplicate copies (identical, 46 names) and
  Orbital/ root duplicates (Tanaka: repo `designs/orbital/` == install ROOT copies 79/79,
  Orbital/ folders were stale Dec 3 copies - synced repo->Orbital/, deleted roots in Mods
  + 452 Content roots). Deleted missing-hull LLM designs for removed races
  (Draylok/Kulrathi/Opteris/Pollops/Ralyeh - Bloom/Chitin/Claw/Psalm/Talon + Bastion/Rookery
  O3/O4) from all 4 installs Mods+Content; repo `designs/` archive KEPT untouched.
  Trimmed our 2 bombers in repo + all installs: `LLM-D7 Bomber mk1` 318->262 cells,
  `LLM-B'rel Bomber mk1` 60->48 (Modules 35->24: removed 10 armour + 1 CombatEngine_2x1).
- **Stock fix (idempotent patches, all 4 installs, Mods+Content):**
  `specs/mod-patches/0003-overflow-trim.py` - armour-only trim to hull slot-count limit
  (Species8472 mk1s: Brood/Harvester/Hive/Ravager/Scourge/Stinger/Tendril; Sitving x5,
  Terran-Dreadnought x12, Starfleet_Prototype overflow). Scan-accurate sizing: era-scan
  counts 0-size modules as 1x1 (`int(N(...) or 1)`), slot tokens = hull cells.
  `specs/mod-patches/0004-dead-module-unlocks.py` - unlocks UIDs with zero unlocks
  anywhere: CombatEngine_2x2->FigateEngines; PirateAssaultBay, Pirate Inhibitor,
  Raider Bay->BattleRaiders; SalvageCargo1x1/2x2->SalvageShips.
- **Left intentionally (stock, not ours to rewrite wholesale):** 90 stock unbuildable,
  mostly secret-tech-gated (Ancient/Remnant/Crystal/Fighter-Shield modules - derelict
  content), plus Mandatory/Prototypes/test junk and Pollops stock Thicket (hull gone).
  Foreign 206 = stock folder/style naming noise (vulcan/Human folders), not breakage.
  Hulls-without-tech still 33. No in-game smoke run, no UnitTests run for 0017.
- **Patches 0001/0002/0003/0004 must be reapplied after any mod reinstall** (0001/0002
  from before still show as untracked in git; work uncommitted, nothing pushed).

## 2026-12-08 (0017 rebalance tech-check; BlackBox rebuilt+deployed; ship-lab refs updated)

- **0017 is a rebalance, not just a content add.** Diffed pristine 0014 vs installed 0017:
  surviving hull files byte-identical (266 common, 0 changed; +25 incl. `*_OrbitalHabitat`,
  `Bor_Diamond_Matrix`; -87 removed-race hulls). ShipModules: 589/803 common files changed;
  513 UIDs numeric-changed (HP 363, Cost 349, shields resists/Deflection, Accuracy, FoF→360 on
  cannons, Torpedo HP down e.g. Kling_PhotonTorpedoMk1 12617→7366). Tech files reorganised
  (313→380 scanned / 368 runtime: 292 tree + 46 secret + 14 hidden + 16 free): old Energy tube
  files out, `Energy/Cannons*`, `AntiMatter`, `warpcore_*`, `orbital weaponery/*` in.
  Flags: `UseVanillaRaces` true→false, `EnableHullPlates:true` added, `MaxOpponents` 12→10.
  Plate (live 0017): generic 2000, Vul 3000, Fed 3045, Bor 2244, Dom 1494, Rom 1476, Car 756,
  S8472 3000 (new), Kli 950 / Kli_Pla 1045 (was 1628/1791).
- **Klingon ladder hull rungs unchanged** (re-read live: 0/380/600/1280/1600/2600/4780/6600/
  11280/14781/23781). Weapon/dps numbers moved — use `tools/tech-line.py --fruit` live, not
  captured tables. Best-gun 0017: PhotonTorpedoMk1 2750dps rng5000 (reach1000/real1330),
  Mk2 7800/8000, TriMk1 10000/14000, cloaked_torpedo 26400/17000.
- **BlackBox 00101 merged + rebuilt + deployed.** `/mnt/fire/.dotnet8/dotnet` is the SDK
  (8.0.428; wine prefixes have runtime only). `dotnet build StarDrive.csproj -c Debug
  -p:EnableWindowsTargeting=true` → `game/StarDrive.dll`; copied to all 4 STSA installs.
  Upstream 00101 touches boarding/carrier UI, colony scrap, speed ramp, tests — no telemetry
  files; local telemetry changes preserved untouched, nothing pushed.
- **Crawl/race-line/orbital flight results predate 0017** and are not valid for current
  Cost/HP until re-flown. `specs/cluster-board.md` header now carries a 0017-superseded caveat.
  Ship-lab STSA refs (`00-index/ladder/notes/tech-strategies`, SKILL M56) patched to 0017;
  per-cluster files still carry 0014 numbering (renumber pending, Species8472 file missing).

## 2026-12-08 (STSA updated v1.60.0014 -> v1.60.0017)

- Merged `TeamStarDrive/StarTrekShatteredAlliance` latest 1.60-line release `v1.60.0017`
  into all four installs (`~/Code/STSA-Ship/stardrives/stardrive{1..4}`); each
  `Globals.yaml` now reads `Version: "v1.60.0017"`. Reapplied both local patches
  (`0001` Corsair HeavyFrigate hull, `0002` orbital-tech-inherit) and re-merged/pruned
  `game/Content` (removed ~707 stale files per install).
- **0017 removes five races entirely** (Draylok, Kulrathi, Opteris, Pollops, Ralyeh):
  races 21 -> 16, hulls 352 -> 290, clusters 11 -> 13, techs 319 -> 380, eras 6 -> 8,
  mod designs 2,099 -> 1,979. Our 440 LLM/KL designs were backed up and restored, but
  ~70 (Bloom/Chitin/Claw/Psalm/Talon families + Bastion stations for the removed races,
  hulls `Pollops/*`, `Opteris/*`, `Kulrathi/*`, `Ralyeh/*`, `Draylok/*`) now report
  "hull file missing" and are unplayable; they remain in `designs/` and the installs
  for reference. Two Klingon bombers (`LLM-B'rel Bomber mk1`, `LLM-D7 Bomber mk1`) also
  overflow their (renamed?) hulls. Broken designs 121 -> 189.
- Docs re-surveyed: `tools/stsa-scan.py` -> `docs/stsa-data.json` (r16/h290/d1979/v1916),
  `tools/build-page.py` chip bumped to `v1.60.0017`, README status table refreshed,
  `specs/pack-readme.md` version bumped. Git work in STSA-Ship left uncommitted on purpose.

## 2026-12-04 (orbitals inherit ship tech; 79 designs; station doctrine)

- **Stations now buy ship tech, not an orbital branch.** `specs/mod-patches/0002-orbital-tech-inherit.py`
  moves every orbital module onto the ship weapon/defence tech of the same tier and zeroes the
  empty node: defence torpedo -> `PhotonTorpedo_Mk1` (560), launcher mk1 -> `PhotonTorpedo_Mk2`
  (1,620), launcher mk2 -> `HeavyPhotonTorpedo_Mk1` (4,480), heavy -> `HeavyPhotonTorpedo_Mk2`
  (5,860); beams/cannons/shields/plate likewise. Station **hulls** stay hull nodes on
  `Spaceport -> Shipyards -> SmallStations -> Battle_Stations`, like a ship hull. Idempotent;
  reapply after any reinstall.
- **The line is 79 designs, 19 races, 0 compile errors, 0 dead modules, 0 rung mismatches,
  100% fill, every one with a sensor.** Rungs are the union of hull reaches and battery tiers;
  a step the next one dominates (same hull, harder battery, within 10%) is dropped. Klingon:
  0 / 560 / 600 / 1,620 / 3,600. `--top` is now 5,860.
- **Four latent bugs the rebuild exposed, all fixed.** The old "rung 0" platform billed at
  **2,620** (`FlakAA Cannon`, HeavyPD, placed without a reach test); the legend letter pool
  filtered UID keys instead of used letters, so a plate took `c` from the command module and 62
  layouts failed compile; the steel/plate fallback and the reactor tiling ignored reach (generic
  steel is `ArmorTheory` 210, `Extreme Fusion Reactor` 1,450); and a rung whose 3x3 outer-only
  gun cannot fit the 8x7 platform's 2-cell-wide interior now gets skipped instead of shipping an
  empty step.
- **Doctrine (`specs/orbital-doctrine.md`):** 360° torpedoes first, because a station cannot turn
  and a 180° beam is a blind side (C1's `station_phasor_beem_mk2` is 77,100 dps but 180°). Sensors
  do **not** extend ship weapon range (only planets cap range by `SensorRange`); they buy detection
  and the fighter leash, so one 2x2 `SubspaceSensors` (90,000) - not a huge array. Hangars are a
  carrier post's job: `FighterBay` gives the station its only mobile element, but the torpedoes are
  `ExcludesFighters` and a wing does not add to the exchange. PD is 120° per mount, so several arcs.
  Power is the real ceiling: the O5's ten tubes + four launchers ask 9,000/s and `shiplayout.py`
  still does not model flow.
- **Nothing flown.** GLX is broken on this session's Xwayland `:0` (`glxinfo` fails
  `X_GLXCreateContext`) and `Xvfb` is not installed, so `TestRunner.dll arena` dies at
  `InitializeStarDriveTests`. `specs/orbital-bench.txt` is the resume point (both directions,
  90 s, tag `orb-`). Nothing pushed.

## 2026-12-03 (orbital lines: 77 designs, batteries not hulls)

- **Orbitals do not climb hulls, they climb batteries.** Every people shares one skeleton -
  `Platforms/Platform Base` at 0, a small turret at 600, an outpost at 1,600, a star base
  at 3,600 - so the walk is the hull rungs plus the **480 orbital-torpedo step**, which lands
  on the free 30-cell platform before any station hull exists (and is the only rung for
  Draugar/Remnant). `tools/orbital-line.py --all` builds 77 designs over 19 races / 11
  clusters; layouts `specs/layouts/`, designs `designs/orbital/`, write-up
  `specs/orbital-lines.md`, commit `f279521` (not pushed). `--top` adds the 5,380 heavy
  torpedo refit (not built).
- **The battery menu has to be filtered to orbital families.** A station may legally mount
  ship guns (most ship weapons still carry `StationModule`), and the deepest-reach rule picked
  `Aegis` at 3,600 and `Car_PhotonTorpedoMk1` at 600. Restrict to
  `(orbital|station)…(torpedo|launcher|phasor|beam|cannon)` and the Klingon 600 is
  `Kli_orbital_defence_torpedo`, the 1,600 is the launcher, the 3,600 the mk2 launcher.
- **`Style` is the race's `ShipType`, not the hull header.** `Platforms/Platform Base` is
  styled `Platforms` and `Dom_Heavy_Platform` is styled `Draylok`; copying the hull's style
  makes 37 designs invisible to their own race. The scan counts them as "foreign" anyway
  because its own test compares hull style to ShipType - broken stayed 125 either way.
- **Battery size is the mod's, not the hull's area.** `Klingon-klingon Star Base mk4` carries
  ten 6x6 beams, so the rule is `max(1, min(4, cells//120))` primaries and
  `max(2, min(10, cells//100))` secondaries. Filling the hull read as 1.6M paper dps and
  ignores `PowerRequiredToFire`, which `shiplayout.py` does not model at all.
- **Gate:** 77/77 compile 0 errors, 100% fill, no unpowered module; scan with vs without the
  folder `designs 2,389 -> 2,466`, `broken 125 -> 125`. `docs/` deliberately not rebuilt with
  the set yet. Nothing has flown - there is no orbital bench.

## 2026-12-03 (tech crawl: 17 races to the end of the tree, 594 flights)

- **`tools/tech-crawl.py` is the campaign runner** (`--plan/--build/--spec/--score/--clean
  /--races/--all`). A rung is a hull that grows the race's maximum affordable combat hull,
  plus one end-of-tree fit; 114 planned steps deduped to **99 designs** across 17 races.
  Draugar still has no hull; Remnant is the bench. Corsairs/Orion stop at two rungs.
- **Bench:** Support Drone + Medium Ancient Bomber + Ancient Frigate, both seats, 60 s,
  tag `crawl-<race>-<reach>`. Full (non-LITE) duels are used because LITE drops health;
  `taken/hp` is the per-flight share of the hull lost. Pass = dealt not down >5% and
  hp share not up >5% vs the rung below.
- **Result:** 59/82 transitions pass, 17 base rungs, 23 fail. 14 fail `hp share up` at
  the 380-1,380 jumps (guns eat the extra cells, no armour/PD floor). Top-rung
  `dealt down` (23,781-23,881) is a **saturation artifact**: the bench dies early, so dealt
  is capped by the target hull — needs kill time, not more damage.
- **Two tool fixes worth keeping:** `race-brief.py --all-rungs` (it capped the menu at six
  bands, so late rungs were offered only early guns) and gun ranking by the compiler's
  module dps, not the brief's salvo figure (plasma 700/cell vs 140 real).
- 594 flights in 67 s at 8.9/s; full build 4 min. Campaign doc `specs/tech-crawl.md`,
  ledger `specs/crawl-ledger.md`, commit `36277c9`; nothing pushed.

## 2026-12-03 (every race filled: three evolutions each, scored on damage)

- **The pass is a tree walk, not one era.** The mod's resource directory
  (`references/mods/stsa/` in the game repo; commands in `00-index.md`, rungs in
  `ladder.md`) and core's no-era-cap paragraph now say so: `tech-line.py --race R` prints the ladder,
  `race-fill.py --hull` builds the next hull up, and `specs/race-lines.md` is the
  resume point. The 52 designs are the bottom rung of that walk; no era cap.
- **18 designable races now have a ship.** One era-2 corvette each (rung 480-700) and
  three fits on it - lean / +drive+more guns / +second family+shield - 51 designs plus
  the Taurik missile refit = 52, all compiled from generated layouts with 0 errors,
  100% fill on most hulls, and **rung == hull rung** (no detours). 256 bench flights,
  spec `specs/bench-races.txt`, tags `<race>-`. Draugar has **no hull at any rung**;
  Remnant stays the bench.
- **`tools/race-fill.py`** generates a layout from the brief (menu pick, bow-first
  placement on the real cell map, explicit 1x1 plant blocks) and compiles it;
  **`tools/race-record.py`** rolls the flights up per line. Write-up and per-line
  "needs work": `specs/race-lines.md`.
- **Traps that cost a rebuild, all now handled in the generator:** the brief's plate
  menu is the best twelve *per cell* (an unfiltered pick put the whole chain on a
  1,760/19,330 armour rung); the race's steel UID is not the hull prefix
  (`Klingon/Kling_*` -> `Kli_SteelArmorSmall`, `FreeBorg/Borg_*` -> `Bor_*`, else
  DEAD filler); the compiler's plumbing lets a nearer module steal a plant, so the
  plant has to be reserved and written as a block.
- **Scoring moved to the damage exchange** (`aar.py` now emits `dealt`/`taken`/ratio
  from `DamageByWeaponAndDefence`). Best: Ralyeh `Priest` mk1 **8.55x** (550k for
  64k), FreeBorg `Interceptor` mk2 5.73x (1.2M), Vulfen `Type V` mk2 3.82x. Worst:
  Corsairs 0.36x, Orion 0.54x, Taurik missiles 0.21x. Second/third fits win on
  damage in **12 of 17** lines - they buy damage, never range.
- **Pollops `Coppice` mk2/mk3 fire zero shots.** A weapon spends
  `PowerRequiredToFire` (800 a shot) and `PowerDraw` is 0 for every weapon, so
  lighting is not feeding; and every added tube takes a cell and thrust from the
  drive (67,500 -> 37,500), so a 48-cell hull stops closing.
- **Taurik mk2** (25 x `MissileLauncher1x3`, 1,312 dps at 13,000, rung 510, build 804,
  tag `taurik2-`): 69.7% vs the Ancient Frigate where the cannon mk1 ended 40.1%,
  and **zero damage to either opponent** - 1,312 dps vs 443,743 hp is 338 s.
- `aar.py` fixes: `dominion` hull folder canonicalised to `Dominion`; Orion flies the
  same `Corsair/HeavyFrigate` hull so it is scored under `--race Corsairs` with its
  own tag. Docs rebuilt (`stsa-scan.py` + the four page builders); `docs/lines.html`
  has the race section with the exchange column.

## 2026-12-03 (C1 and vulcan re-engined, Taurik frigate, first Corsair hull)

- **The engine swap, measured on both corvettes.** `LLM-Hunter Lance mk1` 61,200 -> 89,600 thrust
  (+46%), rung unchanged at 560; flew `c1-` **2W 0D 2L** (was 0W 2D 2L) - `Support Drone` now ends
  at 78.9% off 186,733 raw / 156,828 absorbed. `LLM-Minta Vanguard mk1` engine block 122,400 ->
  179,200 but the hull only 224,000 -> 255,400 (**+14%**: 8 of its 16 E cells were already 1x1
  `Engine` fillers and two relays take two back), build 261 -> 230; flew **0W 0D 4L** (was
  0W 1D 3L), shots halved 96-102 -> 40 at 14,680 raw. Thrust does not beat a 10k kite.
- **Two rung-510 frigates, both 100% fill and 0 compile errors.** `LLM-Taurik Lance mk1`
  (vulcan/Vul_Taurik, 196 cells, build 1,278, 664,600 thrust, 9 cannons + 2 auto turrets + 2
  15-degree lances = 5,121 dps) and `LLM-Blackwake Frigate mk1` (Corsair/HeavyFrigate, 200 cells,
  build 794, 403,200 thrust, 7 x `auto_turets_mk1` = 4,200 dps at 5,000). The bench pairs both with
  the 144-cell Remnant frigates (rung 4,570-4,700): both **0W 0D 4L**. Taurik 515 shots /
  235,228 raw vs the bomber, ending 83.4% vs 88.8%; Blackwake 138-156k raw vs the bomber and 0-7
  connected hits vs the frigate.
- **The wall is range, not dps.** Every Remnant opponent holds ~10,000, so a mount under 6,600 only
  fires after the target closes; the only sub-560 answer is `MissileLauncher1x3` (380, 13,000, 52
  dps). Written into SKILL.md C1/C11/C2-C7 and section 10f, plus `specs/corsair-line-plan.md`.
- `aar.py` gained `Corsairs: cor` and `Corsair: Corsairs` so a pirate flight scores. Two tool
  facts: `shiplayout.py` prices a beam as `DamageAmount x Salvo / FireDelay` (3.6 dps for
  `vul_particalPhasor_beam_mk1`) where the game/era-scan formula is `x 60 x BeamDuration / net`
  (309); and its `Fill:` inner slot must be a 1x1 plant - put a bulkhead there and the plumbing
  places zero-radius "plants" that light nothing.

## 2026-12-02 (STSA class ladder at PD II: bays bind, not magazine)

- **The mod inverts vanilla's class rule.** STSA's big lockers make every hull a magazine, so what
  binds is **bays**: 8-bay `Steamrunner mk3 invasion ship` (24x32, `troopShip`) 2 hulls = 1 111
  bombs, **wiped 310 s**, 2/2 alive; 1 hull = 738 bombs, floor 238. The 4-bay C9 needs 4 hulls
  (wiped 302 s) and the 8-bay `LLM-D7 Bomber mk1` carries only 104 bombs a hull (2 hulls = 204,
  floor 707).
- **Corvettes/frigates cannot pay it.** `LLM-B'rel Bomber mk1` (3 bays, 39 bombs a hull) at 6 hulls
  delivered 176 bombs, floor 737, **0/6 alive** - PD II fire kills them before the magazine runs.
- Specs `specs/stsa-class-{sr1,sr2,brel6,d72}.txt`, written up in `specs/stsa-planet.md` and the hub
  `stsa-ship-lab` skill; the vanilla half (48/18/5/2 hulls) is in `stardrive-ship-lab`.

## 2026-12-02 (G4 Sovereign Vanguard: the 180-degree battery closes the Lance's ceiling)

- **Built:** `LLM-Sovereign Vanguard mk1`, 1,096/1,096 cells, 0 compile errors, build 8,350,
  rung 11,380, key 47,840 (group key 35,440 module-only, label `G4 SOVEREIGN VANGUARD` added to
  `FED_LABELS`). Eight 3x8 `Fed_HeavyPhotonTorpedo_Mk2` (180 degrees, 11,000 range) - four across
  the bow tip at y2-9 and two per rim at y10-17 - seven 3x6 canopy blocks plus a keel block, four
  3x3 360-degree arrays, nine `EnergyPDHeavy` (512 PD against the Lance's 132). 70,637 dps,
  coverage bow 70.6k / fwd45 70.6k / beam 70.3k.
- **Flown** (`specs/sovereign-vanguard.txt`, tags `sov-`, 10 flights, 90 s, 4 installs): **4W 4D 2L**.
  2-0 over the C9 Rampage (96.2/66.8, 97.0/65.4), the ship that took the Lance 2-0; 2-0 over the
  Fek'Lhr Bloodwing mk2 (99.8/60.1); draws against the Lance (~100/98.7) and the 8,703 Iron Talon
  (100/98.3); 0-2 to the 23,881 Negh'Var Warbringer (83.1/98.6).
- **The 4x4 nacelle engine does not light, and that is a hull fact.** The Sovereign has 41 legal
  `WarpEngine_4x4` origins and six 4x4 slots per nacelle, but a nacelle's only plant site is the I
  band at y51-54: a radius-5 `small_antimatter_reactor` lights about five rows and a `BosonTransmiter`
  relay three, while a 4x4 block fills the whole 4-wide column and leaves no room for a relay run.
  Two per nacelle light, not six. The Akira's shape works: 3x3 engines at x1-3 with a relay column at
  x4 - four `WarpEngine_3x3` and four `CapEngines` per nacelle, 1.34M thrust, every cell lit.
- **The line moved:** G4's step is **12,360** (5,860 heavy Mk2 + 6,500 `Titans`), not the planned
  14,360 - `CapitalEngines` was already paid at the Spear, which mounts `CapEngines`. The built total
  to G4 is 47,840; the plan's 15-step figure is now 72,041 with the two unbuilt steps still estimates.
- **Bomber read from the main lab's data:** PD II (reach 1,650, 900 shield) is the crossover, and
  above it the answer is bomb bays on battleship-class hulls - the vanilla 20-bay arm wiped a PD II
  world in 355 s and 40 bays in 198 s, where a 32-bay bomber wing left the shield floor at 262. The
  Vanguard already carries **3,200 ordnance = 1,600 bombs**, about 15x a D7's magazine, so a 4-bay
  fit (24 cells, 22 credits) needs no lockers at all - the C9 Bombardier precedent. Not built yet.

## 2026-12-02 (what the `Bombard` order costs the line)

- Vanilla's own bomb hull answers the same question at PD II: `Alliance-Class Mk Ia Hvy Assault`
  (Terran battleship, `Role=bomber`, 10 bomb bays, 3 411 ordnance ~ 1 700 bombs). 1 hull 258 bombs
  and dead at 191 s; 2 hulls (20 bays) **wiped the world at 355 s**; 4 hulls at 198 s. The 32-bay
  D7 wing could not touch it, so the STSA 4-hull C9 fit is not a mod artefact.
- Fleet fight measured with the same 4 battleships and 3 x `LLM M10R Hellstorm PD4` on a bare
  planet, seed 12345, 180 s (`combat-data/bb-line-{orbit,bombard}.txt`): orbiting, 4/4 untouched
  and 3/3 cruisers dead; on `Bombard`, 4/4 alive but two at 89 %/75 %, only 1/3 cruisers dead,
  and the planet wiped at 116 s.
- `ShipAI.DoBombard` orbits and drops bombs and does not disable weapons, so the ship still fires
  back - but it holds the bomb orbit instead of chasing. **Fit a flank, not the line:** 4 hulls at
  PD II and 8 D7-equivalents at PD III, the rest gun-fit.

## 2026-12-02 (the AAR is for the empire under test, not for side A)

- **The bug:** `aar.py` gave a flight to side A whenever the name started `LLM`, and every
  ship is `LLM-`-named, so a Fed-vs-Klingon duel went to the Fed ship in both empires'
  reports: the Klingon line was undercounted and Lance-vs-Spear mirrors landed in one
  ship's record only (2W 1D 2L across five of the ten flights, not 4W 3D 3L).
- **The rule:** `--race` is the empire under test and the **hull** picks the seat
  (`Terran/Fed_*` StarFleet, `Klingon/Kling_*` Klingon). The duel's `Empire` field is
  unusable - all 1,235 logged duels say side A "The United Federation", side B
  "Cardassia", whatever is flying. A two-of-ours flight is scored for **both** seats, so
  each design keeps a complete record; `--ours` (default `LLM,LLM-,KL`) now only filters
  the empire's stock ships out of its own table.
- **Labels and designs follow the race:** `LABEL_SETS[race]` and a `--designs` default of
  that race's folder, so `aar.py --race StarFleet --tag lan-` prints `G3a AKIRA LANCE`
  with the 2,860 marginal instead of `G? 29,120`. `line-groups.py`'s `fleet_records` takes
  the race too, so the line table and the AAR quote the same record.

## 2026-12-02 (defence-tech gate: a 32-bay wing dies at PlanetaryDefenseII)

- **The ladder:** same planet, only the buildings that tech unlocks, `bare` preset +
  `buildings=`, `level=4;habitable=28;troops=23;money=0;dock=0`, `seed=41700`, 600 s,
  4 x `LLM-D7 Bomber mk1` = 32 bays (8 = 64, 16 = 128 at PD II/III). Specs
  `specs/stsa-tech-t{0..4}.txt`, `specs/stsa-tech-t{3,4}-{8,16}.txt`, data `/tmp/tech-stsa`.
- **Crossover is `PlanetaryDefenseII` (reach 1 650, 900 shield).** PD 0/150: wiped 34-35 s.
  PD I (300): shield 0 at 59 s, killed 2.19 B people, 1 building. PD II (900): 407 bombs,
  shield floor 507, **zero aimed hits**; 128 bays (1 097 bombs) wipes it at 56 s. PD III
  (1 900): 32 bays floor 1 521, 128 bays floor 322 and ends 426, magazines empty, 16/16 alive.
- **Law:** one bomb = one shield point, regen 1 per 5 s, so a wing needs
  `shieldMax + 0.2 x seconds` bombs against `bays x 104` (D7). PD I ~314, PD II ~914,
  PD III ~1 915 - the measured floors match. Tech raises the bill, bays raise the supply.
- **Mod vs vanilla:** the 7 military building XMLs and the 3 PD techs are byte-identical, so
  the wall is the rules. The D7 carries 104 bombs/hull vs the stock Neutron's 169 (vanilla
  needs ~6 hulls at PD II, D7 ~9) but lands first bomb at 5.6 s vs 28.9 s (outside the 25 s
  `BombingLeadTurns`) and survives PD III at 128 bays where the Neutron wing is wiped.
- **Bombs on the line, same PD II world** (`specs/bb-shield-{2,4,8}.txt`): 2 Bombardiers
  (8 bays) 1 120 bombs, shield 0 at 543 s, not wiped; 4 (16 bays) 1 107, shield 0 at 263 s,
  **wiped 302 s, 4/4 alive**; 8 (32 bays) 1 090, shield 0 at 141 s, wiped 162 s. The 4 D7
  (32 bays) never reached the ground. Delivery is the bay rate (1.9/3.8/7.3 a second); every C9
  ended at ~6 500 of 7 076 ordnance. Working fit: 4 hulls at PD II, 8 at PD III, never one.
- Written up: `specs/stsa-planet.md` (new section), `combat-data/BOMBER-SCENARIOS.md` §19,
  `~/Code/skills/stsa-ship-lab/SKILL.md` bomber section, vanilla half in
  `~/Code/stardrive-ship-lab` (`skill/SKILL.md`, `combat-data/arena-tech-*.txt`).

## 2026-12-02 (G3a Akira Lance: the heavy battery is a bearing upgrade)

- **The build:** `LLM-Akira Lance mk1` = the Spear's 642-cell layout with eight 2x6
  `Fed_PhotonTorpedo_Mk2` swapped for six 3x6 `Fed_HeavyPhotonTorpedo_Mk1` (90 degrees,
  10,000 range), `Combat: Artillery`. Three heavies per rim is the geometric maximum:
  two side by side at y6-11, one in the narrowing band at y12-17. 0 errors, 642/642,
  build 4,554 (Spear 5,061), rung 10,700, key 34,460.
- **No beam, and that is a hard constraint.** `Phasor_Beam_mk3` (3x8, 90) has legal
  origins only in the bow triangle; the one 3-wide x 8-tall run, x10-12 y0-7, is the
  canopy wall. Mounting it costs a `Fed_CanopyShield` (100,556 hp) for **9 dps**
  (56 damage / 6 s). So the Lance carries no beam, `beam_wepons_mk2`/`mk3` (1,250) are
  bought by nothing, and the G3a marginal is 2,860 (heavy photon node) not the plan's
  4,110; line total 75,291 -> 74,041. `line-groups.py` key for the group: **29,580**
  (module-only), label `G3a AKIRA LANCE` added to `FED_LABELS`.
- **The trade:** heavy 264 dps/cell vs Mk2 505, so bow dps 51.0k -> 31.0k, but the
  coverage line's fwd45 goes 2.5k -> 31.0k and range 8,000 -> 10,000. Nominal dps is
  the wrong metric at this rung; bearing is.
- **Flown** (`specs/akira-lance.txt`, tags `lan-`, 10 flights, both ways, 90 s, 4
  installs): 4W 3D 3L. 2-0 over the Kron Warhammer (4,540) at 99.9/47.6 and 100/20.2
  and 2-0 over the C9 Hive (5,129) at 100/78.0 and 100/72.1; 2 draws vs the Spear at
  ~100/98; 2L to the 7,932 C9 Rampage (54%/65%) and 1D 1L to the 8,703 Iron Talon.
  Ceiling ~1.7x its own bill; that gap is the Sovereign's job.
- **A 3M-hp hull cannot be killed by a 51k-dps battery in 90 s.** The Spear-vs-Lance
  pair ends at ~100% both ways, so a head-to-head between two full-plate Akira refits
  says nothing about which gun is better - only that neither is a downgrade.
- **Power holds:** 308 modules, every one `Powered=True`, plant still charged at the
  end; the relay rows from the Spear carry over unchanged.

## 2026-12-02 (bombs on the line: 4 bays on a battleship beat the bomber wing)

- **The question:** a warship with a few bombs "assists" - how much, and does enough of
  them remove the bomber? Measured on `packed`, seed 41600, one arm per spec
  (`specs/bbombs-*.txt`), new design `LLM-C9 Warblood Bombardier mk1` (Rampage +
  4 x `NuclearBombBay2x2` + 2 x `OrdnanceLocker`, 24 of 1,124 cells, 22 credits,
  bomb surface 1.4 %, `Role` still `battleship`, rung 11,280 unchanged).
- **Result:** 8 hulls / 32 bays fired **2,091 bombs**, took the 1,900 shield to 0 over
  ~290 s and **wiped the colony, 8/8 at 100 % hull**. The same 32 bays on 4 `LLM-D7
  Bomber mk1` = **389 bombs**, all dead by 80 s. 1 hull alone = 54 bombs and dead;
  the unarmed Rampage control survived and fired 0.
- **Why it works - the magazine is already aboard.** `OrdinanceMax` 7,076 = 2 heavy
  photon x 500 + 4 tri-torpedo x 1,000 + 4 turret x 450 + 260 lockers + 16; all
  `OrdinanceCapacity` sums into one pool that the bays spend from. A torpedo
  battleship carries 27x a bomber's locker load, so the fit is 22 credits and never
  runs dry (each ship ended at 6,516/7,076).
- **So no, you do not need the bomber hull - but this is not cheaper.** It is only
  cheap because the battleship is bought anyway; 8 C9s to bomb a planet is a fleet
  decision, and it still arrives at 14.0 s (D7 5.6 s) so it never fits the 25 s lead.
  Below squadron strength the fit is a liability (`Bombard` pulls the ship out of the
  line alone). Full write-up `BOMBER-SCENARIOS.md` §18; STSA side
  `specs/stsa-planet.md`; skill updated.

## 2026-12-01 (a bomb is 1 damage: no bomber can strip a colony's shield)

- **The payload, not the bomb count, is the ceiling.** Stock
  `Content/Weapons/Bombs/NuclearBomb.xml` (identical in `/mnt/fire/StarDrive/game/Content`)
  is `DamageAmount 0`, `BombHardDamage 1`, `BombTroopDamage 1`,
  `BombPopulationKillPerHit .025`; `GeodeticManager.DropBomb` subtracts exactly
  `BombHardDamageMax` from the planetary shield, and unshielded `OrbitalDrop`
  spends that 1 on tile and building (10-95% roll vs `Defense`).
- **`packed`'s 1,900 shield is three buildings**: Planetary Shield 600 +
  Planet Fortification 1,000 + Colony Shield 300. A real colony, not a test number.
- **Measured** (`specs/stsa-planet-dmg-{sh100,noshield}.txt`, C9 + 2 K'tinga escort,
  `seed=41600`, 600 s, both `PASS planet`): with `shield=100` the same 48 bombs gave
  **0 aimed hits** and the shield never left 58-100; with the shield buildings removed,
  61 bombs gave 32 aimed hits for **4 hp of 143 building hp** (repaired inside 2 min)
  and killed 0.91 B people (2.16 -> 1.25 B).
- **The fleet's rate is under the recharge.** 1 per 5 s turn = 0.2 bombs/s to break
  even; the best arm delivered 48 in 600 s = 0.08/s, so its shield would never reach 0
  however long it flew. Breaking 1,900 takes ~1,900 bombs; 208 ordnance at 2/bomb =
  **104 bombs a sortie**, 5% of that shield.
- **The vanilla lab already had this at scale, and it is the better citation:** on the
  same `packed` planet 16 `Neutron Bomber Mk2` delivered 1,107-1,515 bombs and still
  ended at 1,900 (floor 405), and 32 wiped the colony at ~87 s
  (`/mnt/fire/StarDrive/combat-data/BOMBER-SCENARIOS.md` §10.1, `def-packed-16/32`).
  Our 48-bomb arm is the low end of that curve, so read the lab doc before flying a
  payload arm and cite it rather than restating the law.
- **For the line:** escort work on a planet is survival, not siege; bombing pays
  against unshielded outposts and population only, and a captured colony comes from
  troops. Written up in `STSA-Ship/specs/stsa-planet.md` ("What a bomb is actually
  worth") and the skill's planet section.

## 2026-12-02 (Akira unblocked by a relay; Spear beats the Klingons at its bill)

- **The Akira blocker was the wrong module.** `BosonTransmiter` is already in the
  content: 1x1 `PowerPlant`, **`Restrictions IOE`**, **`PowerRadius 4`**, 10 draw, 8
  build, "carries power across a ship" - and the mod's own `Akira mk3.design` puts six
  down its nacelles. It is a *wireless* relay: it may stand on an engine cell and light
  a column no reactor can reach, and **relays light each other**, so a chain carries power
  the length of a nacelle. `shiplayout.py` now solves the lit set as a fixed point
  (`power_lit()`, used by `dark_modules()`) and places a relay where no plant reaches;
  relays show up in `plumbing:` and are priced in the design.
- **Verified in the arena, not just the model** (`specs/wip/akira-power2.layout`, tags
  `akirarelay-`): a solar-fed relay on one nacelle and a **four-relay chain** on the
  other gave **every module `Powered=True`**, thrust 1,148,800 exactly as the model
  summed it, `MaxSTLSpeed` 383.8 - against the old probe's 168,000 / 61.5 (engines dark).
- **`LLM-Akira Spear mk1`** (G3, `designs/fed/`, layout `specs/layouts/`, 642/642 cells,
  0 errors): 8x `Fed_PhotonTorpedo_Mk2` down the rims, 6x 360-degree arrays, 6x
  `EnergyPDHeavy`, 2 canopy forward, seventeen 1KW cells, bioplates, **6x `WarpEngine_3x3`
  + 4x `CapEngines`** (5 slots a side, a relay row between each). 50,972 dps, 1,002,200
  thrust, build 5,061, rung 10,700, **0.64 House**.
- **Power draw is its own trap, and the canopy is the culprit.** The first flight of the
  finished ship dealt **zero damage** with `Power` at 0: flow 2,601 against a 5,189 draw,
  of which **3,600 was four `Fed_CanopyShield` at 900 each**. Fix: rear canopy pair -> 1KW
  cells, and the plant -> `small_antimatter_reactor` (110 flow / 300 store per cell, 3,950
  of research behind it). Flow 7,476 / store 20,100 / draw 3,834, plant full at the end of
  every flight. Same swap the C9 Rampage needed.
- **Fed vs Klingon at matched build bill, 32 flights** (`specs/fed-vs-klingon.txt`, tags
  `fkv-`, 90 s, both directions): Cutter 0W1D3L; **Sabre 0-4, Bulwark 0-2, Flak 0W1D1L to
  the D7 Sentinel/Anvil** (its old 4-0 was against corvettes); Halberd and Rampart **2-0
  over the D7 K'tinga**; Bloodwing mk1 2-0 over the Halberd, Bloodwing mk2 holds the Shield
  to a draw and a loss; Warden beats Aegis and Sentinel and only draws the Phalanx; **Spear
  2-0 over the Kron Warhammer (4,540) and the C9 Hive (5,129) at 100% health** and two
  draws with the Phalanx.
- **Tally caveat:** the duel's `Ship.HealthPercent` is not the final health (the Spear's
  reads 1.0 while its last sample is 0.82), so score from `Samples[-1]`, not the ship
  block - `aar.py`'s per-design hp column can read high for the winning side.
- Docs: `specs/federation-line-plan.md` (Spear row + relay/power/ladder sections),
  `specs/line-variance.md` §7.3, `docs/lines.html` (11 of 15 Fed steps built),
  `line-groups.py` label `26720: G3 AKIRA SPEAR`, `build-lines-page.py` now reads
  `fkv-` flights.

## 2026-12-01 (Bomber with the fleet's warships: 8 -> 40-48 bombs, all on the shield)

- **Answer:** a bomber arriving with the fleet's orbiting warships (`escort=`, the
  `Fleet.OrbitWhileTroopsLand` order) delivers **five to six times** what one going in
  alone does. `LLM-D7 Bomber mk1` vs `packed`, seed 41600, 600 s: **8** bombs alone,
  **40** with 4x `LLM-D7 K'tinga mk1`, **48** with `LLM-C9 Warblood Rampage mk1` + 2
  K'tinga. Three runs per arm gave identical numbers. Specs
  `specs/stsa-planet-fleet-{alone,k4,mixb}.txt`, table in `specs/stsa-planet.md`.
- **The mechanism is passes, not bays.** Alone the bomber drops one volley at 5.6 s
  and never re-enters orbit (engines shot: `velocityMax` 1,356 -> 266, `AwaitingOrders`
  at 1,078 units). Escorted it closes to 662, drops 5-6 volleys to 42.7 s and leaves
  at 25-31% hull with a live bay and 112-128 ordnance: the limit has moved from the
  bays to the bomber's own survival.
- **Still nothing reaches the city:** every bomb is a shield hit (0 aimed, 0 building
  damage), shield low 1,858-1,892 of 1,900, full again by 180-240 s. 48 bombs cost a
  peak of ~42 shield against 600 s of recharge (120).
- **Rig lesson - one arm per spec.** The interleaved 6-line version gave 8/52/24 twice
  over: identical repeats, but the same K'tinga escort scored 52 at slot 1 and 24 at
  slot 4. The planet's turns use `SeededRandom(index+1+steps)`, so an arm's line number
  changes the fight; A/B comparisons need one line per spec, run separately.

## 2026-12-01 (Cardassia started: free solar corvette, 4-0 torpedo boat)

- **Cardassia is the third line** (`designs/car/`, `specs/cardassia-line-plan.md`, tags
  `car-`). Theme: a cheap torpedo gunboat - Forced Labour -25% build, Militaristic +
  Eagle Eyed aim, `Car_PhotonTorpedoMk1` (560, 1x4, 2,382 dps, 45 degrees) as the family.
- **No free armour for Cardassia**: `SteelArmorSmall` and `PlaSteelArmorSmall` are DEAD
  for it; the cheapest live plate is `Car_Ceramic_Armor_Small` at 1,550. So the 0-rung
  Dagger is skinned in `PowerSolar` (fills all 44 cells, powers the ship, almost no hp)
  and lost all 6 flights; it is a floor, not a ship.
- **`LLM-Kimal Javelin mk1`** (rung 560, 100/100 cells, build 596): six 1x4 tubes =
  14,289 dps at 45 degrees, **8W 0D 0L in 4 matchups** - the free B'rel, D12 Flak (520),
  D12 Sting (710) and the Dagger. The bow-tip tube positions (x2, x9) cannot be powered,
  so the columns sit at x3-4 and x7-8.
- **`Hull:` is the HullName tag, not the path**: `Cardassian/Car_Kimal` resolves as a path
  and compiles, then the arena aborts with `Warning: Hull=... does not exist`. The tag is
  `Cardassia/Car_Kimal`. Same for the Dagger. A mismatched `Name=`/file name fails the
  same way (`Failed to find ship template`).
- **`line-groups.py` now labels per race** (`--race` picks from `LABEL_SETS`); the old
  dict stays as the Klingon default. Cardassia: 0 = C0 DAGGER, 920 = C1 JAVELIN.

## 2026-12-01 (StarFleet's Excelsior block built and flown; plates and arrays win)

- **Five refits built on the Halberd's 427/450 cells**, all 0-error compiles, all in
  `designs/fed/` and `specs/layouts/`: Rampart (bioplates, key 9,440), Aegis (six 3x3 360
  arrays, 11,500), Sentinel (six `EnergyPDHeavy`, 13,600), Shield (four
  `Fed_ArmoredShield4x4`, 18,200), Phalanx (two `Fed_CanopyShield`, 23,700). Build bills
  3,368-3,850 - the block is House, the Phalanx Lean (0.36), because the rung runs away
  from the yard cost. `specs/fed-refits.txt`, `fed-refits-180.txt`, `fed-phalanx2/3.txt`.
- **What won:** bioplates are the block's best 4,260 - one `Fill:` swap took the Rampart
  2-0 over the Halberd (96.9/51.8, 84.7/83.8). The Aegis's six 360-degree arrays beat the
  Rampart 99.5/70.2 and drew the reverse 89.4/89.5. The Sentinel's six interceptors took
  93 missile kills and beat the Aegis 2-0. The Shield's four armoured 4x4s beat the
  Sentinel 2-0 and split with the 16,360 Kron Warden at 90 s.
- **What did not:** the canopy. The Phalanx draws the Shield (99.2/100, 100/85.5) and
  loses to the 21,310 Bloodwing (94/100, 86.6/100); its 6x6 wall costs two of the six
  arrays and two interceptors, and a rebalance trading two 4x4s back for two arrays lost
  to the Shield 100/61.9. Same answer as the Klingon Aegis: the canopy is a gate to the
  next hull, not a combat step.
- **A 4x4 block fits where four 2x2s do not** - `Fed_ArmoredShield4x4` is 2,155 hp/cell
  but tiles the saucer flanks, which is why the Shield carries four and keeps its belt.
- **G3 onward is blocked on a packer feature.** The Akira (and probably the Sovereign and
  Galaxy) has 3-wide E nacelles separated from the saucer by two *empty* columns, so no
  1x1 plant can reach an engine origin. Probe `designs/wip/LLM-Akira Probe mk1.design`
  (`specs/wip/akira-power.layout`, tags `akiraprobe-`) reported **168,000 thrust and
  MaxSTLSpeed 61.5** against the Excelsior's 365,100 / 93.9 - the engines are dark in the
  game, not only in `shiplayout.py`'s model. Fix is a `PowerConduit` trunk in the packer;
  until then the StarFleet line ends at G2e Phalanx (10 of 15 steps).
- **Line labels now cover both races** (`line-groups.py LABELS`): 210 Oberth, 920 Sabre,
  1,970 Bulwark, 3,030 Halberd, 3,210 Flak, 6,630 Rampart, 8,690 Aegis, 11,310 Sentinel,
  15,910 Shield, 21,410 Phalanx. Keys are module-only, so the Flak prints after the
  Halberd (the cruiser hull sits in the hull column, the turrets do not).

## 2026-12-01 (STSA designs fly against planets; bomb bays are the ceiling)

- **The planet rig works on STSA designs** (`specs/stsa-planet.md`, `specs/stsa-planet.txt`). Fly with
  the **vanilla-built** runner (it has the `planet` verb) against an install's merged Content: run from
  `stardrives/stardriveN/UnitTests/bin/Debug` so the test's `../../../game` lands on the install, and
  point wine at `Z:\mnt\fire\StarDrive\UnitTests\bin\Debug\TestRunner.dll`. The install's own
  `game/StarDrive.dll` (Nov 29) is not used.
- **Three traps, each of which reads as a design fault.** (1) With no mod active
  `IsShipValidForCurrentMod` accepts only an empty `ModName`, so a line design fails as `Failed to
  find ship template` - blank `ModName=` on the install copy only, `designs/` keeps `ModName=Star
  Trek`. (2) `STARDRIVE_TEST_MOD` cannot be used yet: `PlanetScenarioTests` hard-codes vanilla
  `Platform Base mk1-a` / `Eletron Mk1` / `Ling mk1`, and `UseVanillaShips: false` would load them
  only from the mod, which does not ship them. (3) `seed=` pins the planet, not the universe - the
  same seed on a 2-line and a 4-line spec gave different runs, so compare arms inside one batch.
- **Measured, reference run of `specs/stsa-planet.txt` (`LLM-D7 Bomber mk1`, 8 bays, 208 ordnance,
  `seed=41600`):** `bare` 120 s **98 bombs** = its whole 104-bomb magazine (208/2), ordnance 208 -> 2,
  hull 100%, bays untouched; `packed` **8**, `ordnanceMax` 208 -> 22, hull 0.08; `dock=0;money=0`
  **16**, -> 148, hull 0.47; **+4x `LLM-D7 Anvil mk1` escorts 61**, -> 66, hull 0.25, escorts 4/4
  alive, launch-pad ships cleared, shield 1,900 -> 1,898; `spawnat=1100` **16** with `ordnanceMax`
  208 -> **208** (every bay survives, still only two volleys); 3-bay `LLM-B'rel Bomber mk1` **3**;
  `LLM-C9` **0** (no bays - `OrderBombardPlanet` is not a bomb-bay check).
- **The bays die, the magazine does not empty.** `ordnanceMax` is surviving bays plus lockers, and it
  collapses: `NuclearBombBay2x2` is 2,000 hp over four cells (500 hp/cell) against 1,791/cell for steel
  plate, and `Restrictions O` puts every bay on the outer ring, so no plate can cover one. Escorts are
  the only lever that clearly moves delivery and they buy time, not bay hit points.
- **The shield is a rate gate.** A `packed` world recharges 1 shield / 5 s = 12/min; 61 bombs in 300 s
  is 12.2/min, which only just moved it. A bomber rung has to hold ~12 bombs/min sustained to be
  visible at all - bay survival, not magazine, is the design target.
- **Runs are not repeatable line to line.** `seed=` pins the planet, not the universe: two identical
  arms in one batch (`llm-base`, `llm-sr`) gave 8 bombs each but `ordnanceMax` 22 vs 44 and hull 0.08
  vs 0.15. Quote large differences only, and repeat an arm before believing a small one.
- **Other measured facts:** the first volley lands at 5.58 s from ~4,700 units (before the hull has
  closed - `Orbit.InOrbit` is a state flag, not a distance test), and `ShortRange` vs `Artillery` gave
  the same bomb times; `spawnat=1100` first lands at 1.93 s.

## 2026-12-01 (published; C9 power core swapped; StarFleet G2 Halberd built and 6-0)

- **Published**: `STSA-Ship` `787b9ee` and the hub `ea4cd09` are pushed; Pages serves the
  evolved line, the Fed built/planned split and the 36-design pack.
- **C9 power core: one 1x1 filler swap, `NuclearReactorSmall` -> `small_antimatter_reactor`**
  (57 flow / 200 hp / radius 3 -> 110 / 300 store / 1,200 / radius 5). `AntiMatter` costs
  **3,950 through its closure, not the 2,500 sticker**. Measured on the compiled design:
  flow 6,875 -> 12,440, reactor hit pool 105,880 -> 210,880, build 7,520 -> 7,932, key
  50,490 -> 54,440, rung stays 11,280. 4 flights `specs/c9-power.txt` tags `evo5-`: Talon
  2-0 again (95/96 and 80/90), the stock C9 ahead on score one way (77%/61%) and killing the
  command module the other. No flight ends with the guns dark any more (last-sample power
  95k-163k). 54,440 is **180 over the Warbringer's 54,260**, so the bill-ordered table now
  prints G15 after G16; labels are permanent, order is the bill's.
- **Reactor options priced, cheapest first**: `NuclearReactorMed` 2x2 280 flow / 800 hp /
  radius 2 is **free** (Energy); `Fusion Reactor` 2x2 410 / 1,400 / radius 4 is 450;
  `small_antimatter_reactor` 1x1 110 / 1,200 / radius 5 and `AntiMatterReactor` 3x3 1,850 /
  3,450 are both 3,950. Antimatter won on hp per cell, which was the actual failure mode.
- **Excelsior Halberd (G2) built**: `designs/fed/`, rung 1,380, key 4,740, build 2,917,
  427/450 cells (95% - the dark nacelle tips are unusable), **2.11 Gilded**. 18,308 dps, of
  which 16,406 is six 1x3 photon tubes at 45 degrees. **6W 0D 0L** (`fed-halberd-`): destroyed
  the D7 K'tinga (4,780) and its own Miranda Flak both ways, beat the SuQ'Jagh Blaze (1,280)
  1W 1D - the draw is a 90 s timeout at 98% against the Blaze's 30%.
- **Two Fed layout findings**: `Phasor_Beam_mk1` is **3 dps** (15 damage / 5 s, 15 degrees,
  6,600 range), so the plan's four-beam loadout would have been 12 dps for 16 cells - two
  are mounted as a deposit on the mk2/mk3. And the Excelsior nacelle is E at y20-26 and
  y35-40 with I only at y27-34, so with a radius-3 plant only the 2x2 origins y24-25,
  y35-36 and y37-38 are powerable: **six 2x2 engines is the ceiling**, not the ten the
  loadout table asked for. Thrust came from 2x1 `CombatEngine_2x1` in y26/y37: 365,100 and
  0.94M warp instead of 245k / 2.8M.
- Line total is now **135,021 over 33 groups**; `docs/lines.html` (5 built / 10 planned Fed
  steps), `docs/klingon-line.html` (35 ships, 340 flights) and the pack are regenerated.

## 2026-12-01 (the two losers evolved into winners; StarFleet's first four rungs built)

- **Sentinel 0W 4L -> 2W 2L, and it is a different ship.** The lean carried one tri-tube;
  against the Anvil it fired **two shots and dealt zero damage**. Rebuilt with four tri-tube
  bays, two 3x3 10KW cells and **three cockpits** (a Bridge would cost
  `FrigateConstruction` 380 and push the group key 8,190 -> 8,570, past the Anvil's 8,350).
  Build 1,604. It now beats the K'vort 2-0 at 100% health and loses only to the Anvil above
  it. `specs/evolve.txt`, tags `evo-`.
- **Rampage 2W 3L -> 2W 2D 0L, and the cause was command, not guns.** Both C9 flights had
  every weapon silent from t~20 s at 97% health: the single 500-hp cockpit was a kill and
  90 of 106 1x1 reactors died, so the surviving guns lost their local power. A `Bridge`
  (2,700 hp, +6 accuracy, 380 research) + a second cockpit took the disruptors from 24
  shots to 90-115. Closing to `ShortRange` brought the four 7,000-range autoturrets into
  the fight for the first time (144-320 shots, 271-611K). It now **beats the Talon
  (14,781) 2-0** and **draws the stock C9 twice** (both 90 s timeouts, inside 5 points).
  Group key moved 50,110 -> 50,490 from the Bridge.
- **The C9 rung's real hole is the power core.** Best 1x1 plant is 57 flow / 200 hp; the
  stock C9 buys `warpcore_3x3` (5,190 flow) and has ~17,000 flow against our ~6,900.
  `AntiMatter` (2,500) unlocks `small_antimatter_reactor` (110 flow, 1,200 hp) and is the
  one node to price if that rung is revisited.
- **StarFleet's first four steps are built and flown** (`designs/fed/`,
  `specs/layouts/LLM-Oberth*`/`LLM-Miranda*`, `specs/fed-first.txt` tags `fed-`): Cutter
  210 (216 build) split with the free B'rel and lost to the 350 Buckler; Sabre 560 (1,466)
  **beat the Klingon Flak and Sting 2-0 both ways at 100% health**; Bulwark 660 (1,503) and
  Flak 660 (1,595) each beat the Sabre 2-0. `design-bill.py` needs `--race StarFleet` or
  every Fed module reads DEAD and rung 0.
- Pages regenerated (`lines.html` now carries the evolved records and the Fed built/planned
  split, `klingon-line.html` 35 ships/338 flights) and the pack rebuilt.

## 2026-12-01 (retune flown; lines page + downloadable Klingon pack published)

- **The three retuned ships flew, 16 flights, 2 installs, 90 s, both directions**
  (`specs/retune.txt`, tags `rt-`): **K'tinga 6W 0L** (was 1W 5L, 98-100% health in all
  six), **Sentinel 0W 4L** (was 1W 1L - the lean made it worse; the 622 credits of hull
  points were what fought on 262 cells, so reverting is the open question), **Rampage
  2W 4L** (Rom-Hveik both ways at 100%, stock C9 both ways, Talon by 5 points each way).
  A batch record is not comparable with older figures - different opponents.
- **New page `docs/lines.html`** (`tools/build-lines-page.py`): the preliminary per-race
  state - Klingon line (33 groups, 35 designs, 130,691, records), StarFleet's 15 planned
  steps (75,291, nothing built), and the era-4 fillers for Cardassia/Dominion/vulcan
  (built, never flown). Linked from `index.html` nav and the README.
- **Downloadable pack** `docs/packs/stsa-klingon-line.zip` (36 designs: 35 line + the
  era-4 Qeh'Ral carrier) built by `tools/build-pack.sh` from `specs/pack-readme.md`, which
  documents installing them and replacing the mod's own 146-design Klingon roster (keep
  the civil defaults, move the combat files out of `ShipDesigns/`, how to undo).
- Roster page regenerated: 35 ships, 326 flights (only flights newer than each design
  count, so the three recompiled ships dropped their old records); the stale
  `AdvAmplifier` caveat is gone, and the K'tinga/Sentinel/Rampage notes now describe the
  retuned ships.

## 2026-12-01 (retune applied: Rook cut, hull-payers complete, Sentinel/Rampage House)

- **Rook cut.** `LLM-SuQ'Jagh Rook mk1` deleted (design + layout). Its 820 `MissileTurret`
  did not leave the line - the node is in the Missile Bird's own chain, so G7 rose
  2,000 -> 2,820 and the total stayed **130,691 over 33 groups / 35 designs**. What left
  is a 1,071-credit cruiser at rung 4b, the line's one detour-plus-gilded design.
- **K'tinga rebuilt as a complete D7 - the real hull-payer defect.** It built 814 on a
  rung paying 4,400 for the hull, with 6 guns on 262 cells. Now 18 `Kling_PhotonTorpedoMk1`
  + 4 `Kling_DisruptorCannonMk1`, 100% fill, 0 errors, **2,752 build (0.57 House)**. New
  `specs/layouts/LLM-D7 K'tinga mk1.layout` (it had none). Plate stays **steel**: laminate
  would pull `Advanced Materials` into the closure, moving the key 1,520 -> 1,970 and
  sorting the D7 rung after the Bird. Six `BosonTransmiter` relays (radius 4) carry power
  up the neck; keeping them keeps `WirelessPower` in the group as the Bird's bridge.
- **Ironclad needed nothing.** It already mounts 6 Mk1 heavy photons + 4 tri-tubes + 3 PD
  (13 weapons in the log, 5.2M hp, 1,180/1,188 cells). The audit's "no gun" was wrong,
  and `0W 2D 0L` is two 60 s standoffs, not an unarmed ship. 0.58 was already House.
- **Sentinel 1,625 -> 1,003 (0.67 House)**: one 10KW cell and one tri-tube. **Rampage
  7,726 -> 7,410 (0.99 House)**: deleted the two `AdvAmplifier`, a DEAD module (nothing in
  the content unlocks it) worth 384 of build and nothing else.
- **Vanguard refused the trim to ~5,500.** The Ironclad - same hull, canopy and bioplate -
  already builds 7,899, so a 5,500 Vanguard would be the weaker ship at the deeper rung.
  Its 1.35 is the shared-node artifact (0.25 against its own 31,730); Talon stays the
  line's one Gilded rung.
- Line build 79,155 over 130,691 research (0.59). None of the changed ships has flown
  since the retune.

## 2026-12-01 (bomber rungs built; the line labelled Lean/House/Gilded)

- **The line has bombers now - two rungs, zero new research.** `LLM-B'rel Bomber mk1`
  (G1b, key 1,220, marginal 410, build 167) and `LLM-D7 Bomber mk1` (G3b, key 1,640,
  marginal **0**, build 561). Line is **34 groups / 36 designs, still 130,691**
  (`specs/klingon-line-groups.md` regenerated). G2's marginal fell 1,010 -> 600 because
  the bomber rung now pays `Ace Training`; G1's dead end fell 360 -> 140 because the bay
  spends `FigateEngines`.
- **The 410 is a hull constraint, not a bomb cost.** Bays are 360 (`FigateEngines`,
  paid at G1). The extra 410 is `Ace Training`, the gate on `CombatEngine_2x1` - the only
  engine that draws no power, and so the only one that fills the B'rel's aft row: a plant
  cannot sit on an E mount, and every 1x1 `Engine` on y8 is dropped as an unlit stub.
- **Bomber build gate is power.** A `PowerSolar` (O, 1x1) lights one strip and a
  `NuclearReactorMed` must sit on `I`, so two 2x2 bays stacked without a plant between
  them go dark. The D7 rake is four pairs with a solar between each; the B'rel is three
  bays, one of them on its own solar. Both compile 100% fill, 0 errors.
- **`tools/build-bill.py` is new**: build bill per design (module `Cost` sum, before
  Naval Tradition) beside the rung's research marginal, with the posture. Whole line
  79,226 build over 130,691 research (0.59).
- **The labels found drift: six rungs read Gilded, the rule allows one.** Real ones:
  Rook 1.31 (and its 820 `MissileTurret` is a dead end - the forbidden detour+gilded
  combination; cut it), Sentinel 1.08, Vanguard 1.35, Talon 1.71, Rampage 1.03. Torch
  1.35 is an artifact (0.80 against its own 1,010 once the bomber pre-pays Ace Training).
  Keep Talon as the showcase; bring Vanguard to ~5,900 and Rampage to ~7,270; lean
  Sentinel to ~800 (Aegis does the same job at 779 on 8,600).
- **Two hull-payers are not complete ships**: G3 K'tinga pays the 4,400 D7 hull and
  builds 814 with only a filler cannon (1W 0D 5L); G13b Ironclad pays 10,001 of Qeh'Ral
  hull and builds 7,899 with no gun (0W 2D 0L). Dial A says the hull-payer must be a
  complete ship: mount the Sting's photon/disruptor and the paid heavy photons.
- Wrote it all into `specs/line-variance.md` section 7 and SKILL.md (bombers + the
  shared-node caveat). Nothing flown yet - the two bombers have no records.

## 2026-12-01 (the line's two dials: research variance and build cost)

- **The knob is one dial with two independent readings, and the second is the racial
  concept.** Written up at `STSA-Ship/specs/line-variance.md` and summarised in SKILL.md
  section 1 ("Two dials: research variance and build cost"). Research bill = sticker techs;
  build bill = `BaseCost` x `ProductionPace` x (1 + `ShipCostMod`), `BaseCost` being the
  sum of mounted module `Cost` - hulls have no cost tag, so build cost is pure module
  choice. The two do not move together, which is why one percentage cannot set both.
- **Measured build bills for all 34 Klingon designs (module sum, before Naval Tradition
  -20%): 78,498 total, against 130,691 research.** By band: G0-G2 3,336 / 5,450 = 0.61;
  G3-G8b 4,993 / 18,390 = 0.27; G9-G11b 15,157 / 44,340 = 0.34; G12-G16 55,012 / 62,511
  = **0.88**. The yard bill overtakes the lab bill at the top of the line, where capitals
  are fielded. Extremes: Plasma Bird mk2 130 build on 2,880 research (0.05, a refit of
  owned modules); Rook 1,071 on 820 (1.31, rich ship at a poor rung); Talon 8,703 on
  5,100 (1.71); Warbringer 12,656 on 19,570 (0.65, 10,125 after the trait).
- **The luxury is plate and engines, the concept is guns.** Build-bill split on our
  capitals: Warbringer 54% plate / 19% power+engines / 25% weapons; Ironclad 38/29/29;
  Hive 40% plate + 33% hangar; C9 Rampage 73% weapons. So posture is set by filler grade
  and engine size first, by hardpoint count second.
- **Postures, in theme words: Lean / House / Gilded** (under 0.5x, 0.5-1.0x, over 1.0x
  the rung's research bill). Gilded is one showcase rung at the top, never a default; a
  rung may never be research-detoured *and* build-gilded at once; and every rung keeps a
  Lean variant, because with `DisableShipPicker` the AI fields the cheapest researchable
  design - Lean is what it builds in numbers.
- **The dial is the detune lever and it moves both ways**, which is why it is written in
  story words rather than percentages: "too hard" = drop the stuck band one posture and
  add a bridge design on the hull already owned; "too easy" = raise that band one posture
  and add its second gun family. Never raise research cost to create difficulty - that
  only lengthens the wait. Detune by posture, never by damage: a weaker ship is a cheaper
  ship, not an unpowered or wrong-arc one.
- **Dial A schedule by rung bill:** detour cap 50% of the rung's own bill and one node
  under 2,000; 35% at 2,000-10,000; 25% and scheduled roles only at 10,000-30,000; zero
  on the top two rungs. Detour = nodes no later design mounts (pure delay); bridge = nodes
  the current or next design mounts, bought early on an owned hull (delay converted into
  strength). Anti-jump: no rung over 2x the previous bill, and when the hull chain alone
  breaks it the rung must be a complete ship on that hull.
- **The Klingon line against the dials:** G2 1,010 -> G3 4,800 is the one real jump (D7
  hull 4,400 before any gun); Rook 1,071 build at a 820 bill is the rich-ship-at-a-poor-
  rung case; Talon 8,703 and Vanguard 7,887 are the Gilded pair, which makes G13b and G15
  Lean; Hive costs 5,129 to build for one design on a 11,300 dead carrier branch; the
  dead-end list (G1 360, G1a 600, G2 600, G4 530, G4b 820, G6 1,740, G8 2,000, G11a
  11,300, G11b 2,150, G13b 2,501) *is* Dial A's bill, and G1's 360 is the bomb-bay gate
  (`FigateEngines`), so the bomber rung is its zero-research fix. Bombers belong at G1-G3,
  just above the combat ship of their rung in bill so the cheapest-bill picker does not
  make them the default pick.

## 2026-11-30 (design knobs: what we set, what the race sets)

- **Ship production cost is empire-derived, not design-authored.** `ShipDesign.GetCost`
  = sum of mounted module `Cost` x `ProductionPace` x (1 + `Traits.ShipCostMod`), with
  platforms/stations x0.7; a `.design` can override the whole sum with `FixedCost=`
  (only the Dyson Swarm Controller does). Trait values: Starfleet Standards **+25%**
  (StarFleet), Naval Tradition -20% (Klingon, Dominion, Vulfen, Kulrathi, Draylok),
  Forced Labour -25% (Cardassia), Drone Shipyards -30% (FreeBorg). Race data is the
  mod's, not ours; the design-side lever is module choice and mass.
- **The design set does the line focusing, because the switch is off.** With
  `EnableShipTechLineFocusing: false` + `DisableShipPicker: true`, research runs
  `UseShipTechProgression`: cheapest researchable design's non-hull techs, plus a hull
  tech when a design has "only hull left" and the hull fits in `TotalPopBillion` turns;
  designs more than one hull tech away are ignored. Ordering the design set (module
  reuse, small bill steps, no single-use techs) is the only lever in play.
- **Measured contrast (2026-11-30, throwaway `/tmp/technest.py`):** vanilla's 170
  priceable Human designs are bought out of 68 techs with 16% of sticker spend off the
  top ship's path. STSA's own Klingon folder is 95 designs of which only **22** are
  priceable - 70 mount modules no Klingon tech unlocks (`Amplifier` x38,
  `AdvAmplifier` x27, `CompositeAlloys*`, `Ceramic Armor*`, `Fighter_Shield`) and 3
  use unlocked-nowhere hulls; those 22 touch 81 techs with 42% off the top ship's
  path. Our 51 designs touch 68 techs with 53% off `KL Negh'Var Warbringer mk1`.
- **Bombers are a free rung with expensive rules (2026-12-01):** `NuclearBombBay2x2` is gated
  behind `FigateEngines` (360) with an empty `<Type>`, so every people gets bomb bays in era 1, and
  the lockers come free with `SpaceWeapons`. Design discipline is the cost: a bare bay fires one
  bomb (`Ordnance > 2` strict), 16 cheap 32-bay Maggots delivered 254 bombs vs 652 for 4 armoured
  Neutron Mk2 (both ~0.20/credit), 8 Maggots only 4, and the armoured hull delivered 0 with
  long-range buildings intact. Troop economics: on `packed`, 30 troops landed 23, injury took 115
  of 300 HP, and the rest died killing one defender - bomb the garrison first. Our 51 Klingon
  designs contain **no bomber-role ship** (22 corvette, 12 frigate, 6 capital, 6 cruiser, 3
  battleship, 1 troopShip, 1 carrier).
- **Off-path is a per-rung budget, not a line total (measured 2026-11-30 on our 51
  Klingon designs, by bill):** rungs 1-25 spend 17,431 on new techs, 13,150 of it
  off-flagship (75%); rungs 26-51 spend 106,871 with 32,400 off (30%); whole line
  45,550/124,302 = 37%. Cumulative share peaks mid-line (13% at rung 5, 75% at rungs
  25-26, 37% at the flagship) because the 16k-78k hull bills land late. Biggest single
  detour is the carrier branch at rung 42 (Titans, Shuttlebay_5x9, BattleRaiders,
  FighterTheory = 17,800) against neighbours of 21,601-32,621 - one rung's bill.
  Six single-use techs total 18,400; `crusier_dock` 4,250 is an avoidable dead end.
- **Line focusing on is a tie-breaker, not a rescue.** Flipping
  `EnableShipTechLineFocusing` adds stickiness (`BestCombatShip` until buildable) and
  `techRatio = researchDepth / techsResearched`, but at game start every design knows
  the same few techs, so the ranking is by bill either way (same top six, and both
  simulated modes reach the same ship for 75 techs / 119,790). The walk simulator is
  approximate (no ±10% randomize, no weapon-tag weights), so read it as "no measured
  difference", not "proven none".
- Wrote both into SKILL.md section 1 ("Design knobs: what we set, what the race sets").

## 2026-12-01 (StarFleet line planned, not built)

- **Crew level is `Ship.Level` (0-10), and a bridge does not add to it.** Initial level
  comes only from race data - `BonusFighterLevels` (fighter/corvette/drone),
  `BaseShipLevel`, `RoleLevels[role-1]`, plus AI difficulty `ShipLevel` - and after that
  only kills (`AddKill`, one equal-role kill ~ one level, scaled by `ExperienceMod`).
  The level is worth a lot: aim is `(crew + Militaristic)^2 + TargetAccuracy` and error
  is `max(baseError/(aim+5) - 16, 0)`, so a 2x6 photon (~1,140 base error) goes from an
  error radius of ~87 at crew 0 to ~16 at crew 5 and 0 at crew 10; level 5 also unlocks
  acceleration-predicting targeting. Turn +5%/level, repair +20%/level, tracking slots
  `1 + TrackingPower + Level`.
- **Command modules are fire control, not crew.** A powered one sets `HasCommand`
  (without it engines are disabled); its `TargetAccuracy` defaults to `TargetTracking`,
  so Cockpit 1x1 = +2, Bridge 2x2 = +6, CIC 4x4 = +10. Accuracy takes the max across
  modules (no CIC stacking), tracking sums; the mod's `Astrometrics_3x3` is +18 tracking,
  no accuracy. Bridge/CIC/Cockpit also repair 500/1,200/200 and count as a "bridge"
  critical hit.
- **Race crew-quality levers:** race XML `BaseShipLevel` (only Remnant 3),
  `BonusFighterLevels`, `RoleLevels`, `ExperienceMod`; traits `Militaristic` (+1 aim,
  not a level) and `Eagle Eyed` (`TargetingModifier 0.2`). Klingon/Cardassia/Romulan/
  Vulfen have both, StarFleet neither. The only crew tech in the mod is `Ace Training`
  (410): +2 fighter levels and +2 corvette/drone role levels, retroactive (+2 to owned
  ships); a corvette built afterwards reads both, so it starts at +4. `ShipRoleLevels` and `Ship Experience Bonus` are understood by
  `TechEntry` but unused, so a race-specific ace-pilot tech is a content addition.
- **Federation line planned at `specs/federation-line-plan.md`: six hulls, fifteen
  research steps, 75,291 total** (off 19,070 / def 22,880 / sup 2,960 / hull 30,381).
  Plan only - no `.design` files, nothing flown (another rig run had the memory).
  Hulls: Oberth 100 -> Miranda 480 -> Excelsior 1,380 -> Akira 4,880 -> Sovereign
  11,380 -> Galaxy 23,881; Defiant, Intrepid, Constellation, Steamrunner and Nebula
  skipped because a bigger hull sits at the same or lower reach.
- **Findings that shape it:** `Fed_frigate_shealds` is FrigateModule-only (9,436
  hp/cell but illegal on a capital); organic bioplates (18,810 hp/cell @4,260) beat
  composite and crystal, and ablative ship plate (20,652 @19,330) is worse than
  organic crystal (25,080 @9,360); 4x4 engines have zero legal origins below the
  Sovereign and 3x3 none below the Akira; phasor beams are 15/45/90 degrees, so the
  wide arcs come from the cannon family (90/180/360/180); the Galaxy hull chain is
  19,001 through `Battleships_2` + `networked_Systems`.
- The C10 theme is written into SKILL.md section 1, so the next session builds to it
  instead of re-deriving it.
- **Orion Syndicate is not playable.** Its race file is `<Faction>1</Faction>` plus
  `IsPirateFaction=true` (as are Corsairs, Draugar, Remnant, Revoran and Unknown), so
  `ResourceManager.LoadEmpires` files it under `MinorEmpires`; the race picker and the
  opponent picker both iterate `MajorRaces` only. It has no `TraitSets` and borrows
  `Human`'s diplomacy dialogs. In play it exists only as the pirate faction with the 13
  ship slots named in its file (16: `PirateSlaver`, `PirateFighter`, `PirateFrigate`,
  `PirateBase` and `PirateStation` in basic/improved/advanced, plus `PirateFlagShip`).
- **Faction empires do not research at all - their progression is scripted.**
  `Empire.Update` guards the whole research tick with `if (!IsFaction &&
  !data.IsRebelFaction) Research.Update()`, and `EmpireAI.Update` runs the planners
  (`RunResearchPlanner`, economy, expansion, diplomacy) only for non-factions. What a
  faction gets instead: `Pirates.AdvanceInTech(level)` only bumps fuel cell / FTL drain /
  salvage speed / `BaseShipLevel` (no techs), and `AdvanceInShips(level)` adds the named
  improved `PirateFighter`/`Slaver`/`Frigate` at levels 5-7 and advanced at 8-10. The
  ships themselves arrive through `Pirate*` goals (raid, base, station, flagship) - event
  driven, never yard production. `FactionShipsWeCanBuild` also skips the tech gate
  entirely: it adds every design whose `ShipStyle` matches `Traits.ShipType`. So an Orion
  line would be a list of the 16 name slots, not a research ladder.
- **No hull carries a description.** A `.hull` is `VisibleName`, `Role`, `Style`,
  `Size` and slots - there is no text field to fill. Canon history therefore lives in
  our docs: `specs/federation-line-plan.md` now has a "What canon says about these
  names" section for the six plan hulls. The mod's `Role=` wins where canon disagrees
  (Oberth is a science vessel, `corvette` here; Akira is a heavy cruiser, `battleship`).

## 2026-12-01 (buys split three ways; G13a Bloodwing mk2; carriers capped by their wing)

- **`line-groups.py` reports the module marginal in three baskets** - `buy off`,
  `buy def`, `buy sup` - beside `new mod` (their sum) and the hull column. A node is
  filed by the modules it unlocks, weighted by footprint, so `FighterTheory` is
  support (a 12-cell bay) rather than offence (a 2-cell cannon), and PD weapons are
  defence. Line totals: offence 44,100, defence 34,540, support 13,570 = 92,210.
- **Every bought node carries the next group that mounts it** (`Heavy_Shields:1500>G10b`);
  no arrow means dead end. It is the "is my pre-hull buy wasted" signal: the fix is
  to move a later node forward, not to drop the module.
- **G13a Bloodwing mk2 added at 25,310** (Fek'Lhr refit, `Advanced_Torpedos_mk2`
  6,860): the `Cruisers_2` 4,000 hull dead end goes to 0 and the Talon's step falls
  11,960 -> 5,100. Line still 130,691, now **32 groups / 34 designs**. Flown
  1W 1D 0L - beats the mk1, draws the 25,870 Ironclad.
- **Carrier upgrade measured and rejected.** `LLM-C9 Brood mk1` (C9 hull, Mk2
  photons, crystal, cruiser wing) at key 46,030 with zero new research lost 0W 0D 4L
  to the Talon and Rampage. The duel's `Carriers` block shows why: the 6x12
  `crusier_dock`, `Shuttlebay_5x9` and `FighterBay` all launched the same
  `D1 Raptor mk3` - 88k damage of ~10M, 727k taken. `MaximumHangarShipSize` and
  `PermittedHangarRoles` are not what the launch resolves against. The wing *design*
  does resolve (the spec's 4th column works for fighter-role craft), so a carrier
  step needs a stronger Klingon wing design, not a bigger dock. Kept off-line in
  `specs/wip/`.
- Page rebuilt: 34 ships, 360 flights (`docs/klingon-line.html`).
- **The line list is saved at `specs/klingon-line-groups.md`**, written by the new
  `line-groups.py --md`: the 32-group table (three buys columns, dead-end, designs
  and records) then one `### G...` block per group with its arrowed buys. Danny
  wants it appended to as rungs are added, not reflowed.

## 2026-11-30 (defensive increments and support vessels; 31 groups, 130,691)

- **Three defensive steps now sit under the Sting: G0a Buckler 350
  (`Energy_Shielding`, one 2x2 1KW cell), G0b Rampart 450 (laminate armour +
  six free fighter shields), G0c Flak 520 (six `LaserCannon` interceptors).** All
  three buy a node a later group already paid for (G10a, G2, G11b), so the total did
  not move; the Sting was renumbered G0b -> **G0d** because a bottom insert cannot
  sort in front of a letter already in use.
- **Two support vessels added, and those are branches that do cost research:**
  G1a Legion 1,100 (D10Riskadh troop transport, two assault bays + two barracks) and
  G11a Hive 13,180 (C9 carrier: `crusier_dock` + four `FighterBay` +
  `OrdnanceSupplyBay`). Total 118,291 -> **130,691 over 31 groups / 33 designs**
  (module 92,210 + hull 38,481). Hive's fill is laminate on purpose: organic crystal
  put its closure above 21,000 and in front of the line's own armour step.
- **`line-groups.py` has two new columns**: `def sh/hp/pd` (shield power, armour hit
  points, PD-tagged mounts, cells counted) and `supp cv/sup/trp` (hangar cells,
  supply bays, troop bays/barracks). Placements are read from the `.design` lines and
  the footprint is `w,h` with a comma, not `w x h` - parsing it as cells was the bug.
- Flown both ways (`specs/support-def.txt`, tags `def-`, `sup-`): Buckler 2W 0D 0L,
  Rampart 1W 0D 1L, Flak 0W 1D 1L, Legion 0W 0D 1L, Hive 0W 1D 0L vs the 4,780
  Hammer with `hangar -/-/4` (the bays launch). The page is 33 ships / 355 flights.

## 2026-11-30 (LLM- naming rule; the after-action report is the ladder)

- **The line is now 26 groups over 28 designs; total still 118,291.** Seven
  intermediates added (`specs/layouts/`, `specs/gaps.txt`): G0b Sting 710 (D12Brel,
  photon + cannon), G4b Rook 2,620 (SuQ'Jagh, MissileTurret), G8b Harrier 5,630
  (D7, Advanced_Torpedos), G10a Sentinel 8,190 (D7, Heavy_Shields), G10c Aegis
  10,760 (D7, canopy + armoured shield), G11b Warden 16,360 (Kron, kinetic
  disruptor + tri + HPT1), G13c Vanguard 31,730 (Qeh'Ral, HPT Mk2). Each buys nodes
  a later group needs, so nothing was added to the total.
- **Records, flown both ways against the neighbouring groups** (tags `gap-`): Rook
  1W 1L, Harrier 0W 2D, Sentinel 1W 1L, Warden 1W 1D, Vanguard 0W 2D, Aegis 0W 2L,
  Sting 0W 2L. Aegis and Sting lose to their *cheaper* neighbour: a canopy on a
  262-cell frigate is not worth 5,500 without guns, and one tube does not beat the
  free B'rel. That is the honest shape of those two rungs, not a bug.
- **`tools/line-groups.py` prints `ships` (was `n`), `dead-end` and win-draw-loss.**
  dead-end = this group's marginal nodes that no later group uses, priced: G15
  14,020 (autoturrets + Titans), G16 19,570 (Negh'Var hull + biomech armour), G13
  4,000, G10 1,600. `--no-flights` skips the duel lookup; `aar.py` gained the same
  dead-end column.
- Gaps still wide, each one node family: G14->G15 6,420 (AutoTurretsMk3+Mk4),
  G15->G16 4,150 (Negh'Var hull chain), G12->G13 2,460 (Fek'Lhr hull chain). Every
  other gap is under 1,000 and is one or two techs.

- **Every design an agent builds is named `LLM-...`** - the file name and the `Name=`
  field. The 21 line designs and the four E4 ships were renamed from `KL ...`; layouts,
  the five flight specs, `specs/e4-ships.md`, `docs/designs/` and the roster page moved
  with them. The E4 batch lives in `designs/e4/`, so `designs/*.design` is the line.
  Logs written under `KL ...` still count as ours (`LLM-`, `LLM `, `KL ` prefixes).
- A second session renamed the same files mid-edit and left the five specs with both
  directions of each pair concatenated on one line; repaired by splitting on the
  repeated opponent. All 108 flight lines are 3-field and every `LLM-` name resolves.
- `tools/line-groups.py` exposes the pricing as a `Ladder` (`chain`, `cost`, `row`,
  `groups`, `marginals`) that `tools/aar.py` imports, so a flown ship's group and
  marginal are the line's. Both print line records and a `dead-end` column: research a
  group buys that no later group needs. Line unchanged: 21 designs / 19 groups / 118,291.
- `aar.py` default output is the ladder table - group, ships, designs, new mod, new
  hull, new all, dead-end, record, PD, hangar - then the per-opponent detail. `--band`
  is gone; `--ours` defaults to `LLM-,LLM,KL`. Four capitals: 6W2D6L / 9W1D0L /
  12W0D2L / 3W8D1L, PD 42/98/81/56, all `modules +0`.
- Not done: the installs' `ShipDesigns` still hold the `KL` files; a flight with the
  new specs needs the `LLM-` designs copied in first.

## 2026-11-30 (two intermediates added: G10b Anvil, G13b Ironclad)

- The Klingon line is now **19 groups / 21 designs**. `KL D7 Anvil mk1` (D7 hull, key
  8,350, 5,560 new module nodes: Mk2 photon torpedo, 10KW heavy shields, frigate
  shealds) sits between KVORT 6,320 and HAMMER 11,210 and cuts the Hammer's marginal
  8,420 -> 2,860 (the 4,480-reach heavy photon tube alone).
- `KL Qeh'Ral Ironclad mk1` (Qeh'Ral hull, key 25,870, 9,100 new nodes: canopy shield,
  platform armour, organic bioplate) sits between BLOODWING 21,310 and TALON 43,690;
  the Iron Talon's marginal 26,920 -> 17,820 (prototype armour, Mk2 heavy photon, Mk2
  tri-tube). Both reuse a hull already on the line, so no new hull nodes and the line
  total stays 118,291.
- `tools/line-groups.py` is the committed grouping report, labels G0..G16 including
  G10b/G13b; skill section 9 records the format (key = module-only closure, marginal =
  nodes in no earlier group, labels permanent, cut-only-where-nothing-later-needs-it).
  `docs/klingon-line.html` regenerated (21 ships, 257 flights).
- **Neither intermediate has been flown** - compiled 0 errors and billed, nothing more.
  The Ironclad fills with `Kli_Organic_Bioplates_Small` (12,210 hp/cell), which carries
  the same platform/station role flag as the crystal plate the Talon and Negh'Var use.
- Layout trap on the D7: `Kling_PhotonTorpedoMk2` (2x5) needs all-outer cells and the
  D7's O bands are thin - only x4-5 y14-18, x14-15 y14-18 and x16-17 y18-22 hold a tube,
  and the neck cannot power a second 2x5 flak, so the Anvil carries one.

## 2026-11-30 (after-action report: rung vs bill, and what the C9 really fought)

- `tools/aar.py` is the after-flight report. It reads the duel JSONs, keeps the
  newest run of each tag, groups our designs by rung, and prints one row per
  opponent: role, rung, `excl` (node costs for techs we need that it does not),
  flights, W-D-L (last-sample health, +-5% draw), PD kills (`MissileKills`) and mean
  final health. Hangar kills/captures are **not logged** by the harness, so the
  column prints `-/-/n` (launches only). Skill section 7 documents the format.
- **The "seven times the research" line was a units error.** `81,540` was era-scan's
  bill for the stock `C9Warblood mk1`; tech-line's rung is 12,150 (ours 11,280) and
  its bill 147,540 (ours 119,330). The C9's only losses are to a near-peer, and at
  rung 1.6x+ (BirdOfDeath mk4 18,750, Kulrathi-Protector 23,781, C9Warblood mk2
  28,350) it went 2-0 each. Skill section 6 is corrected.
- The specs' "same bill" opponents are era-scan bills, not rungs: Leviathan mk2
  rung 1,850, Romulan-Rom-Hveik 2,210, dominion LIGHT CRUISER 3,210, and the
  Kulrathi/Ralyeh Prototypes 1,280 (3 techs, mostly dead modules). The C9's 2-0s
  there are floor tests. `Klingon-S-5 'TuluH mk3` is a **station**, and it beat the
  Fek'Lhr 2-0.
- Latest records as measured by the report: Fek'Lhr 6W 2D 6L, C9 12W 0D 2L,
  Qeh'Ral 9W 1D 0L, Negh'Var 3W 8D 1L (the skill's Qeh'Ral row said 8W 2D 0L).

## 2026-11-30 (four capitals recompiled and re-flown clean)

- After the `shiplayout.py` fixes, all four layouts were recompiled (0 errors) and
  re-flown: 50 flights, 14 Fek'Lhr / 14 C9 / 10 Qeh'Ral / 12 Negh'Var, both directions,
  90 s cap, against the bill-matched opponents in `specs/{feklhr,c9-warblood,qehral,neghvar}.txt`.
  Every flight PASSed at ~2.0 flights/s; 0 unpowered modules on all four ships and every
  `Weapons` list non-empty.
- Records unchanged: Fek'Lhr 6W 2D 6L, C9 12W 0D 2L (both losses to the mod's own
  `C9Warblood mk1` at 81,540, seven times its research), Qeh'Ral 9W 1D 0L,
  Negh'Var 3W 8D 1L. Score on the last sample's `HealthPercent`, +-5% = draw.
- **The Negh'Var is a stationary platform.** 1,282 modules, 9.69M mass vs 4.82M
  thrust => `MaxSTLSpeed 0.497`, `TurnRadsPerSec 0.0006`; it still wins standoffs
  because 10-25k opens inside its tubes. Qeh'Ral 632 STL, C9 505, Fek'Lhr 453.
  Armour filler is mass - check `MaxSTLSpeed` in the duel's ship block.
- C9 still bills 11,280 with `DEAD: AdvAmplifier` in its legend: it powers and fires
  in the arena, but no tech unlocks it, so the real yard cannot build this design yet.
  Swap it before calling the C9 flyable in-game.
- Designs must be copied into each install's `game/Mods/Star Trek/ShipDesigns/klingons/`
  (and `game/Content/ShipDesigns/klingons/`) before flying; the rig reads the install,
  not `designs/`. Duels land in `stardrives/stardrive{1..4}/combat-data/duel-*.json`.

## 2026-11-30 (four Klingon rungs built and flown; armour is the hull)

- Built by layout -> `tools/shiplayout.py` -> design -> flight, all at their rung and
  0 errors: `KL Fek'Lhr Bloodwing mk1` (6,600), `KL C9 Warblood Rampage mk1`
  (11,280, rev3), `KL Qeh'Ral Iron Talon mk1` (14,781), `KL Negh'Var Warbringer mk1`
  (23,781, rev3). Layouts in `specs/layouts/`, specs `specs/{feklhr,qehral,neghvar}.txt`.
- The armour filler is the hit pool, not the hull: `Kli_Organic_cristal_Small` is
  16,280 hp/cell at rung 9,150 (vs 1,791 for the default laminate at 450), and
  `Kli_ablative_armor_Small` is 32,560 at 19,720. The C9 went 1.1-1.5M -> 6.1-8.1M
  hull points and 8-6 -> 12-0-2 with the same weapons; the Negh'Var reaches 23.1M.
  Use `Fill:` in the layout header. Fek'Lhr cannot: at a 6,600 hull every better
  plate is priced above it.
- Arcs decide dps: over 36 capital flights a 180-degree 3x7 tube fired 7-9x a fight,
  a 60-degree beam 3x, and 7,000-range turrets/360-cannon essentially never. Capital
  batteries are photon tubes first; beams are bow-run flavour.
- `Winner`/`EndReason` in the duel JSON contradict the samples (98.9% vs 83.7%
  reported as "defender destroyed"). Score on the last sample's `HealthPercent`;
  margin inside +-5% is a draw. 90 s cap => the top rung mostly draws.
- `tools/design-bill.py --cost UID...` prints a hull's or module's rung.
  `tools/shiplayout.py --runs HULL` prints the hull rows as x-runs (the design view)
  and now resolves a hull file by its `HullName` tag (`Negh'Var Class revised.hull`
  is `Klingon/Kling_NeghVar`).
- Records on final health: Fek'Lhr 6W 2D 6L, C9 12W 0D 2L, Qeh'Ral 8W 2D 0L,
  Negh'Var 3W 8D 1L. Only the mod's C9Warblood mk1 (81,540) beats the C9.
- Trap: editing `tools/shiplayout.py` with in-place replace corrupted it once
  (a duplicated f-string); `python3 -m py_compile` is the cheap check after edits.

## 2026-11-30 (instrumentation knobs written down)

- `specs/instrumentation-knobs.md` lists every knob the headless rig and the layout
  compiler expose - harness env, `arena-parallel.sh` positionals, `.layout`
  directives, and the read-side query tools - with the default and what each one
  allows. Checked against source, not the comments.
- Two knob defects found while writing it: `STARDRIVE_COMBAT_BOARD=2` is **inert**
  (`ForcedBoarding` is `== "1"`, and the gate print is called from inside the forced
  path), and `BOARD=1` already prints the 2 s / 30 s gates by itself. A spec line's
  4th column (wing) overrides `STARDRIVE_COMBAT_WING`; the parallel rig sets no wing,
  so a batch without one is hull-only.
- `specs/feature-request-combat-logging.md` is the submit-ready upstream issue
  (TeamStarDrive/StarDrive): log every combat outcome behind `GlobalStats.VerboseLogging`
  - `SHIPDIED` (`Ship.Die`), `MODULEDIED` with grid cell and critical flag
  (`ShipModule.Die`), missile interception, carrier launch, boarding, troop landing on
  hull and planet, planet capture, and the refusing gate in `AssaultShipCombat.cs` (7
  early exits). ~9 lines per event type, no behaviour change.
- The switch matters: `Log.Info` is `[Conditional("DEBUG")]`, so it is compiled out of
  a release build and can never reach a player's log (`Log.cs:616`; `VerboseLogging`
  forced on under a debugger at `:143` and in DEBUG at `GlobalStats.cs:397-399`). The
  ask is `Log.WarningVerbose` (`:637`, gated on the persisted option at
  `GlobalStats.cs:394`).
  Both death lines need the killer weapon cached at hit time - the projectile is
  stripped of its weapon before the target dies, and a sourceless blast clears
  `LastDamagedBy` while leaving the cached weapon alone.
- Submitted 2026-11-30 as TeamStarDrive/StarDrive#568, title
  `[ENHANCEMENT] Add verbose logging for combat outcomes`. `gh` is `crunchygremlin`,
  which can open issues but not label them (`AddLabelsToLabelable` forbidden - no
  triage rights), so the `[ENHANCEMENT]` title prefix is the only category marker.
- The harness (`UnitTests/Ships/CombatDataCollectionTests.cs`, `STARDRIVE_COMBAT_BOARD`)
  does not exist on `origin/main` (fork 49 commits ahead), so the ask is game-side only;
  the earlier boarding-only draft was folded in and deleted.

## 2026-11-30 (layout compiler, arcs, and the torpedo wall that lost)

- `STSA-Ship/tools/shiplayout.py` is the new build path: a `.layout` file lists blocks
  as `<letter> <x0>-<x1> <y0>-<y1>`, and the compiler derives the placement list,
  checks every span against the module's native size, fills the hull (armour outer,
  reactor inner, small engine on E mounts), simulates Ship_PowerCalc's strips, adds a
  plant wherever a mount would be dark, and prints dps by bearing. The design is mine;
  translating it and plumbing it is the script's. Hand-written x/y lists are retired.
- The compiler is now the documented build path in the ship-lab skill (section 4): the
  `.layout` format, the `--dry` / `--map` / `--fits` loop, what it checks and what it does
  not (no tech price, no dead-module check, no role derivation - `design-bill.py` after it).
  `--new HULL` was added to `shiplayout.py`: it writes a starter `.layout` from the hull
  file - header, filler legend, and the hull's cell map as comment rows - because
  transcribing a capital's grid by hand is where the build lost its hour.
- `AdvAmplifier` compiles fine and is **dead**: no tech in the content unlocks it, and
  it is what `design-bill.py` prints in its `DEAD:` column for the C9 layout. Compile,
  then bill, then fly.
- The C9 layout now compiles clean: 725 placements, 1122/1124 fill, 4.03M thrust, 6
  kinetic disruptors, 4 PD, 2 heavy photon + 4 tri-torpedo, 8 shields + canopy. The
  other three capitals compile too: Qeh'Ral 790/1180 (99%), Fek'Lhr 276/438 (100%),
  Negh'Var 1246/1664 (100%), all 0 errors.
- **Tested on the largest hulls.** Scaffold + cockpit/sensor/tiled 2x1 engine run: 0
  errors in 0.13-0.18 s on `Draylok/Aferka` (106x110, 4,978 cells), `Vulfen/Type XVI`
  (64x133), `Behemoth`/`Borg_Cube` (4,096), `Queen01` (108x109), `Protector`, `Scarlet`,
  `Eldritch`, `Fed_StarBase`, `Negh'Var`, `Qeh'Ral`, `Fek'Lhr`. All 352 hulls' scaffolds
  equal `--map` and every scaffold `Hull:` resolves back to its own grid.
- **Four bugs that test shook out.** (1) Hulls are addressed by the `HullName` tag, not
  the file name - `ShipDesign.Hull = hull.HullName` and `ResourceManager.HullsDict` key
  on it - and 71 of 352 hulls are filed under another name (`Negh'Var Class revised.hull`
  is `Klingon/Kling_NeghVar`); two tags even collide with another hull's path
  (`Misc/Station` is `Shipyard.hull`'s tag, `Remnant/Remnant Mothership` is
  `Remnant Custom Carrier.hull`'s), so the lookup is tag-first. (2) A compile with errors
  used to write anyway - a 117-error Aferka design landed next to a good one - now it
  prints `not written` unless `--force`. (3) A module on an empty hull cell said "outside
  hull"; it now says "is an empty hull cell". (4) `c -2 8` said "not a number or lo-hi";
  now "is negative". Scaffold names are sanitised (one VisibleName is `Orion
  Syndicate/Torotha`, which would make a directory and an unmatched `.design` name).
- Missing `XSize`/`YSize` means 1x1: `Engine`, `OrdnanceLockerSmall` and `WarpEngine_1x1`
  carry no size tags, which is why the older reader never found them.
- `Restrictions=IO` means "outer or inner", not "both". `NuclearReactorSmall` is `I`, so
  it cannot sit on a flank's outer cells at all - outer bands need `PowerSolar` (O,
  radius 1) relays. The power plan therefore decides where a capital's guns can go.
- Arc is a design variable: `torpedo_bomb_mk1` 30 degrees, `Klingon_kenetic_disrupter`
  60, `auto_turets_mk2/mk4` and photon torpedoes 180, `Kling_DisruptorCannonMk3` 360.
  Only a 360-degree mount can answer a stern attack.
- **Beams beat torpedoes at capital level.** First C9 flight: eight 30-degree bomb tubes
  never fired and both heavy photon tubes' shots were shot down before landing, while
  the stock `C9Warblood mk1`'s `Klingon_kenetic_disrupter` landed 739,194 in the same
  90 s. The dps model (DamageAmount x Salvo / FireDelay) is sound for projectiles but
  underrates beams ~30x - fly beams, never rank them by that number. `EnergyPDHeavy`
  (2x2, arc 120) is mandatory against torpedo fire, and `Kli_CanopyShield` (3x6,
  153,000 shield power) is where the stock C9's 2.55M hp comes from.
- `STSA-Ship/tools/design-bill.py` prices a whole `.design`: rung = max(hull, modules).
  `KL C9 Warblood Rampage mk1` lands at exactly 11,280; `KL Kron Warhammer mk1` at 4,950
  (hull 4,780) because of `Kli_ArmoredShield4x4`.
- Measured 2026-11-30 at its own bill: beat `dominion LIGHT CRUISER MK1` (13,660) and
  `Leviathan mk2` (9,810) both ways, split with `Romulan-Rom-Hveik mk2` (one timeout),
  lost both ways to `C9Warblood mk1`/`mk2` and `BirdOfDeath mk4`, stood off against
  `Kulrathi-Protector MK1`.

## 2026-11-30 (power defects fixed, battleship rung built)

- **Two real layout defects, both power-radius failures, both found in the duel JSON's
  `Modules[].Powered` flags, not by eye.** `KL B'rel Ember mk1` had `Thrust 0`/`MaxSTLSpeed 0`: its
  six `Engine` 1x1s sat outside every plant radius and 2 of 6 turrets were dark, because
  `NuclearReactorMed` is radius 2 and `BasicFuelCell`/`Engine` are radius 0. Rebuilt with radius-3
  `NuclearReactorSmall` spot plants at 4,5 / 4,6 / 5,6 and two `PowerSolar` next to the outboard
  turrets: 48/48 cells, 0 unpowered, 152,400 thrust, **725 STL** (was 0).
- **`KL D7 Hammer mk1` never fired its main armament.** All four `torpedo_bomb_mk1` were unpowered:
  the tubes hung off the narrow top of the D7 where no hull cell is inside a plant's radius, so only
  the two flak turrets ever fired (40k a flight). Rebuilt with the four tubes in the wide body at
  y14-18 (x4/7/9/12), radius-3 reactors at 6,13 and 12,13 over their power-check cells: 252/262
  cells, 0 unpowered. Now **6-0-0** v Romulan-Rom-Veles, Enterprise a and Kulrathi-Talon at
  4,310-4,370 bill, ~1M damage a flight, 1,254,400 thrust / 662 STL.
- **`KL Kron Warhammer mk1` built** on the Kron battleship hull (758 cells, rung 4,780): 8
  `torpedo_bomb_mk1` in two broadsides, 2 `Klingon_kenetic_disrupter` heavy beams, 2 `auto_turets_mk2`
  flak, 6 disruptor cannons, 5 shields, 60 `CombatEngine_2x1`; 337 placements, 756/758 cells, 0
  unpowered, 1.12M HP, 596 STL. **6-0-0** v the same 4,310-bill trio.
- **Power rule, restated from `Ship_PowerCalc.Recalculate`:** power is checked at a module's
  **top-left cell only**; `DistributePowerFrom` marks full-width strips N/S/E/W by `PowerRadius` plus
  rounded corners (squared distance, radius+0.25). `Engine` 1x1 is radius 0 - it never powers itself;
  `CombatEngine_2x1` is radius 1 and store 2000, so a contiguous E block self-powers.
- **Restrictions are a yard filter, not a spawn rule:** the shipped Riskadh/Komo Val/SuQ'Jagh
  designs put `NuclearReactor*` on O cells and spawn and fire fine, so do not "fix" a working design
  on a `needs I` warning alone.
- **Hull maps: read them as a character grid, never as `x:type` lists.** Two passes at the C9
  Warblood failed on transcription (`x20/x29` do not exist at y9-13; the I spine is x24-25, not
  x23-26), which cost several repair rounds at ~150 fit errors each. Print rows as
  `O O i I I E . C c` strings (50 chars wide, one per line) and author against that; the
  validator's `unfilled` report then gives every remaining cell **with its type**, so the fill pass
  is mechanical instead of guessed.
- **Capitals are not built yet.** The WIP shell is parked at `specs/wip/KL C9 Warblood Rampage mk1.design`
  (44% fill, 4 fit errors, all armour/reactors stripped out for a clean re-fill; weapons, 8 shields,
  flak, cannon lattice and engines are placed and correct). The C9Warblood (1,124c, 11,280) layout was started and discarded
  unfinished (68% fill, 274 fit errors - its head rows are 8-10 wide, not the 12 assumed).
  FekLhr (6,600), QehRal (14,781) and Negh'Var (23,781) have no design at all. Method and the
  `/tmp/val.py` fit+power validator work; the remaining cost is the per-hull cell map.
- Skill gained a **race themes** section: a theme per race, written down before building; Klingon =
  disruptors first, then photon torpedoes, plasma as the knife-fight gun, missiles for standoff,
  fast/light hulls, cramped crew, ShortRange unless the loadout is torpedoes and long beams.

## 2026-11-30 (research model: rungs, not eras)

- **Why the walk's first rung was wrong: `<RootNode>0</RootNode>`.** The game's `IsRootNode` is
  `RootNode != 0`, but era-scan reads the element's presence, so 8 mod techs (incl.
  `AntiMatterWeaponry`, 3,450 cost, 2,071-dps projector) came out free: 56 techs at reach 0
  instead of 15. Second wrong axis: `UnlockedMod/<Type>` (1,694 of 1,899 entries) is the per-race
  module gate and era-scan drops it, so its costs meant "someone can unlock this". Designs that
  mount one of those 8 techs are still billed too low in `docs/stsa-data.json` (era-scan is a
  separate project and was not patched) - price those with `tech-line.py`.
- **New tools**, sharing one model (root int, race gate on Type/ShipType, module role flags,
  `ActualCost`): `tools/tech-line.py` (`--switches`, `--races`, `--race X`, `--fruit REACH --role R`)
  and `tools/tech-walk.py` rewritten on it (149 steps, 28 hulls, 264 modules for Klingon).
- **Price curve** with `ChangeResearchCostBasedOnSize: true`, threshold 3,000: cost x (1+cost/3000)
  under it, x2 over. 600 -> 720, 4,780 -> 9,560, 23,781 -> 47,560. Roots are x101 in
  `TechEntry.TechCost` (force-researched at start); 11 multi-level techs at 1.4^level.
- **Switches as shipped:** `EnableShipTechLineFocusing: false` + `DisableShipPicker: true`, so the
  AI always uses `UseShipTechProgression` = cheapest researchable ship's missing techs, with a
  hull shortcut when `TechCost/MaxResearchPotential <= TotalPopBillion`. `UseDestroyers: false`,
  `EnableECM: false`, `LowPriorityCostMultiplier` 1 on all 312 techs. 312 techs = 259 tree / 33
  secret / 15 free-for-Klingon / 5 hidden. Free-at-start is trait-gated (`Militaristic`), not
  race-named - 8 races start with a corvette at 0, 15 reach a frigate at 380.
- **Klingon rungs** (reach / real points): 0 / 0 corvette D12Brel 48c; 380 / 420 frigate
  D10Riskadh 170c + Kvek 158c; 600 / 720 corvettes L24KomoVal 130c, D11OneWing 70c; 1,280 /
  1,820 Vorcha 358c + SuQJagh 280c; 1,600 / 2,450 Kvort 258c + Raptor; 2,600 / 4,850 VoDleh 280c
  + D4Predator 108c; 4,780 / 9,560 Kron 758c, BirdOfDeath 725c, D7Ktinga 262c; 6,600 / 13,200
  FekLhr 438c; 11,280 / 22,560 C9Warblood; 14,781 / 29,560 QehRal; 23,781 / 47,560 NeghVar.
- **Station batteries are not ship guns.** `Kli_orbital_defence_torpedo` (480 reach, 18,621 dps)
  and `Kli_station_hevey_torpedo_mk1` (5,380, 81,144 dps) are `Station/Platform` only; the yard's
  `ModuleSelectScrollList` hides them from a frigate. A frigate rung's best real gun is
  `auto_turets_mk1` (600 dps) or `Kling_PhotonTorpedoMk1` (1,594 dps, 560 reach).
- Skill rewritten: era cap removed, the research section now carries the switches, the rung table
  and the line/alternatives rules. Roadmap left open: build one design per rung ascending.

## 2026-11-30 (Klingon line, built from scratch)

- Four new Klingon designs on hulls no existing Klingon design uses, matched to the mod's own
  ships by role and research bill (3 races each), 48 flights at 90 s on one install (6.9/s):
  `KL D4 Predator mk1` (D4Predator corvette, disruptor beam Mk1 + MRM, bill 6,800, 545 STL),
  `KL B'rel mk1` (D12Brel, 2 purple plasma, bill 1,160, 1,057 STL), `KL D7 K'tinga mk1`
  (D7Ktinga frigate, 2 photon Mk1 + 4 disruptor cannon, bill 6,250, 537 STL, 288k hp),
  `KL K'vort mk1` (Kvort frigate, 4 blue plasma, bill 2,710, 588 STL, 225k hp).
- **The engine cell is the speed limit, not the engine.** `CapEngines` (3x3) fit only 1-2 per
  frigate because the hull's E block is 56-58 cells; `CombatEngine_2x1` (22,400 thrust a cell,
  mass 6) fits 19 and gives 800+ thrust/mass before armour mass drags it back. Steel armour at
  mass 6/cell is what halves the final speed; `Kli_Organic_cristal_Small` (mass 3, 16,280 hp) gave
  807-929 STL and 1.9M hp but is unbalanced - not used.
- Results (verdicts, then damage): K'vort 8-4, 1.59M dealt / 778k taken; B'rel 8-4, 295k / 102k;
  D7 0-6, 630k / 1.78M; D4 Predator 0-8, 136k / 508k. The two 0-damage matchups (B'rel v
  Dominator mk4, K'vort v Chimera MK2A) are not losses on merit: both ships drop to
  `AwaitingOrders` at 10-15 s and fly apart, and the arena still names a winner.
- **The arena names a winner without a kill.** All 38 decided flights of this batch ended with both
  ships at health > 0, so "destroyed" is the harness's standoff call, not destruction. Quote damage
  and traded health from the duel JSON, not the win/loss column.
- Short-range guns vs kiting AI: the K'vort closed 10,472 -> 3,242 range at 588 STL and the fight
  broke off before it reached 900. Plasma needs a target that comes to it (it went 4-0 against
  Kulrathi-Talon and Centaur, 0-4 against the missile frigate Chimera).

## 2026-11-30 (early)

- **Klingon plasma works once the ship carries ammunition.** The two plasma ships from the
  tech walk (`KL 001`/`KL 002`) had `OrdnanceMax 0`, and `PlasmaThrower_Blue` costs 0.4 ordnance
  a shot - so they fired nothing even at range 12, and were 198 STL on 50,800 thrust / 256 mass.
  Five new D12 B'rel designs in `designs/` (`KL Plasma Bird mk1`-`mk4`, `KL D4 Missile Bird mk1`)
  were packed with `stsa-pack.py` and flown, 36 flights, 90 s, 4 installs (7.9/s). mk1 = 5x
  `CombatEngine_2x1` (224,000 thrust / 216 mass = **1,037 STL**, 1.389 rad/s), 2x blue thrower,
  8x `OrdnanceLockerSmall` (336 ordnance = 21 s of fire).
- Results: mk1 21 kills / 4 deaths / 356k damage. 4-0 v the cannon corvette, 4-0 v the old
  plasma ship (0 damage taken), 4-0 v the missile boat, 2-2 v `D12Brel mk2` - both losses were
  its 350-hp plasma mounts being shot off by photon torpedoes before it could fire. Blue
  thrower (900 range, 3,600 dps) beat Red (1,400 / 1,800) 3-0; Purple (1,300 / 2,800) took it
  1-2. Speed is not the winning variable: the one-engine twin (237 STL) went 1-2 but out-damaged
  mk1 slightly. Missiles entered the Klingon tree for the first time (`MRM mk1` + rockets,
  388 paper dps): 4-0 v cannons, 0-4 v torpedoes.
- Re-run of `tools/klingon-clusters.py` with the new designs: plasma 6 ships (was 2), missiles 2
  (was 0), beams 16, cannons 17, torpedoes 50. `specs/` and `docs/klingon.html` were **not**
  regenerated - this round was a design-only change, so the published page still shows the old
  0-damage plasma run.

`~/Code/STSA-Ship` — ship work for the Star Trek: Shattered Alliance StarDrive
mod, kept separate from the vanilla tree. Branch `main`, remote
`crunchygremlin/STSA-Ship` (private, pushed).

## 2026-11-29 (night)

- **Klingon weapon groups, and the fight between them.** `tools/klingon-clusters.py` sorts the
  85 armed Klingon designs into the weapon family that does most of their paper damage: torpedoes
  50 (37 fighting), cannons 17, beams 16, plasma 2, missiles 0. Beams exist only on battleship,
  capital and one fighter hull; cannons only on corvettes; no Klingon design mounts a missile.
- The tournament pairs groups **only on hulls they share** (BirdOfDeath, C9Warblood, D11OneWing,
  D12Brel), four flights per match, 90 s: 6 matches, 24 fights. Beams won both heavy matches on
  damage (2.08M v 0.74M, 7.20M v 2.29M) but killed nothing in 90 s; torpedoes killed 8 ships - all
  corvettes - in ~21 s at 1,120 research; cannons and torpedoes drew 46k each on the D11 hull;
  plasma dealt 0 damage in 4 fights and died in all 4 because its gun reaches 900 against 4,000+.
  The heavy-hitting beam is `Klingon_kenetic_disrupter` (3,180 dps, 10,800 range, 8.39M of the
  beams group's damage) - 68,324 hits of ~120 v torpedoes' 34-208 hits of 3,300-11,500.
- **Champion: beams** (undefeated). Caveat on every result: these are hybrid loadouts, and the
  torpedo-classified capitals did 1.90M of their 3.16M with a beam they carry.
- Page: `docs/klingon.html`, built by `tools/build-cluster-page.py` from
  `specs/klingon-clusters.json` + `specs/arena-clusters.txt`; linked from the status page CTA and
  the README. `klingon-clusters.py` is idempotent - a bare re-run re-scores the arena files listed
  in `plan['sources']`, so the JSON is never analysis without the fights.

## 2026-11-29 (late)

- **The STSA arena works, and the rig hits the rate target.** Four installs, mod loaded from each
  prefix's `ActiveMod`: 256 flights of 30 s in 15.7 s = **16.3 flights/s** (7.9/s on two). Spec is
  one line per flight `Attacker|Defender|tag[|wing]`; the arena refuses a map with fewer than 2
  flights and fails a chunk where no pair exchanged damage. `tools/arena-parallel.sh` now strips
  comment lines before splitting - it used to count the `#` header as a flight and leave a 1-line
  chunk that the arena rejected.
- `tools/tech-walk.py` walks the tree as **budgets**: 142 steps, each the next cheapest ship tech in
  any category (reach cost), taking every category to that total. 854 modules and 309 hulls come
  online across them; only 14 steps unlock a Klingon hull (KTar + D12Brel at 0, D10Riskadh/Kvek at
  380, JoHwl 420, then 600, 870, 1280, 1600, 2600, 3600, 4780, 6600, 11280, 14781, 23781).
- `tools/step-matrix.py` turns a step into designs: new hull x new weapon x stance (Artillery,
  ShortRange), Klingon attacking, defender race rotated per step. 23 designs built for steps 1-9.
  Steps 2, 4, 6, 9 fight; **step 1 still exchanges no damage** - the tier-0 guns (~810 range) on a
  48-cell hull under the packer's power scheme.
- **Engine power is the design trap.** Stock `D12 B'rel mk1`: 8x Engine + 4x WarpEngine = 101,600
  thrust, 300 store, powered by two `PowerConduit`s along row 6. `stsa-pack.py` lays no conduits and
  lights mounts with 1x1 plants; the E block has too few adjacent hull cells, so most engines come
  out `WARN unpowered` and the ship does 60 speed instead of 342 (one powered engine = 12,700
  thrust). Four engines is the ceiling that way. Also: a module that does not fit is silently
  skipped, so a design can fly with `Weapons: []` and log a clean timeout.
- Only mod designs spawn: vanilla names resolve but fail with `Failed to find ship template`, and an
  unknown name aborts the whole map.

## 2026-11-29

- **Weapon tiers were built and then reverted 2026-11-29.** Danny did not want new weapons: the gaps
  are to be closed with ships using existing content. `tools/add-weapon-tier.py` and
  `specs/weapon-progression.md` are deleted, the 181 generated files were removed with `--clean`, and
  the generated GameText block was cut by hand (the tool's clean left the sentinel behind). Techs back to
  319, designs back to 2,099 at that point. Keep the diagnosis, drop the tier plan.
- **Era bands matter and were got wrong once:** a design's era is the band of its deepest tech's reach
  cost, and the bands are `[0-9000] [9600-10570] [13000] [16000] [20000] [21000+]`, so **E4 is
  13,001-16,000**. The 18,200 signature weapons (`Klingon_cloaked_torpedo`, `cardassian_prototype_torpedo`,
  `dom_torpedo_BARAGE`, `vul_torpedo_BARAGE`, `Fed_Photonstorm`) are **E5** steps. E4 is made by
  `Battleships_2` (cost 8,000, reach 14,781), `AC` (14,400) or `Hellstorm` (15,200).
- Four E4 ships built 2026-11-29 to fill the empty rung with existing weapons (`specs/e4-ships.md`,
  specs under `specs/ships/`, designs under `designs/`): `Qeh'Ral Class carrier mk1` (Klingon),
  `Brinock mk1` (Cardassia), `Demolisher Class mk1` (Dominion), `Vultres Class mk1` (vulcan). Each sits on
  the hull `Battleships_2` unlocks - all four hulls were unused at that era - so the era comes from the
  hull and every gun is E3 or below. Verified by scan: 4 designs at era 4, buildable, hull style matching
  the race, inside their cells; mod total 2,103 designs (+4), techs 319, broken 121 / foreign 158
  unchanged. E4 went from 18 to 22 designs. `stsa-scan.py` was run to /tmp, `docs/` left as shipped.
- `tools/stsa-pack.py` is the new mod-aware packer (mkdesign.py cannot see STSA). It reads modules and
  hulls from the same XML the game does, packs plants -> engines -> weapons/command -> armour, and then
  fits one 1x1 plant (`PowerSolar`, else `BosonTransmiter`) beside anything still dark. Two traps found:
  conduits laid before the guns eat the cells a 3x8 mount needs, and conduits laid after find no corridor
  on a packed hull - the mod's own designs run no conduit trunks at all, they scatter 1x1 plants, so the
  packer does the same (20-33 `PowerSolar` + 16-29 `BosonTransmiter` per capital). Engines also need
  placement cost that keeps them next to `O` cells or they form an unpowerable `E` block.
- Open: StarFleet E4 is carriers only (a `Fed_Photonstorm` 6x6 gunship needs a layout); Cardassia has no
  battleship at any era; civil roles (bomber/scout/supply/construction/colony/troop) still stop at E1.
  Nothing has been fought - the arena cannot load STSA.
- Arena tested 2026-11-29, vanilla only: `bash combat-data/tools/arena.sh combat-data/arena-board-role.txt 60`
  and again at `120` both build, spawn, simulate and write, `PASS arena`, exit 0, 6 flights on one map,
  sim ~1.2-2.2 s. All 6 flights timed out in both runs (`LLM Kestrel CV17` vs `Neutron Mk1`) and
  **no boardings were recorded**, which does not match the 5-of-6 captures at 39-68 s in the older
  `sdrun-kestrel42` note - the arena harness itself is healthy, that matchup's capture behaviour needs
  re-measuring before it is quoted again.
- Shipped-content examination 2026-11-29, written up as `STSA-Ship/specs/cluster-board.md` (build order
  for the clusters): E4 is the empty rung - 18 buildable designs mod-wide, only 7 in a major cluster
  (C5 3, C9 2, C10 2), and Klingon/Cardassia/Dominion/vulcan have none. Every civil role stops at E1
  (bomber 10 of 12, scout 27, supply 19, construction 9, colony 21, troop 17). All 304 researchable
  hulls unlock inside E1, so era is set by a module's *reach cost* (cheapest cumulative path, secret
  nodes free), not by any single tech price: the E4 step is the 18,200-reach signature-weapon tier
  (`Fed_Photonstorm`, `Klingon_cloaked_torpedo`, `cardassian_prototype_torpedo`, `dom_torpedo_BARAGE`,
  `vul_torpedo_BARAGE`, `singularity`), and `Klingon_cloaked_torpedo` is mounted by zero designs while
  the BirdOfDeath line jumps E3 straight to E5.
- C8 Remnant is not broken: all 22 designs mount `Technology/Secret/` content (AncientArmor/AncientShield/
  Remnant*), which is event-gated and never on the research tree. C2 (25 of 29) and C7 (9 of 17) are the
  genuinely broken ones - Corsair/Draugar/Orion designs mounting other factions' modules (Ancient, Crystal
  Armour, DarkMatterCannon, `Pirate*`), i.e. content policy, not typos.
- No STSA packer exists 2026-11-29: `combat-data/tools/mkdesign.py` hardcodes `/mnt/fire/StarDrive` and
  reads the vanilla `catalog.txt`, so it has no STSA footprints, and every Klingon hull checked is packed
  to 100% (`BirdOfDeath mk2` 724/725, `Vorcha` 358/358, `SuQ'Jagh` 280/280, `Fek'Lhr` 438/438), so a refit
  must be an equal-footprint swap. The cloaked torpedo is 2x6 against 2x3/2x5/3x6 on the hull - a layout
  rebuild, not a UID swap. Yard-first (`tools/launch.sh 1`) or port `mkdesign.py` with a mod catalogue.

- Ship lab skill added: canonical `~/Code/skills/stsa-ship-lab/SKILL.md`, symlinked to
  `~/.agents/skills/stsa-ship-lab` (skills are never inherited from a parent, the symlink is what
  makes it visible from a session started in `~/Code/STSA-Ship`). It holds the cluster/era model,
  the `.design` format, the build gate and the scan/page loop, and the traps below.
- Build gate, from source not assumption: `Empire.WeCanBuildThis` asks `IsHullUnlocked(hull)` and
  then that every tech in `TechsNeeded` is researched. `Style` is **not** a gate for major empires -
  only `FactionShipsWeCanBuild` filters on `Traits.ShipType == ShipStyle`
  (`Ship_Game/Empire_ShipsWeCanBuild.cs:223`). So the survey's Style-first race attribution is a
  reporting convention; hull + techs are what actually make a design buildable.
- Scan accuracy caveats found while writing the skill: `stsa-scan.py` merges vanilla `Technology`
  by file name without honouring `UseVanillaTechs: false`, so it counts 319 techs where the runtime
  tree has 312 (the 7 leftovers are shield/armour techs: `advamplifier`, `armoredshield`,
  `crystalarmor`, `energyshielding`, `fighter shields`, `heavyshields`, `integrated systems`).
  They do not move the six era seams. `docs/roster.md`'s prose still says clusters are
  "reachable-tech Jaccard >= 0.85"; the code clusters on **module UID** Jaccard >= 0.5.
- Why the folder exists: the mod ships content inside the game tree, so vanilla
  testing needs its own untouched install. `/mnt/fire/StarDrive` stays vanilla
  and is the canonical source checkout; every modded install lives here.
- `stardrives/stardrive1` is a copy of `/mnt/fire/StarDrive/game` (1.1 G) plus a
  copy of the Wine prefix `/mnt/fire/.wine-stardrive` (**1.4 G**, because the
  prefix carries its own Windows .NET in `C:\Program Files\dotnet`). Four copies
  are therefore ~10 G, not ~4 G. `stardrives/` is gitignored.
- One prefix per install is not optional: `GlobalStats.LoadConfig` rewrites
  `AppData/Roaming/StarDrive/StarDrive.user.config` on every start and two
  instances sharing a prefix die in setup (`combat-data/tools/fly-serial.sh`
  records the same race; `install-arena.sh` copies the prefix for this reason).
  The prefix copy's `Documents` was repointed to `<install>/saves` so saves are
  per-install too.
- Launching: `game/StarDrive` is a Linux apphost but dies with
  `Failed to resolve libhostfxr.so`, and `StarDrive.runtimeconfig.json` wants
  `Microsoft.WindowsDesktop.App` 8.0, which has no Linux build — `/mnt/fire/.dotnet8`
  only has NETCore/ASP.NET. So the game runs under Wine through the prefix's own
  runtime: `WINEPREFIX=<install>/prefix wine 'C:\Program Files\dotnet\dotnet.exe'
  StarDrive.dll`. `tools/launch.sh` wraps it.
- Boot verified 2026-11-29: `tools/launch.sh 1` stays up and `blackbox.log` ends at
  `BecameActive: AvailableModsScreen`, i.e. the in-game mod installer — which is where STSA
  gets installed from (the mods come from GitHub and the game has a built-in installer).
- Saved state lives in the prefix, not in `game/`: `AppData/Roaming/StarDrive/{Saved Designs,
  Fleet Designs, WIP, Saved Games}` are created on first run. So designs are written inside a
  gitignored install — `tools/sync-designs.sh` exports them to `designs/`.
- The copy was pruned to vanilla on 2026-11-29: `game/Content/ShipDesigns/` now matches the
  upstream merge-base with `origin/main` file-for-file. 627 of the 637 inherited
  `Prototypes/*.design` files were deleted (the LLM/AI/SC experiment pile). The 8 vanilla
  prototypes are `{Cordrazine,Draylok,Kulrathi,Opteris,Pollops,Ralyeh,Terran,Vulfar}-Prototype.design`.
  Two `LLM M10R Hellstorm` files were also cut: agent-added, not upstream.
- Still, the sync is gated on `<install>/.sync-baseline` and only takes designs newer than it,
  so a fresh install never exports whatever the tree happens to contain.
- STSA installed 2026-11-29. It is **not** a mod-manager install: the game's AutoPatcher
  downloaded `StarTrek_v1.60.0014.zip` from the mod's own `DownloadSite`, unzipped it to
  `<prefix>/AppData/Roaming/StarDrive/Patches/Star Trek v1.60.0014`, and copied 7,055 files
  into the install. Result: `game/Mods/Star Trek/` (758 M, 353 hull files, 2,099 designs) plus
  544 files overwritten inside `game/Content/` and 3 new ones.
- It also **replaced the game binaries**: `StarDrive.dll`, `SDGraphics.dll`, `SDUtils.dll`,
  `SDNative.dll` and `StarDrive.runtimeconfig.json` now differ from the dev build. The install
  runs STSA's 1.60.0014, not `/mnt/fire/StarDrive`'s 1.60.00099 build of 03:02. Re-copy
  `game/` from the dev tree to get the dev build back.
- The mod's Star Trek hulls are **not** in `Content/Hulls` — they stay in
  `Mods/Star Trek/Hulls` and load only through the mod system. `Content/Hulls` keeps its 125
  vanilla `.hull` files, and 36 vanilla faction designs (the Salvage Ship family) were
  overwritten with mod versions. The 8 vanilla prototypes were untouched.
- The mod is active and persists: `StarDrive.user.config` has
  `ActiveMod = Mods/ Star Trek/`, and the relaunched session logs
  `Load ModPath:Mods/ Star Trek/  Mod:Star Trek  ModVersion:v1.60.0014` (first read of the config
  was before that write, which is why it looked empty). `ResourceManager.LoadItAll` calls
  `SaveActiveMod()` when a mod loads and `ClearActiveMod()` when it fails and falls back to
  vanilla, so an empty `ActiveMod` is the tell for a failed mod load.
- Mod descriptor (`Mods/Star Trek/Globals.yaml`): 7 Star Trek races, `UseVanillaShips: false`,
  `UseVanillaTechs: false`, but `UseVanillaModules/Weapons/Buildings/Races: true`. So the mod
  replaces ships/techs and inherits vanilla modules, weapons, buildings and races.
  `SupportedBlackBoxVersions: "main,jupiter-1.60"`, so it reports supported on this build.
- The arena can be made mod-aware without new machinery: `GamePlayGlobals.Deserialize` fills
  `Mod.Path` from the `Globals.yaml` directory relative to cwd, `SetActiveModNoSave(me)` sets
  `ModPath`/`Defaults`, and `UnitTests/{Empires/SpacePortScaleTests,Graphics/HullColorTests,
  Data/DiplomacyDialogFallbackTests}.cs` already use
  `SetActiveModNoSave(new ModEntry(GamePlayGlobals.Deserialize(new FileInfo("Mods/…/Globals.yaml"))))`.
  The one line blocking it is `UnitTests/StarDriveTestContext.cs:59`,
  `GlobalStats.SetActiveModNoSave(null)` — "Tests must always run against vanilla content".
- Roster surveyed 2026-11-29 by `tools/stsa-scan.py`: 11 tech clusters, 6 eras (600-point seam,
  bands 0-9000 / 9600-10570 / 13000 / 16000 / 20000 / 21000), 2,099 mod designs over 352 hulls.
  Clustering is on the module UIDs a race's designs mount, because the tech *tree* is shared almost
  whole (312 techs, only 5 hidden) and merges every race into one cluster. Reports: `docs/roster.md`
  and `docs/status.md`; dataset `docs/stsa-data.json`.
- Findings worth acting on: the Corsair/Draugar cluster is the only line that stops before the top
  era (E3); construction (9) and colony (21) designs are nearly all vanilla defaults; 15 bombers and
  28 scouts across 21 races; 9 modules nothing unlocks (`Raider Bay`, `MeteorPart`, `Pirate Inhibitor`,
  `PirateAssaultBay`, `CombatEngine_2x2`, `SalvageCargo1x1/2x2`, two `TEST_*`); 34 hulls no tech
  unlocks; 121 designs broken (104 unbuildable for their own race, 17 over their hull's cells).
- `era-scan.py` bug fixed 2026-11-29: a folder whose designs are all foreign to the priced race has
  an empty `dbills`, and the band loop indexed `dbills[-1]`. Guarded with `if dbills:`.
- GitHub repo created 2026-11-29: `crunchygremlin/STSA-Ship`, private, branch `main`, pushed.
- Shadowbrain is **not** used for this project (the brew CLI locks out while its server runs, and
  Danny does not want it). Findings live here and in `docs/`; the staged JSONL and its emitter were
  removed from the repo in `337de91`.
- Status page for the repo: `docs/index.html`, rendered from `docs/stsa-data.json` by
  `tools/build-page.py` (no templating, no external assets; rerun it after every scan). Dark page,
  stat cards, a clusters × eras heat grid, role bars, and the checks with expandable detail.
- GitHub Pages went live 2026-11-29: https://crunchygremlin.github.io/STSA-Ship/ — the repo was made
  public for it (free plan refuses Pages on a private repo: `422 ... does not support GitHub Pages`).
  Source is `main` / `docs`, legacy build. Pages: `index.html` (status overview), `roster.html`,
  `status.html`, all generated by `tools/build-page.py`.
- Pages build gotcha: a generated `roster.html` next to `roster.md` fails the build, because Jekyll
  renders the markdown to the same output path. The fix is `docs/_config.yml` with
  `exclude: [roster.md, status.md]`. A `docs/.nojekyll` was tried first and did **not** fix it.
- Verify a deploy by md5-comparing `docs/*.html` against the served bytes at a `?cb=` URL; the plain
  URL sits behind a 600 s edge cache and keeps showing the previous build for a while.
- Open: `combat-data/tools/arena.sh` hardcodes `cd /mnt/fire/StarDrive`, so the
  arena cannot fly an STSA tree yet; needs `cd "${GAME_ROOT:-/mnt/fire/StarDrive}"`.
- Open: `~/Code/combat-data` is a stray copy holding only `fly-serial.sh`; not in
  `projects.sh` and not tracked. Fold into `tools/` or delete.
