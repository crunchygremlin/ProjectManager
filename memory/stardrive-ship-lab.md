# ship lab

## 2026-12-03 (support frigate variants: the third deck beats the gun, and the resupply does land)

- **Corrected an earlier error in my own write-up**: the support resupply *does* land. The end-of-
  flight 6/72 was read as failure; per-sample ordnance shows the missile boat 72 -> 6 by 45 s and back
  to 72 at 93 s. `score.py` gained `ordMean` (mean ordnance fraction over the flight) for this.
- **Two measurement bugs fixed in `score.py`**: the harness reports `ordnanceMax` = 66 for the frigate's
  first minute and 354 after, so fractions are now normalised by the largest value each design ever
  reported (the old `ordFloor` for the frigate was nonsense); and a re-flown rung left two jsons in
  `data/<rung>/<seed>/`, double-counting rows - now only the newest json per rung+seed is scored.
- **One shuttle carries ~141 ordnance**, not the 50 the `OrdnanceSupplyBay` description claims: the
  unarmed mothership's pool falls in clean 141 steps (688 -> 547, 728 -> 587). The cap is tempo -
  one launch per bay per `hangerTimerConstant` (60 s) - not ammunition stock.
- **Built `LLM Support Frigate L2` (3 bays, 277) and `L3` (2 bays + 3 lockers, 255)** on the same
  Heavy Gunboat layout as L1 (280), each differing from L1/L2 by one thing. All yard-clean at 100 %
  completion, 172-176 % power, only the shared SlowWarp Major. Generator: `/tmp/mk_support_variants.py`.
- **Measured (180 s, seeds 12345/777, same defender pool)**: L1 delivered 1-2 times, missile-boat mean
  ammo 0.36-0.37, fleet hp 3.68-3.72, support hull 0.70-0.74 hp; L3 2 deliveries, 0.39-0.40, 3.95,
  hull untouched; L2 3 deliveries, 0.42-0.44, 3.95, hull untouched. **Defender kills identical (1) in
  all six flights** - resupply is measurable in ammo, not in kills at four warships vs six defenders.
- **A gun on the support hull is paid for twice**: it spends the reserve it should ferry, and L1 is the
  only ship in the arm that takes damage - all 26-30 % at 9 700 range before it closes, while the
  unarmed variants fly to 400-3 000 m untouched. L3 is the better hull: cheapest, most ammo, no damage.
- Docs: fleet-lab README new "Which support hull" section + corrected resupply bullet + hazards entry;
  skill §7c rewritten on launches-per-60 s and the 141-round shuttle. Site rebuilt: 95 designs.

## 2026-12-03 (published: station storage buys load, not supply; no station mod made)

- The station-storage answer is **live**. `65a5cd8` and `eb819e4` were sitting local (the repo was
  ahead 2), so publishing was a push: `1774561..eb819e4`, live `skill.html` md5-identical to the
  repo copy (`9d846dd7...`), `ships.html` listing both `LLM Kuma Station Runner` and
  `LLM Support Frigate L1`.
- A clean rebuild first (`python3 build-site.py --source /mnt/fire/StarDrive --out /tmp/sitelab`,
  93 designs, 30 tools, 159 specs, 60 matrix rows) produced **no diff** against the repo, so the
  section had already been generated before the push and nothing was hand-edited.
- The finding published as §7d "More station storage buys load, not supply": with the `stationcargo=`
  bench lever at one seed (9092), a x2 hold takes the Kuma pickup 83 -> 147 and x4 -> 161, while the
  125 shortfall and the stock-up turn do not move; at x4 the freighter's own hold is the limit and
  the 153-hold Owl still wins on trips. `Basic Mining Station` has 428 of 784 cells free, so +320
  cargo = ten `ContainerDeck`s (~120 cells, +240 credits).
- Danny dropped the mod ("forget about the extra cargo"): no `.design` was touched, the lever stays
  in `FreighterStationSupplyTests.cs` as a way to re-ask the question.

## 2026-12-03 (support slot: a 280-production frigate vs the 2,781 hull; carriers at 600 s)

- **The picker counts hulls.** `FleetBuildRatios.yaml` = Support [1,2] at every tier, Carriers [3,5]
  from the cruiser tier, Bombers [1,3]; `FleetRatios` takes the Min unless sizes are randomised, so a
  cruiser-tier AI fleet wants 1 support / 3 carriers / 1 bomber. `GetCoreFleet` adds both only after a
  core hull, and `IsCombatShip` counts both, so support goes to the **Rear** flank.
- **The support count is cost-blind.** `DesiredCount = ceil(buildBudget / PerUnitMaintenanceMax)` and
  `buildBudget = PerUnitMaintenanceMax x capacity/totalFleetMaintenance x MinSupport`, so the design's
  own cost cancels: a cheap support hull does not buy more slots, it only leaves more maintenance for
  the other roles (`TotalFleetMaintenanceMin` is everyone's denominator).
- **Role is inferred, bomber first**: >5 % bomb area -> bomber, then >10 % hangar -> carrier, then
  >10 % supply/troop hangar or >10 % special -> support (`RoleData.GetDesignRole`). Heavy Gunboat has
  **94 slots**, so one 2x2 bay = 4.26 % (still support) and two = 8.5 % (bomber). Two supply bays + a
  repair drone = 12.8 % -> support.
- **Bombs on a support hull are cargo**: `FleetShips.BombSecsAvailable`, `GetBombers` and
  `Fleet.ReadyBombSecs` all gate on `DesignRole == bomber`, so its bay never enters the fleet's bomb
  budget. Salvage ships are Role=support but the planner skips them.
- **`LLM Support Frigate L1`** (untracked, Prototypes): 94/94 slots, 2 `OrdnanceSupplyBay`, 1
  `RepairDrone`, 1 bomb bay, `LRMmk1`, `EnergyPDRapid`, `Shield_1KW`; 280 production, 170 % power, 354
  ordnance, `gunRange` 13 000 vs stock Hellmaker 3 100, completion 100, only SlowWarp.
- **Budget, 180 s, seeds 12345/777:** ref 2/4 -> ref + 1 frigate **4/5, 4/5** (survives 180 s, costs
  the defender a ship) -> 2 frigates 5/6, 4/6. `Kwark support mk1` (2 781) 5/5; cost-matched gun group
  2/4. **A 280 hull bought what a 2 781 hull bought.**
- **The resupply did not land**: LRM ends 6/72 (one frigate) and 5/60 (two); Kwark arm 72/72 on one
  seed. The frigate's own pool ends 54-77/232 (0/354 with two) - its rounds went into its own LRM.
- **Carriers at 600 s still lose**: Light Carrier group 7 613 -> 1/4 alive, 8 launched, **0**
  defenders killed, first loss 10 s; cost-matched gun group 5 388 -> 2/5, 3 defenders killed, first
  loss 264 s. `Carriers: [3,5]` is the picker's worst slot.
- Write-ups: `combat-data/fleet-lab/README.md` (new section + rules 6-7), lab skill §7c. Rungs
  `sup_small`, `sup_small2`, `lc600`, `lc600_guns` in `fleet-lab/ladder.tsv`; cost helper sums module
  XML `Cost` tags (matches the arena's production exactly).

## 2026-12-03 (fleet lab: stance, carriers, support, tactics - 76 flights)

- `combat-data/fleet-lab/` (`ladder.tsv` one knob per rung, `run.sh`, `score.py`, `README.md`) flies
  the baseline-v2 reference group against the `control` defender pool, one line per spec file,
  120-180 s, seeds 12345 / 777 / 9. 76 flights, 0 fail, 0 hang. Not committed.
- **A stance is a range plus a movement plan** (`Ship.CalcDesiredDesiredCombatRange`, `Ship.cs:1137`):
  Artillery 0.9x max, ShortRange 0.9x **min**, HoldPosition max, GuardMode 0.9x max, and 0.9x
  **average** for everything else - which includes the broadside and orbit stances, despite their
  enum comments saying "max weapons range". `GuardMode`/`HoldPosition` also enter combat only inside
  their own short range (`ShipAI.Combat.cs:835`), and a player ship on Hold never enters combat from
  an Aggressive move order (`:811`).
- **Measured stance shape (3 seeds each):** the group keeps 2-4 of 4 whatever it flies, so the seed
  spread inside one stance is as big as between stances. `AttackRuns` is the only stance that never
  reached 3/4 (2/4 every seed, first loss 4-10 s); `Evade` is the only stable one (3/4 every seed,
  first loss 37-39 s) and killed no defender at all.
- **The fleet tactic buttons are inert on an AI-formed fleet.** `CombatPreferences.ChangeNodeWeight`
  rewrites a weight only while it is still exactly 0.5, and the requisition already wrote its own
  tactics, so `tactic=offensive`, `tactic=defensive` and no tactic fly byte-identically (same slot
  weights in the samples). `fleetstance=ShortRange` cost the 6-ship screen fleet 2 of 4 ships;
  `HoldPosition` cost it nothing (4/4, hp 3.85).
- **Carriers did not pay in a 2-3 minute fight.** Light Carrier group 7,613 (+48 % over the 5,146 head
  group) kept 2/4; Heavy Carrier group 10,770 (+109 %) kept 2/3 with 12 hangar ships out. Bays work
  (peak attackers 4+8 and 3+12, Raider Bay pinned to a `Spearhead mk1-a` frigate too), so the limit
  is the 80 s / 120 s bay cooldown and the wing's own dps. Cheaper gun groups (5,388 and 9,408) kept
  4/5 and killed defenders in the same flights.
- **One more hull is the biggest lever measured.** Any ~2.7k hull added to the head group moved
  survival 2/4 -> 4-5 of 5-6, and nobody was lost in 180 s in the support arm.
- **Support: the ref group + `Kwark support mk1` (7,927) reached 5/5 on both seeds** - the only arm
  that did - against 2/4 for the same-cost gun group (2 KIN + Hellstorm + LRM, 7,265) and 5/6, 4/6 for ref + KIN + PD
  (7,749). In-combat repair is off (`Ship.CanRepair` needs 5 s without a hit), so the edge is the
  hull soaking alpha; the attributable part is resupply: an `LLM Broadside LRM` runs 1.00 -> 0.08 ->
  **1.00 at 60 s** with a supply bay and never recovers without one (50 ordnance per shuttle, one
  shuttle per bay per 60 s, `OrdnanceSupplyBay.xml`).
- **A missile boat is a magazine.** 72 ordnance, dry in 15-40 s; four LRM boats (1,840 production)
  kept 2/4 and left the defender fleet at 4/4 untouched - same survival as the 5,146 head group,
  zero kills.
- **Harness:** `wing=` added to the untracked `UnitTests/Planets/PlanetScenarioTests.cs` - unlocks
  all designs for both sides and pins every hangar, the way the arena's `PinHangars` does. Without it
  a Dynamic bay has nothing buildable in a test empire and every carrier reads as a gun ship.
  `fleetShipsStart` in the JSON still counts every spawned defender, not the fleet; `score.py`
  counts the fleet's own first sample (`4/4`, where baseline v2 printed `4/6`).

## 2026-12-02 (bomber class ladder: custom magazine, cruiser line cost, PD III)

- **Hand-built locker frigate** `game/Content/ShipDesigns/Prototypes/LLM Locker Frigate L1.design`
  (`Terran/HeavyGunboat`, 10 bays, 26 `OrdnanceLocker`, 2 `HVVulcanCannon`, conduit spine up
  column 2 into the stock Hellmaker reactor block): 3 422 ordnance = **1 711 bombs a hull** against
  the stock `Hellmaker mk1-a`'s 90. Completion 114 %, 238 % power, 648 s ammo.
- **Crossover 18 -> 16 hulls** at PD II (8 hulls 364 bombs 0/8 alive; 12 hulls 919, shield left at
  900; 16 hulls wiped 132.9 s, 10/16 alive). The magazine is a roster artifact; the crossover is a
  rate/attrition number and hardly moves.
- **Zero-weapon hulls never bomb**: `ShipAI.Combat` (line 448) flees any ship with
  `Weapons.Count == 0`. A locker barge needs at least one gun and still arrives at 68-72 s against
  the stock frigate's 45 s.
- **5 cruisers vs 4 `LLM M10R Hellstorm PD4`**, seed 12345, 180 s: orbit fight 5/5 alive, 1/4
  defenders killed, no damage; `Bombard` 5/5 alive, planet wiped 64.5 s, same kill. Unlike the
  4-battleship fit (55 %/73 % damage, 116 s) this wing pays nothing for the order - but it is 5v4,
  not 4v4.
- **PD III: no stock class crosses.** 1 900 shield + System Defence Torpedo + Cloud Peak, 600 s:
  5/8/12 cruisers 69/461/1 547 bombs, 18/24/32 frigates 149/400/1 109, 2/4 battleships 0/98; every
  wing dead, every shield ended at 1 900.
- Write-ups: `combat-data/BOMBER-SCENARIOS.md` §22 (gitignored), lab skill "Is the ladder the hull
  or the roster?". Specs `combat-data/round3-*.txt`; data `/tmp/round3{,b,c,d,e}-out/`.

`~/Code/stardrive-ship-lab` — the public StarDrive ship lab site, remote
`crunchygremlin/stardrive-ship-lab`, branch `main`, published at
https://crunchygremlin.github.io/stardrive-ship-lab/.

Static GitHub Pages, served straight from `main` (`.nojekyll` present). Pages:
`index.html`, `state.html`, `skill.html`, `ships.html`, `data.html`,
`instrumentation.html`, plus generated payloads in `skill/`, `ships/`, `scripts/`
and `instrumentation/`.

## 2026-12-03 (baseline v2: era rungs, 10-30 ships, colony output measured)

- `combat-data/baseline-v2/` is v1's instrument with **era rungs**. Rung shape comes from
  `game/Content/FleetBuildRatios.yaml` via `FleetShips.GetCoreFleet`; AI fleet sizes are 10 / 18 /
  19 / 30 ships for the frigate / cruiser / battleship / capital tiers (minimum of each ratio range,
  `EnableRandomizedAIFleetSizes` off).
- Ship production measured in the arena (self-pairs, harness `GetCost`): Hunter 104, Hornet 143,
  Hellmaker 200, Spearhead 222, Intcept PD 242, Broadside 460, Apollo 1,656, Hellstorm 2,083, KIN R6
  2,361, Light Carrier 2,927, Hades 3,302, Dreadnought 7,578, Heavy Carrier 8,167.
- **A colony's output is not a usable budget here**: the harness planet prints `Prod.GrossIncome`
  0.04-0.15/turn at 1-2 B pop (yield 0.111/colonist, worker split not a spec knob), i.e. 700 turns
  for the cheapest hull. Measured by adding one `colony level=... prodIncome=...` line to the
  untracked `UnitTests/Planets/PlanetScenarioTests.cs`.
- Flown 2026-12-03: 36 flights, 6 seeds, 0 fail, 0 hang, 2 min. `control` = v1 exactly (ANCHOR PASS,
  strength 26247.457). Ladder production 1,512 / 4,824 / 7,236 / 13,736 / 71,724 = 4.8x, 1.9x, 5.2x
  per era: **x5 holds twice and is clipped at the battleship tier** (full ratio fill 19,776).
- Reference group alive at 180 s / 180 s / 142 s / 118 s / 70 s / 52 s down the ladder; from the
  cruiser era it dies at every seed, so survival seconds is the signal above `e1b_cruisers`.
- `e1b_cruisers` (12 ships, 46,700 strength) loses the group 5 of 6 while `control` (4 ships, 26,247)
  never does - hull quality beats ship count and total strength.
- Not committed: `combat-data/` is gitignored.

## 2026-12-02 (station bench + the station freighter published; site was 4 commits behind)

- The repo was **ahead of `origin/main` by 4 commits** (the bomber/PD II work), so the live site had no
  station data at all. Pushed those, then rebuilt on top.
- `build-site.py --source /mnt/fire/StarDrive` now yields **91 designs**, 60 matrix rows, 159 specs.
  `skill.html` carries the five-station food table, the four station rules, the planetary-rearm
  finding and the new "A dedicated station freighter has nothing left to buy" subsection; `ships.html`
  gained `LLM Kuma Station Runner` with its grid and signature.
- Fixed a stale lede: `ships.html` said "Thirty-eight hand-authored era-1 hulls" while listing 90; it
  now prints `len(designs)`.
- Published as `1774561`, live `skill.html` md5-verified against the repo copy.

## 2026-12-02 (vanilla baseline v1 pinned: 6 rungs, anchor exact, 36 flights)

- `combat-data/baseline-v1/` — `ladder.tsv` + `run.sh` + `score.py` + `README.md`. Vanilla,
  blackbox (no game-code change). Combined Arms is deferred as a separate project until Danny says
  otherwise; STSA stays a baseline to port, not the working target.
- Pinned: 180 s, seeds `12345 777 9 42 2024 31337`, preset `bare`, one line per file, one process
  per flight, no `orders`/`stance`/`fleetstance`/`tactic`/`difficulty`. Reference group is flight a
  (`KIN R6 Dual`, `Hellstorm PD4`, `Broadside LRM`, `Intcept PD`) in `escort=`.
- Win rule is **survival only** (`escortsEnd > 0`): the harness has no attribution and the fleet
  dies with the reference group untouched at `r1` seeds 9/42/777 (escort hp 4.0/4.0), so "fleet lost
  a ship" cannot be credited to it. Fleet losses stay in the row as `fleetLost`/`fleetStrengthEnd`.
- Ladder, outcome at 6 seeds: `control` 2/4 reference alive (fleet 4/6, 26248, step 3 every seed),
  `r1_spearhead` 4/4, `r2_hellmaker` 4/4, `r3_mixed` (Apollo+Hellmaker) **1-3/4, the only rung with
  spread**, `r4_apollo` 0/4 with the fleet intact at 42 254-42 308, `r5_dreadnought` 0/4.
- Anchor PASS: `control` at seed 12345 = escorts 2/4, fleet 4/6, step 3, strength 26247.457,
  identical at all six seeds (only escort hp moves, 1.59-1.69). 36 flights, 0 fail, 0 hang; the
  30-flight sweep takes 93 s.
- Rung hazards measured: two `Hunter mk1-a` pooled 601 against a 625 minimum ->
  `FailedToCreateAFleet`; `Sweeper` (bomber), `ManOfWar` (troopShip) and 3x Hellmaker form no fleet;
  **`IronMaiden mk1` hangs** (3.5 min wall clock past a 180 s duration, spamming
  `ThreatMatrix.SetSeen does not accept our own ships!`, no JSON) — `run.sh` now times out each
  flight at 120 s.
- Recorded in `FLEET-SCENARIOS.md` §Baseline v1; `results.csv` is the training-row shape (one row
  per rung+seed, knobs included).

## 2026-12-02 (which class carries the PD II bill: cruiser, at 5 hulls)

- **Measured crossover to wipe a PD II world** (900 shield + 0.2/s recharge, `seed=41700`, 600 s,
  `combat-data/bb-class-*.txt`): **48 gunships** (`Light Ancient Bomber`, 2 bays, 26 bombs a hull;
  24 hulls = 525 bombs floor 388, 36 = 827 floor 86, 48 = **wiped 94 s**), **18 frigates**
  (`Hellmaker mk1-a`, 6 bays, 90 a hull; 15 = 885 floor 30, 16 breaks shield but pop only 3.33 ->
  1.80, 18 = **wiped 116 s**), **5 light cruisers** (`Sweeper mk1-a`, 7 bays, 264 a hull; 4 = 873
  floor 58, 5 = **wiped 174 s** 5/5 alive), **2 battleships** (`Alliance`, 1 705 a hull).
- **Cruiser is the first class a line-sized formation pays in.** Bays are nearly flat up the ladder
  (2 / 6 / 7 / 10) while capacity is 26 / 90 / 264 / 1 705, so going up a class buys magazine, not
  launchers. Frigates are not cheaper: 18 hulls, 5 dead, for the same world.
- Small hulls die while emptying (14 frigates end 6/14, deliver 818 of 1 260); the cruiser wing ends
  5/5. First bomb times invert the class order: 23 s cruiser, 35 gunship, 45 frigate, 85-91 s
  battleship.
- Caveat: stock designs only; vanilla ships no corvette/frigate mainline bomb hull, so the counts
  are what the roster buys, not a hull-volume limit. Written into the lab skill ("Which class
  carries the bill") and `BOMBER-SCENARIOS.md` §21; site rebuilt; not pushed.

## 2026-12-02 (vanilla's bomb hull is a battleship, and `Bombard` costs the line)

- Vanilla has one bomb module, `NuclearBombBay2x2` (4 internal, 2x2); the magazine is
  `OrdnanceLocker` 130 / `OrdnanceLockerSmall` 22 and a bomb costs 2 ordnance. 143 designs carry a
  bay, and **bays and lockers are separate choices**: `DevilSpore mk1-c` is 14 bays on 616
  ordnance (308 bombs, a burst hull) while `Alliance-Class Mk Ia Hvy Assault`
  (`Terran/Battleship`, `Role=bomber`) is 10 bays on 3 411 ordnance, ~1 700 bombs.
- PD II (900 shield), same planet and seed as the ladder (`combat-data/bb-shield-{1,2,4}.txt`):
  1 hull 258 bombs, shield never fell, **destroyed at 191 s**; 2 hulls (20 bays) 1 102 bombs,
  shield 0 at 283 s, **wiped 355 s** with 55 %/73 % left; 4 hulls (40 bays) 1 273 bombs, shield 0
  at 182 s, **wiped 198 s** at 100 %. The 32-bay bomber wing got 660 bombs and no ground hits.
- First bomb 85-91 s (the battleship approach is clamped to 300 and must swing into the bomb
  orbit), against 28.9 s for the stock bomber and 5.6 s for the STSA D7.
- **Cost of the order** (`bb-line-{orbit,bombard}.txt`, 4 hulls, seed 12345, 3 x
  `LLM M10R Hellstorm PD4`, bare planet, 180 s): orbiting, 4/4 untouched and 3/3 cruisers dead;
  bombarding, 4/4 alive but two at 89 %/75 %, **1/3 cruisers dead** and two at 100 %, planet
  wiped 116 s. `DoBombard` orbits and drops bombs without disabling weapons, so the ship fires
  back - but it holds the bomb orbit instead of chasing. Fit a flank: 2 hulls at PD II, 3-4 at
  PD III, never the line.
- Written into `combat-data/skills/llm-ship-construction/SKILL.md` (new "Bombs on a line hull")
  and `BOMBER-SCENARIOS.md` §20; site rebuilt; not pushed.

## 2026-12-02 (fleet knobs: the leash was a bug, and a spec file moves the battle)

**Retracts the 2026-12-01 knob results.** Two defects meant that sweep measured something other than
its knobs.

1. `orders=` was not a knob. A requisitioned AI fleet starts at `OrdersRadius = 0` on every slot
   (`SetAIDefaultTactics` reads `AverageFleetAttributes` before `Fleet.Update` fills it), so every
   `orders=` line flew a patched game. It is no longer used on any measured line - the key stays in
   the harness as a diagnostic - and every run now reports `radius=0`.
2. `Grid(lines.Length)` with `Spacing = 600_000`
   (`UnitTests/Planets/PlanetScenarioTests.cs:61,141,167`) places line *i* on a grid sized by the
   file's line count, and the fight is not translation-invariant: the same control line at seed
   12345 gives **2/4 attackers, fleet 4/6, 26247** as a 1-, 2- or 12-line file and **3/4, 3/6,
   19443** as line 0 of a 5- and 17-line file. Every per-line sweep in one file therefore compared
   battle positions, not settings - including the "leash >= 20k" and "fleet Artillery" headlines.

**Method that works:** one line per spec file (always a 1x1 map at 301001,302003), six seeds.
`combat-data/fleet-solo.sh <tag> <seed> '<overrides>'` flies one. With the leash untouched: control
2.0/4 attackers alive at every seed; `fleetstance=Artillery` identical; both tactic presets and
`difficulty=Insane` identical; `stance=Artillery` 2.7 and `stance=ShortRange` 2.5, each costing the
defender a ship in 2-4 of 6 seeds. Reach flip solo at 12345: control 1/4 attackers against 3/3 fleet,
attackers Artillery 0/4 - the old "Artillery belongs to the longer-reach side" rule is unsupported.
`FLEET-SCENARIOS.md` §Knobs rewritten; `planet-fleet-knobs4.txt` deleted, old knob files kept as
records.

Next if wanted: fix the placement so one file can be swept again, then re-ask whether a repaired
orders radius helps.

## 2026-12-02 (defence-tech gate: 32 bays stops paying at PlanetaryDefenseII)

The planet's defence buildings are a **tech threshold** - `PlanetaryDefenseI` 650 -> 300 shield,
`II` 1 650 -> 900, `III` 3 850 -> 1 900 plus System Defence Torpedo and Cloud Peak - so the
ladder was flown from the attacker's side: `bare` preset + `buildings=` (only what the tech
unlocks), `level=4;habitable=28;troops=23;money=0;dock=0`, `seed=41700`, 600 s, one arm per spec,
4 x `Neutron Bomber Mk2` = 32 bays (8 = 64, 16 = 128 at PD II/III). Specs `combat-data/arena-tech-*.txt` (published as `scripts/specs/arena-tech-*.txt`),
data `/tmp/tech-vanilla`; `t3` repeated exactly (660 bombs).

- wiped in 56 s / 54 s at PD 0 / `Military`; PD I (300): shield down at 79 s, wiped at 97 s.
- **PD II (900): 660 bombs, floor 262, zero ground hits, 0/4 alive.** 64 bays break it and wipe
  at 116 s; 128 bays at 80 s.
- **PD III (1 900): 8 bombs and dead at 17 s** (long-range buildings), 134 at 64 bays, 959 at
  128 bays with all 16 dead - the wing dies before it can spend the magazine.
- **Law:** a wing needs `shieldMax + 0.2 x seconds` bombs (1 bomb = 1 shield, regen 1 per 5 s)
  against `bays x 169`. PD I ~314, PD II ~922 (6 hulls), PD III ~1 916 (12 hulls on paper).
- **Stock bomber arrives at 28.9 s**, outside the 25 s `BombingLeadTurns`; the STSA D7 at 5.6 s.
  Buildings and techs are byte-identical between installs, so only the hull differs.
- Written up: `skill/SKILL.md` (new subsection after the planetary-defence gate) and
  `combat-data/BOMBER-SCENARIOS.md` §19; STSA half in `~/Code/STSA-Ship/specs/stsa-planet.md`.

## 2026-12-02 (bombs on the line: §18 - a battleship's 4 bays replace the bomber wing)

New **§18** in `combat-data/BOMBER-SCENARIOS.md`, flown in the STSA install but against the same
rules: `LLM-C9 Warblood Bombardier mk1` (the C9 battleship + 4 bays + 2 lockers, 24 of 1,124
cells, `Role` still `battleship`) on `packed`, seed 41600, one arm per spec. **8 hulls / 32 bays:
2,091 bombs, shield 1,900 -> 0, colony wiped at 290 s, 8/8 at full health.** The same 32 bays on 4
dedicated D7 bombers: 389 bombs, all dead by 80 s; 4 Neutron Mk2 (§13.3) 652, 16 Maggots 254. One
hull alone is worse than none (54 bombs, dead) and the unarmed control fires 0.

The mechanism is the finding: `OrdinanceMax` on that hull is **7,076** because
`ShipDesign_Stats.baseOrdnanceMax` sums every module's `OrdinanceCapacity` - 2 heavy photon (500)
+ 4 tri-torpedo (1,000) + 4 turrets (450) + lockers - into one pool that `DropBombsAtGoal` spends.
A torpedo battleship already carries 27x a bomber's locker load, so the bomb fit is 22 credits and
does not run dry (2,091 bombs = 7.4 % of the eight ships' pool). Caveat: the harness bombards with
every attacker; a real fleet pulls a `HasBombs` ship into `Bombard` and it leaves the line alone
(§16.9).

## 2026-12-01 (the bomb question was already answered here; the recharge prose was not)

**Read `combat-data/BOMBER-SCENARIOS.md` before flying a payload arm.** It already had the law (§1:
`NuclearBomb` is `BombHardDamage 1`, so a bomb removes 1 shield and nothing else) and the scale (§10.1
`def-packed-*`: 16 `Neutron Bomber Mk2` delivered 1,107-1,515 bombs, the 1,900 shield bottomed at 405
and ended full; 32 of them wiped the colony at ~87 s). An STSA arm flown today (8 bays, 208 ordnance,
`escort=` of the fleet's C9 + 2 frigates, same `packed`, `seed=41600`) landed 48 bombs and took a
100-point shield to a floor of 58, then 61 bombs on the unshielded planet made 32 aimed hits (52 %)
for 4 hp of 143 and 0.91 B population - the low end of the same curve. The STSA seam
(`specs/stsa-planet.md`, the skill's planet section, `memory/stsa-ship.md`) now cites the lab's
numbers instead of presenting 48 bombs as a finding.

**One stale number corrected in §1.** It said recharge was "1 shield/s ... ~40 s from empty";
`Planet.UpdateOwnedPlanet` calls `RechargePlanetaryShields` once per turn (5 s), so under threat it is
1 per turn = 0.2/s, and no-threat is ~30 turns (~150 s) from empty. §10.1/§10.2 already said per-turn;
§1, S8 and §7 risk 1 did not. A new §17 records the cross-mod check and one observation §1 lacked:
`RepairBuildings(1)` behind `CanRepairOrHeal`'s `RollDice(100 - intensity)` healed the 4 hp inside two
minutes even at intensity 74-99, while population loss never returns - the mechanical reason glassing
only works on people.

The lab's own next flight is unchanged and needs no mod: §13.6 #1, `Fang Bomber mk1` x8 vs 16x
`Maggot` vs 4x `Neutron` on `packed` minus the long-range pair.

## 2026-12-02

**Freighter throughput closed (M58) - the `cargo` verb.** `UnitTests/Ships/FreighterCargoTests.cs`
is the scenario behind `_runner cargo <spec>`: `design | systems | colonies | freighters | turns |
tag | overrides` (`combat-data/cargo-scenarios.txt`). It builds 2-3 solar systems 250,000 apart,
one or two colonies each, makes the first a surplus farm world and the rest importers that work no
farms, then hands every idle freighter the importer with the least food on the way each turn, the
same rule `Empire.LoadFreightersAtTheirColony` uses, and counts pickups and unloads. Support pieces:
`StarDriveTest.AddDummyPlanetToSystem` (second colony in an existing star) and a `Compile Include`
for the new file. Importers need `Food.Percent = 0` - a dummy colony with fertility farms for
itself until then, which made the first run look fed with zero freighters.

Measured (3 systems x 2 colonies, 5 x 150-food stores, 100 turns of 5 s, farm 40/turn, 1 B
colonies): L (174 hold) 4 ships deliver 1,125 and keep all stores fed from turn 24; 8 deliver 1,161
with all 5 at cap; 12 M (39 hold) deliver 1,158 against the 8-ship 1,153. Throughput is set by the
trip (~11-20 turns a cycle), the store (a 174 hold on a 150 store leaves with 41) and one inbound
ship per store (`IncomingFood` closes it) - the hold only sets the load. Written into §7d as a
measured table plus four rules, and M58 is now ANSWERED.

**The freighter was benched and published (same day).** `Prototypes/LLM Owl Freighter.design` is the
first LLM freighter: the stock L's Owl3 hull, 3 x `ContainerDeck` + 8 x `MediumCargoHold` = 153
food, no `BasicCargoHold`, so 288 mass against 328 and `stl` 247 against 217, completion 100 %, role
freighter, zero issues. In the same sweep it delivers 849 / 1,130 / 1,160 at 2 / 4 / 8 ships against
the stock 855 / 1,125 / 1,161, average pickup 41.4 against 41.0 - a lighter, faster ship with a hold
21 units smaller moves the same food, because the pickup is capped by the store's free room. Published
as the fourth row of the §7d table plus a "hold is a floor, not a rate" paragraph.

**Seam to remember:** the scenario seed is the line index (`DefaultSeed + index`), so appending a
design re-rolls every earlier row (the stock numbers moved 363 -> 374, 1,120 -> 1,125). Regenerate the
whole spec and quote one run; never splice rows.

Site rebuilt: 90 designs, 60 matrix rows, **16 open, 44 answered** (M58 flipped). This time
`index.html`, `ships.html`, `skill.html`, `skill/SKILL.md` and the new `ships/LLM Owl
Freighter.design` page were copied back, committed (`d47adcf`) and **pushed to `main`** - the site
is live. `build-site.py`'s row-count fix went out with it.

**Freighters supply stations too - checked in code, not yet flown.** `Plan.PickupGoodsForStation` /
`DropOffGoodsForStation` carry a `TargetStation` (`ShipAI.cs:641`, `ShipAI.Goals.cs:498-521`), created
by `SupplyGoodsToStation` from `MiningOps.cs:233` (mining station: food, or production for a cybernetic
empire) and `ProcessResearchStation.cs:207` (research station: production), dispatched by
`Empire.TryDispatchGoodsSupplyToStation`. The load is sized on the station's own hold:
`ExportableFood(exportPlanet, Ship, eta)` (`Planet_Trade.cs:374-386`) uses `CargoSpaceMax`, or
`MiningStationCargoSpaceMax` = 50 % of it (`Ship_Cargo.cs:36`), minus `TotalRefining x 1 food`
(`GamePlayGlobals.cs:46`) over the trip; only `ExportFood` gates it (a station has no `ImportFood`),
and **there is no station-side `IncomingFood`**, so two freighters can be sent at one station and the
second leaves cargo aboard. `UnloadGoodsForStation` (`ShipAI_Trade.cs:105-137`) gives a mining station
`MaxSupplyForMiningStation` (half the hold kept as its refining buffer), anything else `CargoSpaceFree`.
Empire feedback: `IncreaseFastVsBigFreighterRatio(UnloadedAllCargo | ExcessCargoLeft)` plus
`UpdateAverageFreightFTL/CargoCap` and maybe `CheckForRefitFreighter(ship, 10)` - a hold bigger than
the station reads as waste and shifts the AI toward smaller, faster freighters. Written as a §7d
subsection (`skill.*` republished and pushed); a station variant of the `cargo` scenario is the next
flight if it is wanted.

Game checkout note: `/mnt/fire/StarDrive` is 49 commits ahead of `origin/main` with 638 dirty files;
upstream had moved 38 commits on (28500cf5c) without touching `ShipAI_Trade.cs`, `Planet_Trade.cs`,
`Ship_Cargo.cs` or `SupplyGoodsToStation.cs`, so **no pull was needed** and none was done.

## 2026-12-01 (fleet work)

**The planet harness can now fly a fleet.** `UnitTests/Planets/PlanetScenarioTests.cs` (untracked,
not committed) gained a `defend=` override plus a fleet tick, and `combat-data/FLEET-SCENARIOS.md`
+ `combat-data/planet-fleet.txt` are the write-up and the spec. Work in `/mnt/fire/StarDrive`:
builds with `/mnt/fire/.dotnet8/dotnet build ... -p:EnableWindowsTargeting=true`, runs under
`WINEPREFIX=/mnt/fire/.wine-stardrive` with `STARDRIVE_LOG_FILE` set (the game takes
`game/blackbox.log` exclusively and the harness dies without it).

The laws it records: a ship joins a fleet only if its warp range is good enough
(`ShipIsGoodForGoals`, `Ship.cs:2202`), the ratio table picks the fleet's tiers
the whole empire's build flags reach, and `ExtractShipSet` takes one core set per fleet - so
`defend=` is a pool, not a roster (six spawned, four in the fleet). Flanks are assigned in one
function, `SortIntoFlanks` (`Fleet.cs:397`): non-warship to the Rear, which swallows carriers
before the carrier branch can run, so a carrier always sits in the **rear**; then command ship to
the Center; then `ArmorMax + ShieldMax >= average` to the **Screen** (tanks, not fast ships); then
`WeaponsMaxRange >= average` to the Center; the rest alternate Left/Right. Stance defaults exist
only for AI fleets (`SetAIDefaultTactics`, `Fleet.cs:591`). Only the task's step 3 issues fleet
orders: `ClearAreaOfEnemies` gates it on `ArrivedAtCombatRally`, and in two of three flights the
fleet never got there, so the ships fought on their own `ShipAI` and the fleet never gave an order.
Splitting/rounds need `Difficulty > Normal` and a non-player, non-faction empire, and 1.5x the
cluster's strength.

First three flights (180 s, bare planet, attackers in the `escort=` slot - the attacker slot orders
bombard and a bombless gun ship parks there all run): the defenders were 4/4 at 100 % while killing
two attackers, because `LLM Broadside LRM` (13,000 range) outsat the short-range attackers' reach.
Left out of every fleet: the two `LLM KIN R6 Dual` (cruiser) at the "build cruisers" tier.

## 2026-12-01

**Station and freighter building added as §7d** of `SKILL.md` ("Civilian and orbital hulls:
freighter, colony, construction, station"), plus knobs 20-21 and matrix rows M57-M60. All of it is
code-plus-content reading, not flights - nothing was flown, so the header percentage stays 45 %.
The laws it records: the role is re-derived from module **area** (`RoleData.cs:30-99`), so a
freighter is cargo cells against hull surface (>= 50 % on a non-freighter hull, >= 1 % on a
freighter hull, cargo-less freighter hull reverts to Unclassified, guns therefore compete with
the hold); `CargoSpaceMax` is the plain sum of `CargoCapacity` and loading caps at 20 shuttles
(400 cargo); `ContainerDeck` is the best hold at 2.92 cap/cell (the 2x2 `MediumCargoHold` is
1.50); the 24 stock freighters run 32-70 % cargo cells, 11-444 capacity, 0-2 guns; and a station
is an orbital the **planet** builds - 27 orbitals / 3 shipyards, wanted counts by colony rank
halved without a war, upkeep x0.35, and the governor builds `BestStationWeCanBuild`, so a
cheaper station design becomes the empire's default everywhere. Station validator extras:
no-command Critical, second command module Major past 500 cells, hangars+`HoldPosition`
Critical, platforms exempt from no-command and from `LowOrdnance`. Freighter throughput was left
**OPEN (M58)** at this point, with only `arena`, `planet` and `check` verbs; the `cargo` verb
closed it on 2026-12-02 (entry above).

Also fixed `build-site.py`'s row count: it matched `^\| M\d+ \|`, which silently skipped the
bold rows (`| **M41** |`), and the open count was hard-coded as "Seventeen". Both are now read
from the matrix itself, so index and skill agree (60 rows, 17 open, 43 answered). Only
`index.html`, `skill.html` and `skill/SKILL.md` were copied back into the repo.

Two core sections added to `combat-data/skills/llm-ship-construction/SKILL.md` (the file
`build-site.py` publishes as `skill.html`), both mod-agnostic:

- **Design sets and the research walk** - the walk is over designs, not techs:
  `UseShipTechProgression` re-scores the cheapest bill each pick (plus the hull shortcut) when
  `DisableShipPicker`; `EnableShipTechLineFocusing` instead keeps one `BestCombatShip` until it is
  buildable and multiplies bills by `researchDepth / techsResearched`. Vanilla measured: 170
  priceable Human designs = 68 techs, 22 off the top ship's path (16% of sticker). Corridor for
  free; dead ends, branches-per-rung and bill shape are what make a set branchy. Rules: an
  off-path budget per rung capped at that rung's bill, and essential roles scheduled rather than
  drifted into. The switch is a tie-breaker, not a repair.
- **The planetary-defence gate: when a troop ship pays** - `TotalInvadeInjure` is the sum of
  military buildings' `InvadeInjurePoints`, applied in full to every landing troop, so the
  troop-ship question is a tech-score comparison. Defence ladder read 2026-12-01:
  `Military` 150/150, `PlanetaryDefenseI` 500/650 (+1 injury), `II` 1 000/1 650 (+2, cum 3),
  `III` 2 200/3 850 (+2, cum 5), pads 550/800. Attacker: `FigateEngines` 220/360 lands bomb bays,
  `ShipboardAssault` 600/1 100 lands `TroopAssaultBay`, `SustainedWarefare` 750/1 850 the 6x3
  barracks. Rule: troops while defence reach < 650, numbers 650-1 650, bombers from 1 650, waves
  from 3 850. The skill says to re-read `Buildings/Military/*.xml` and `Technology/.../Planetary
  Defense*.xml` every mod change and recompute reach from the `<RootNode>` chain.

## 2026-11-30

Skill change only, nothing renamed. `combat-data/skills/llm-ship-construction/SKILL.md`
(the file `build-site.py` publishes as `skill.html`) gained three things:

- a naming rule at the top: every design the skill authors is marked LLM-made with a name
  prefix, `LLM ` today (STSA writes `LLM-`, old batches carry `AI `/`FULL `/`KL `), and the
  prefix is an explicit per-mod **switch** set once per skill - existing designs are not
  renamed. All 89 published ships already carry `LLM `.
- §10b *One skill per mod, and the roster report*: a table of what carries across content
  roots (the code laws: pre-combat killers, power store before flow, stance range formula, PD,
  the fire check, `taken/dealt`) against what must be re-scanned per mod (hulls, modules, tech
  prices and gates, dead modules, role flags, roster); plus the STSA roster shape - line as
  research-cost groups, marginals not keys, dead-end column, permanent `G0`/`G0b` labels,
  W-D-L scored on the last sample's `HealthPercent` - pointing at
  `~/Code/STSA-Ship/tools/line-groups.py` and `aar.py` as the worked tools.
- matrix row **M56** (open) for the one-skill-per-mod work, so the next mod's skill is cloned
  from this file with every content table re-scanned rather than copied.

Rebuilt the site into `/tmp/sitelab` and copied back only `skill.html` and `skill/SKILL.md`,
so no other page churned. Nothing was pushed.

## 2026-11-29

Cloned into the hub; before that the only local copy was `/tmp/site`, which a
reboot would have deleted.

Nothing is hand-written. `build-site.py` owns the templates and CSS, and is run as:

    python3 build-site.py --source /mnt/fire/StarDrive --out ~/Code/stardrive-ship-lab

Inputs, all from the game checkout: `combat-data/skills/llm-ship-construction/SKILL.md`
(-> `skill/SKILL.md`, `skill.html`), `combat-data/STATE.html` (-> `state.html`),
`game/Content/ShipDesigns/Prototypes/LLM*.design` (-> `ships/*.design`, `ships.html`),
and `combat-data/tools/*.py` plus arena specs (-> `scripts/`). So editing a generated
page by hand is lost on the next build — change the template in `build-site.py`.
The repo has no README; the nav's Repository button is the only pointer to the source.
