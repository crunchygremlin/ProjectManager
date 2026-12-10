# StarDrive

Canonical copy: `/mnt/fire/StarDrive` (btrfs, NVMe). Remote `TeamStarDrive/StarDrive`, branch `main`.

## 2026-12-09 (skill single-sourced: combat-data is logs only)

- `combat-data/skills/llm-ship-construction/` is now a **symlink mirror** of
  `~/Code/stardrive-ship-lab/skill/` (+ README stub), committed here as `59e1e2051`
  (path-limited; the staged BlackBox `docs/code-findings.md` work stayed untouched and uncommitted).
- Moved to ship-lab (commit `4abae69`, not pushed): `evolution/`, `nn/`, `BOMBER-SCENARIOS.md`,
  `kestrel{,5}-report.md`, `ANALYSIS-PROMPT.md`, `fleet-lab/README.md`, 36 tool `.py`/`.sh`,
  7 fleet-lab scripts. Fire paths kept live as **symlinks**, so no path broke; generated
  lineage JSON (gen1-4, era1, pools, piles, lin-*) stays here with the logs.
- Rule now: combat-data holds flight/arena/duel logs + specs + designs only. Skill edits go to
  ship-lab `skill/SKILL.md` + `references/<register>/`; add one §10b index row per new register.
- Plan + manifest: `~/Code/stardrive-ship-lab/plan/move-{plan.md,manifest.tsv}`.


## 2026-12-08 (BlackBox 00101 merged, rebuilt, deployed; telemetry untouched)

- Fetched `origin/main` (`bc0154398`, tag `jupiter-patch-1.60.00101`), stashed tracked+untracked
  local work, merged into local `main` (merge `5fd4b24e5`; local was 69 ahead / 6 behind).
  **Not pushed.** Sole pop conflict: `docs/code-findings.md` — upstream Item 42 kept, local
  deferred-return Item 42 renumbered to 43; markers cleared, file staged.
- Upstream 00101 (6 commits `6bdc7dfde`..`bc0154398`): AllowBoarding carrier button + shuttle
  recall (#577), RestrictAIPlayerInteraction speed ramp, colony scrap-on-right-click/planet-view-close
  (#564), ordered-target fix, boarding texts, PR #579. Ship_Game 16 files, UnitTests 8 — no
  combat-telemetry/combat-math file touched.
- Preserved untouched (still modified, uncommitted): `Ship_Game/Ships/CombatTelemetry.cs`,
  `UnitTests/Planets/PlanetScenarioTests.cs`, `UnitTests/Ships/CombatDataCollectionTests.cs`,
  `UnitTests/StarDriveTestContext.cs`.
- **SDK is `/mnt/fire/.dotnet8/dotnet` (8.0.428)** — wine prefixes (`/mnt/fire/.wine-stardrive`,
  STSA prefixes) have runtime only, never build there. Build (cwd `/mnt/fire/StarDrive`):
  `/mnt/fire/.dotnet8/dotnet build StarDrive.csproj -c Debug -p:EnableWindowsTargeting=true`
  → `game/StarDrive.dll` (4.4M). Deployed to all 4 STSA installs
  (`~/Code/STSA-Ship/stardrives/stardrive{1..4}/game/StarDrive.dll`). UnitTests not rebuilt/run.

## 2026-12-07 (the fleet sort: how a hull lands on a flank, and why the range knob is the standoff knob)

- **`Fleet.SortIntoFlanks`** (`Fleet.cs:397-437`) is a first-match-wins chain: role != Warship -> Rear,
  command ship -> Centre, `RoleName.carrier` -> Left/Right, `ScreenShip` -> Screen, `LongRange` ->
  Centre, else Left/Right alternating. Both tests compare to the mean of the fleet itself
  (`ShipAI.Combat.cs:299-311`): `ArmorMax + ShieldMax >= Defense`, `WeaponsMaxRange >= MaxRange`.
- **`WeaponsMaxRange` is also the standoff**: `Artillery`/`GuardMode` hold at `range * 0.9`,
  `AttackRuns` at `WeaponsAvgRange * 0.9`, `ShortRange` at `WeaponsMinRange * 0.9`, `HoldPosition` at
  max (`Ship.cs:1153-1169`). A design that adds a long gun to leave a flank also changes where it
  fights: moving four wings from Right to Centre with one 13,000 m launcher each cost 10 kills over
  7 seeds (66 -> 56).
- **A hull reaches Left/Right only by failing both tests**, so the flank is where a cheap, short-ranged
  hull goes; the mean is fleet-relative, which is why one design x10 can never form a flank.

## 2026-12-06 (the retreat rule, not the magazine, is what empties a fight)

- **`ShipResupply.Resupply()` tests health before ordnance** (`ShipResupply.cs:97-161`):
  `ResupplyNeededLowHealth` fires when `InternalSlotsHealthPercent < DamageThreshold(ShipCategory)`,
  which is 0.85 for `Unclassified`, 0.75 for `Reckless` and 0.5 for `Kamikaze` (`threshold * 0.5 +
  0.5`, `:77-95`). Such a hull leaves to repair at the nearest planet and - with no supply source in
  the fleet - never returns. The ordnance branch (`OrdnanceThresholdCombat` 0.10) is second, so the
  earlier "the magazine ends the fight" reading was half the story: a screen was measured dying at
  t=142 s in `state=Resupply` with 8,272 of 8,410 rounds still aboard.
- **`ShipCategory` is a `.design` header field** (`ShipDesign_WriterParser.cs:205`), so the retreat
  threshold is a design knob and not a code change. Measured on a ten-hull fleet at 7 seeds, both
  settings are worse than leaving it Unclassified: 66 kills baseline, 57 `Reckless`, 63 `Kamikaze`;
  replacement 10,648 / 9,296 / 16,801. A hull that stays is a hull that can be killed.
- **A rear `OrdnanceSupplyBay` cannot fix it**: one shuttle per bay on a 60 s `hangerTimerConstant`,
  the stock `Supply Shuttle` is 9 x `OrdnanceLockerSmall` (~200 ordnance), and external supply is
  `Rearm` only (`AcceptExternalSupply`) - it cannot repair the damage that triggered the break-off.
- **Cheapest hp in the game**: `Internal Bulkhead` 0.5 cost / 900 hp on `I` cells, `Reinforced
  Bulkhead` 2 / 3,600 on 2x2, `Structure` 0.5 / 200 on `IO`, against `Crystal Armor Small` 5 / 7,600
  on `O`. Filling a Dreadnought's 278 empty cells with them still lost the fight (F75) - modules are
  also targets.

## 2026-12-06 (a warship's magazine, not its hull, ends a 900 s fight)

- **`LRMmk3` holds 56 rounds per launcher** (`OrdinanceCapacity` in the module XML; 4x4, 246 cost),
  `OrdnanceLocker` 130 per 2x2 and `OrdnanceLockerSmall` 22 per 1x1. A `B2` battleship with 8 launchers
  and 50 lockers carries 6,948 rounds.
- **That is ~190 s of fire at a real 37 rounds/s burn**, and the flight log shows the consequence: both
  batteries enter `Resupply` at t=150 s (with 468-618 rounds still aboard), are still in that state at
  t=900 and end at 18 rounds. A +676-round magazine (`FB B2q`) moved the exit by 13-23 s, so the exit is
  not keyed to an empty magazine - the AI breaks off early and does not come back.
- **Design consequence**: a long-range missile battery is a burst alpha in this game, not a gun line; a
  fleet's sustained damage has to come from low-burn weapons (the `BigCannon` burned ~1 round/s against
  the LRM's 37) or from a supply hull. Recorded as F68/F70 and issue E9 in the fleet skill.
- **Armour is the cheap health**: `Crystal Armor Small` 5 for 7,600 hp; a statically bigger plate does
  beat a cheaper wall - cutting the screen to 458 cells to buy a third battery lost 2 of 3 seeds and the
  flagship, and cost 12,054 production to replace against 5,324.

## 2026-12-06 (production cost is the module sum and nothing else)

- **`IShipDesign.GetCost` = `BaseCost * ProductionPace`, and `BaseCost` = the sum of `ShipModule.Cost`
  over the design's slots** (`Ship_Game/Ships/ShipDesign_Stats.cs:81-112, 211-224`; `FixedCost > 0`
  overrides). Cells, hp, mass and layout never enter, so a fleet can be priced from its `.design`
  files alone - no build, no flight.
- **Armour is the cheapest health in the game**: `Crystal Armor Small` is 5 production for 7,600 hp,
  `Fighter Shield` 8 for 200 hp (~60x worse per hp). A hull built to a price drops shields long before
  plate; `FB G3 Generalist` (all 137 shields out, 5 armour cells out) flew 8/10/10 kept and 10/10/10
  kills against the fleet-optimised ten's 9/10/9 and 7/10/9 at the same 30,400 production. Numbers in
  `memory/stardrive-ship-lab.md`, skill row F65.

## 2026-12-06 (fleet warp: the capitals were under the fleet gate, so the wings set the pace)

- **`Ship.CanTakeFleetMoveOrders` requires `MaxFTLSpeed >= 10_000`** (`Ship.cs:306-312`), and
  `ShipGroup.UpdateSpeedLimit` caps the fleet only from hulls that pass it. B1/B2/B3 read
  1,500/1,650/1,500 in-system against the B4 wing's 18,627, so the screen was never in the cap and the
  wings arrived 40 km ahead of it.
- **The gate is ~571 thrust per tonne** (`WarpThrust / mass * 35 * P.FTLModifier`, 0.5 in-system):
  8.5M on a 14,850 t Dreadnought, 10.5M on the 18,450 t plated screen.
- **The new designs comply**: `FB B1p` 24,545, `FB B2p` 10,872, `FB B3w` 19,224 (plus `FB B4p`
  18,898); sort unchanged, `warpRange` unlimited. On a 60 km AI-fleet approach all ten cross at
  10,809-10,993 m/s and the screens are the closest hulls at t=8.
- A patch that included sub-10 km hulls in the cap was **reverted** - the 10,000 gate stands and the
  ships were built up to it. A per-step `UpdateSpeedLimit` in `Fleet.Update` stays: with compliant
  hulls and no refresh the fleet still splits (B1p 21,701 against the screens' 10,914). Skill row
  F63; numbers in `memory/stardrive-ship-lab.md`.
- The `owner=ai` lab knob (attack fleet owned by `ThirdMajor`) stays; it is untracked with the rest of
  `UnitTests/Planets/PlanetScenarioTests.cs`.

## 2026-12-06 (Broadside is two enum names, and the wrong one flies as Artillery)

- **There is no `CombatState.Broadside`** - only `BroadsideLeft`/`BroadsideRight`
  (`Ship_Game/AI/ShipAI/CombatState.cs:10-40`). A `.design` naming `Broadside` spawns on
  `Artillery` with no warning; the arm was bit-identical to baseline until the field was renamed.
- **`BroadsideLeft` on the B4 flankers: kept 7/7/5 and killed 7/9/2 against 7/6/5 and 7/5/3** for
  `Artillery` (3 seeds, 900 s, same pool); `BroadsideRight` is the baseline. The left flank is wiped
  6 of 6 in every arm, so the stance is not what costs the flank its hulls.
- Broadside stands at `WeaponsAvgRange x 0.9` (4,590 m here), not max range - the enum docstring is
  wrong.
- Skill rows F61/F62; numbers in `memory/stardrive-ship-lab.md`.

## 2026-12-05 (GuardMode belongs to no flanker; a parked enemy cost it 2 hulls)

- **No active arm flies `GuardMode`.** Every `B4p`/`B4q` sample reads `Artillery` (18,278 of 18,278);
  the `GuardMode` rows were the enemy `FB B4 Flanker` still in the `defend=` list. Flank stances in
  use are `Artillery`; `GuardMode`/`HoldPosition` are the stationary ones to avoid on a flank.
- **With the enemy no longer parked** (four `B4p` instead of four `B4`): kept 6.0 vs 8.0, killed 5.0
  vs 7.0 on the same fleet. Earlier fleet-vs-loose numbers in F55-F58 were against a handicapped
  pool; `fb_wingarty` is the corrected arm.
- Damage per hull corrected: screen 0.15, left 0.19, right 0.01, centre 0.07.
- Skill row F59; numbers in `memory/stardrive-ship-lab.md`.

## 2026-12-05 (warp arrival order: the light hulls land 40 km ahead of the fleet)

- **`GatherAtAO` vs `CombatMoveToAO`** (`Fleet.cs:2274-2279`) are just `MoveOrder.Regular` vs
  `.Aggressive` into the same `ShipGroup.MoveTo` (`ShipGroup.cs:424`), which orders every ship
  separately - so on a 60 km approach each hull warps at its own `FTL = WarpThrust/mass`. At t=10 s
  the 310-cell wingers are at 7.9 km from the planet and the 7,400 t screens at 49 km: **the wings
  take the first volley in every fleet**, whatever the sort says.
- **A hull with no weapons goes to `UnarmedRange`** (`Ship.cs:1166`, 10,000 m) and `Artillery` returns
  `Error` without a target, so a disarmed wing idles in the enemy ring. Armour is what keeps the guns.
- **`FB B4q Flanker`** (145 armour cells, own warp, 7,000 m guns, `Artillery`) lifts kept 7.3 -> 8.0
  and cuts wing damage 0.37 -> 0.26, but cannot make the wing a screen: the defence test caps every
  Left/Right hull under the fleet mean. Bigger wing hull is the next step.
- Numbers and the arrival table in `memory/stardrive-ship-lab.md`; skill row F58.

## 2026-12-05 (fleet vs loose at identical hulls: 6.0 kept, 7.7 killed)

- A player fleet of ten against the **same ten designs loose** keeps 6.0 of 10 and kills 7.7 of 10
  (3 seeds). The loose side is down to one hull in two seeds; every attacker survivor is a centre
  hull, and the screen carries the damage at 0.73-0.86 hp.
- **Same designs, not same stats:** `ActualMaxHealth` multiplies by the owning empire's `HealthMod`
  (`ShipModule.cs:268`), so the AI defenders carried 18.94M armour / 202,922 strength against the
  player fleet's 15.83M / 196,722 - the fleet won from a 20 % armour deficit.
- The kill rate is the same as against the older parked-hull pool, so the walkover is the fleet and
  its arrival, not the enemy's hulls; the old pool only cost the fleet 0.5 of a hull more damage.
- The arm has hit its ceiling: hulls kept is the discriminating metric, and a contested fight needs
  a defending fleet (`defendloose=1` removed), not a tougher design.
- Skill row F57; numbers in `memory/stardrive-ship-lab.md`.

## 2026-12-05 (a parked flanker is a stance problem: `GuardModeRange`)

- `GuardMode` and `Artillery` share the `max range x 0.9` standoff and the same movement tactic
  (`CombatAI.cs:64`); `GuardMode` differs in **combat entry**, a flat `Ship.GuardModeRange = 5000`
  (`Ship.cs:1030`), so a flanker on it reaches its slot and never joins the fight. `Artillery`
  enters at sensor range and moves to hold its range.
- **A flanker must out-reach the screen and under-reach the fleet's range mean.** With the 1,000 m
  screen aboard the mean is 7,350 m, so 7,000 m guns keep `FB B4p Flanker` on Left/Right; measured
  7.3 kept / 7.7 killed against 6.7 / 4.7 for the same fleet with `GuardMode` 8,000 m flankers.
- `fleet.html` playback tags each attacker **flank + billet** on the map and in the roster
  (`sB3`, `cB1`, `LB4p`), no hover required.
- Numbers and caveats in `memory/stardrive-ship-lab.md`; skill rows F55/F56.

## 2026-12-05 (a screen's standoff is its longest gun)

- **The stance is not the lever.** `Artillery` (what `Fleet.SetAIDefaultTactics` stamps on a screen)
  holds at `WeaponsMaxRange * 0.9` (`Ship.cs:1166`), so an 8,000 m gun makes a 7,200 m standoff no
  matter what the ship is for. A screen that has to close needs its **longest** weapon short.
  `FB B3p Plasma Screen` (6 x `PlasmaThrower`, 1,000 m) holds 900 m on the same stance and takes the
  damage the fleet used to: 0.25 hp lost per screen hull against 0.08.
- **`GuardMode` is not a range band.** It has the same `DesiredCombatRange` as `Artillery` and the
  same tactic (`CombatAI.cs:64`), and differs in **when combat starts**: `Ship.GuardModeRange = 5000`
  (`Ship.cs:1030`), so a GuardMode hull only enters combat at 5 km instead of sensor range.
- **`strength` counts module hp**, so swapping six 7,830 hp turrets for 2,500 hp plasma throwers cut
  `strength` 40,704 -> 7,984 per hull while `armor` rose. Compare `armor` before believing a strength
  drop means a weaker hull.
- **`plate_front()` in `build_human_billet.py` plates over any gun not in `FRONT_KEEP`** - add new
  guns there or most of a battery vanishes silently at build time.
- Numbers, arms and caveats in `memory/stardrive-ship-lab.md`; skill row F55.

## 2026-12-05 (later) - `defendloose`: the control arm that removes the fleet, not the hulls

- **The planet harness can now fly a defender pool with no fleet at all** (`defendloose=1`,
  `UnitTests/Planets/PlanetScenarioTests.cs`): the hulls still spawn in the `defendring=` spiral and
  are ordered `OrderToOrbit(planet, clearOrders: true, MoveOrder.Aggressive)` individually, but
  `CreateTaskFleet` is never called - so no ship is sorted into a flank and no arrange stance is
  stamped. That makes "same hulls, same strength, no sorting" a flight instead of an assumption.
- **Loose attackers too:** an escort spawned at `spawnat=` with no `fleet=` used to sit still (the
  orbit order was only given when `approach <= 0`), which would have made a loose-attacker arm
  measure nothing. The order now also fires when `preset.Fleet` is empty.
- **Per-ship `strength`** (`ship.GetStrength()`) is in the fleet sample, so two sides can be matched
  on the game's own metric. The generalist control `FB G1 Generalist` (one design, ten copies, built
  by `build_g1()` in `build_human_billet.py`) landed at 31,833 per hull against the billet fleet's
  31,510 and 1,517,600 defence against 1,515,010 after one trim (a spare HVTurret).
- Numbers and the caveat are in `memory/stardrive-ship-lab.md` and F54 of the `fleet-design` skill.

## 2026-12-05 (late) - a dark bridge disables warp, and a jump is measured in the air

- **`engines=Disabled` is not always thrust.** `GetEngineStatus` (`ShipEngines.cs:65`) also refuses on
  `!owner.HasCommand`, and `HasCommand` comes from `Active` **and Powered** command modules
  (`ShipStats.cs:87`). Power is reachability, not a budget (`Ship_PowerCalc.Recalculate`): a plant
  lights its footprint plus `PowerRadius`, and only a plant seeds a conduit. The `FULL Dreadnought`
  prototypes in `Content/ShipDesigns/Prototypes` put the 1x1 `Cockpit` at (14,49), four cells off any
  powered conduit - so B1/B3 read `cmd=False engines=Disabled` with **190 kN / 864 kN of thrust**, and
  so does the unmodified prototype. Fix: move the cockpit orthogonally beside a reactor, one 1x1
  module (`move_command_to_plant()` in `build_human_billet.py`); a bridged hull is powered by
  construction (plant `PowerRadius` 1).
- **The gate's 10 km is measured in flight, not on paper.** A jump is
  `PowerDuration(Warp) * MaxFTLSpeed` and `MaxFTLSpeed` carries `WarpPercent`
  (`Ship_Movement.SetMaxFTLSpeed`): B1 read 12 km / ftl 3000 at spawn and **5.9 km / ftl 1500** flying,
  so it was still refused at t>=1. One more reactor makes `store / (draw - flow)` negative and
  `PowerDuration` returns `float.MaxValue` - the jump is then limited only by the 10 km test. A
  `WarpEngine_2x2` (468 kN warp thrust) does it from the thrust side but draws 35 power, which
  shortens the duration, so on a hull short of flow the reactor is the stronger fix. B1: reactor. B2:
  2x2 warp engine + reactor (the reactor cost one `LRMmk3` cell).
- **Result, `fb_billetform60`** (seed 3333, 60 km spawn, 900 s): all ten spool at t=2 and are **all ten
  in warp at t=4**; the body is 6.9 km wide at t=4, 37 km at t=6, 45 km at t=10 as the 18.6 km/s
  Flankers leave the 1.5 km/s Dreadnoughts behind; the first hull is put down on the well edge at
  7.9 km by t=10, the slow half arrives at 33.5 s. **7 of 10 kept, 36 of 36 defenders destroyed**,
  the fight running from ~40 s. One warp, not one arrival - the gate releases the body, each hull's
  speed decides where it lands (M3).
- **The approach now has a contact leg** (`PlanetScenarioTests.cs`): when the body reaches the well
  edge (`GravityWellRadius + fleetSpan`, or 120 s fallback), the harness ends the clear-area task at
  the ring and gives the fleet a second `Fleet.MoveTo` to `planet.Radius + 6000` with
  `MoveOrder.Aggressive`. The well clips that jump and the last 6 km is sublight, in formation, where
  the defence ring meets it. New sample fields `engines`, `hasCommand`, `ftl`, `warpRange` (clamped at
  1e9 so the JSON stays valid - `MaxValue` duration used to abort the write).

## 2026-12-05 - a planet has a well only if something sets one, and a jump is a power budget

- **`GravityWellRadius` is a renderer side effect.** It is `{ get; internal set; }` and is assigned
  only in `InitializePlanetMesh()` (`SolarSystemBody.cs:356-362`), which the game calls only from the
  universe screen (`UniverseScreen.cs:462`). A planet built by a unit test therefore has radius **0**:
  no warp-step clip, no inhibition, nothing for `GravityWellRouter` to route around - every fleet
  flight in the lab before 2026-12-05 ran with gravity wells effectively switched off. The scenario
  harness now sets the same formula from `Universe.P.GravityWellRange * (1 + ln(Scale)/1.5)` in
  `MakePlanet`, and logs it (scale 1 -> 8 000 m).
- **M2, planet inhibition** (`references/movement/m2-planet-inhibition.md`): the well is an inhibitor
  through `IdentifyGravityWell` (`SolarSystem.cs:363-381`) and `UpdateHyperspaceInhibited`
  (`Ship_Warp.cs:141-179`) - 1 s on the rim, and no spooling while inside. `HoldingWellRadius`
  (`SolarSystem.cs:400-411`) returns 0 in friendly projector range, so "a well" and "the enemy's well"
  are different things. Measured: Dreadnought/Apollo held at 7 558-7 818 m, Hades not held at 23.9 km.
- **M3, the jump budget** (`m3-warp-power.md`): one jump reaches
  `PowerDuration(Warp, PowerCurrent) * MaxFTLSpeed` (`Ship_Warp.cs:240-245`) but the gate only tests
  10 km (`ShipEngines.cs:71-87`), so a longer leg is flown in hops. Stock numbers: Dreadnought and
  Apollo unlimited, Hades 2 s = 41.4 km, Blockade buster 1 s = 42.3 km. A 44.5 km leg put the four
  unlimited hulls at the ring by t=10 and left the six finite ones 30 km back, re-spooling.
- **The fleet gate refuses a class, not a ship:** `EnginesKnockedOut` is set whenever `Stats.Thrust
  <= 0` (`Ship_Movement.cs:255-262`), so a hull with no engine modules can never be part of the 0.95
  surface. The billets are in that state (B1, B3) or under the 10 km range test (B1, B2).

## 2026-12-05 - `references/movement/` is the third register, and the warp end is a clip

- **New resource directory**, same shape as `references/strategies/`: `SCHEMA.md` plus one file per
  mechanism, `m<N>-<slug>.md` (mechanism / status / topic, then engine, trigger, design, evidence,
  open). The skill's `references/strategies/` paragraph now points at it (SKILL.md:2291).
- **M1 is the warp end** (`references/movement/m1-warp-end.md`): a warp step is clipped where it
  crosses either a gravity well entry (`SolarSystem.GravityWellEntry`) or the AI's own exit circle
  (`ShipAI.WarpExitPos/Radius`), whichever is nearer, and the ship is put down at the crossing
  (`Ship_Warp.cs:93-115`). A well clip also inhibits warp for 1 s; the ship drops to `MoveState.
  Sublight` with its own `MaxSTLSpeed`, and the stop margin is `3200 + MaxSTLSpeed*3`.
- **The fleet gate is 95 % of surface** (`ShipGroup.cs:581`, `Fleet.cs:3304`), and a hull already
  within 1,000 m of its slot reports ready so the rest can go (`ShipEngines.cs:100-158`) - that is
  how half a fleet can jump and half crawl. Inhibition: global event 5 s, unfriendly well 1 s, enemy
  inhibitor 5 s. A friendly projector range cancels the well entirely (`SolarSystem.cs:405-411`).
- **Copied to the published mirror**: `~/Code/stardrive-ship-lab/skill/references/movement/`.

## 2026-12-03 — mod resources are a directory with a schema, one file per cluster

- **Schema.** `references/mods/SCHEMA.md`: one directory per mod, `<mod>/00-index.md` (the only entry
  point) plus `ladder.md`, `clusters/<id>-<slug>.md` and `notes.md`. Every file opens with
  `mod / kind / id / scope` and a pointer to the skill. Split by **cluster** only - the module
  catalogue a design is built from; races, rungs and systems are sections, never files, because
  clusters are few and enumerated while per-race files turn routing into a search.
- **STSA converted** from one 442-line sheet to 14 files (1,032 lines with the schema): index (flags,
  divergences, paths, commands, inventory, races, file map), ladder (rungs, rung buys, dials, plate,
  built line), 11 cluster files, notes (loading, dataset caveats, dead content, gaps). Old
  `references/mods/stsa.md` deleted.
- **§10b rewritten** to route skill -> mod index -> one cluster file, with the split rule and the
  no-resources-yet procedure updated. File map row and frontmatter follow it.
- **Four laws stay in the skill** (unchanged): per-shot weapon power against a zero `PowerDraw`; the
  pooled ordnance budget; `ModName` as spawn filter with `UseVanillaShips` deciding what loads; and
  scoring the damage exchange when hulls are mismatched.
- **The mod is checked per call, not remembered.** Core §10b opens with the check: `ls <game>/Mods`,
  then `grep -A9 '^  Mod:' <mod>/Globals.yaml` for `Name:` and `UseVanilla*`, then
  `grep -i '^ActiveMod' ~/.config/StarDrive/StarDrive.user.config` (`GlobalStats.SaveActiveMod`
  writes `Mods/<folder>/`; empty = vanilla). Pristine checkout: `Mods/` = `ExampleMod` only -> vanilla,
  no directory. STSA install `stardrives/stardrive1`: `Star Trek`, `UseVanillaShips/Techs: false`.
  Each index opens with the same `**Loads when:**` line, so the folder and the directory it routes to
  can be compared in one look. The site build copies `references/mods/` whole to
  `skill/references/mods/` and links each `*/00-index.md` from the page header.

## 2026-12-03 — one freighter per station is the whole shortfall lever (published)

- **Re-ran** the 8-line `station-pairs-scenarios.txt` (seed 9092, five stations at 5/turn, 100 turns)
  on the merged tree: Kuma 2 ships 1,054 / short 124 / fed turn 42, 5 ships 1,183 / 62 / turn 13,
  10 ships 1,169 / 63 / turn 13, 20 ships 1,219 / 58 / turn 12; Owl 1,100/110/39, 1,188/52/12,
  1,200/52/11, 1,209/50/10. Past one hull per station the run is flat and 1,106 / 2,627 food comes
  home with nowhere to go. The two-ship shortfall reads 124 now against 118 in the first run - the
  merged tree differs (Assault Shuttle added to the starter list, upstream ship changes) - same shape.
- **SKILL.md** §7d gained "One ship per station is the whole lever" (table plus four rules). Note
  `combat-data/skills/llm-ship-construction/SKILL.md` is **tracked** although `combat-data/` is
  ignored, so it commits normally (`8338ae119`) - the earlier note that it could not was wrong.
- **Site** republished: `819b662`, live `skill.html` md5 matches the repo exactly (`3d63fb3c...`).
- **Harnesses committed** (`706285b37`): TreatyVsWarPlanTests, PlanetScenarioTests, FreighterCargoTests,
  FreighterHullCarrierTests, their `Compile Include` lines and `AddDummyPlanetToSystem`.
  `StarDriveTestContext.cs` (STARDRIVE_TEST_MOD, for the STSA arena) and the big
  `CombatDataCollectionTests.cs` rewrite stay dirty on purpose.
- **Upstream merged** (`4f10d8fb7`): stashed the 12 upstream-overlapping dirty files, `git pull
  --no-rebase`, restored. One conflict, `docs/code-findings.md`, from both sides appending numbered
  items - the local return-to-hangar finding renumbered 29 -> 42 (upstream took 29-41). Branch 58
  ahead / 0 behind, `dotnet build UnitTests` clean, dirty 654 -> 648.

## 2026-12-03 — a supplier buys survival, and the support slot is only a label (measured)

- **Question.** Fly L3 into a window that actually empties a magazine, then check what the picker does
  for a race with no non-salvage support design.
- **600 s, reference arm, fifth slot only** (seeds 12345/777/4242): the lone Broadside is destroyed at
  37-40 s on every seed, so the unsupported arm never fires a second magazine; it trades all 4 ships
  for all 4 defenders. L2 keeps the boat to 430-600 s (4-7 refills), 9 of 15 ships, wins 3/3; L3 has
  4-5 refills, 4 of 15, wins 2/3; L1 dies at 174-211 s and wins 1/3.
- **Mechanism.** L2 (3 bays) refilled 16 times to L3's 14 over 600 s: 698/728 ordnance funds about
  five 141-round shuttles, so past ~5 loads the pool, not the bay count, is the limit. The 180 s
  "third bay = one extra delivery" is the bay-limited regime only.
- **Picker.** `CanBuildSupportShips` is set only for `Role=support && !IsSalvageShip`, and the role is
  the `.design` header (`RoleData` recomputes only in the yard or with `--fix-roles`). Without it
  `MinSupport` is forced to 0, nothing is substituted, and `ShipsPerFullFleet` is one smaller. In
  vanilla, Opteris has no non-salvage support design at all; Corsair, Draug, Kulrathi, Ralyeh and
  Vulfar declare support on hulls with no bay and no drone, so the slot fills with a ship that
  supplies nothing.
- **Written up** in `combat-data/fleet-lab/README.md` (new 600 s section, ring-index spawn hazard) and
  SKILL.md §7c; site republished. Ladder rungs `dry_core`, `dry_core_l1/l2/l3` fly with DURATION=600.

## 2026-12-02 — more station storage buys load, not supply (measured)

- **Question asked:** if a station were modded with more storage, would it change the supply result?
- **Lever added.** `stationcargo=` on the `station` runner (`FreighterStationSupplyTests.Settings`,
  applied as `station.CargoSpaceMax *= x` after spawn) - the same change a cargo-mod actually makes,
  since `MiningStationCargoSpaceMax` is half of it. Spec `combat-data/station-buffer-scenarios.txt`
  (ignored), all lines `seed=9092` so the hold is the only variable. `PASS station (71 s)`.
- **Answer: the load grows, the shortage does not.** Two ships, five stations at 5/turn: station hold
  160 -> Kuma 83.3 pickup / 1,050 arrived, short 125, stocked turn 44; hold 320 -> 146.6 / 1,760,
  short 126, turn 44; hold 640 -> 161.0 / 1,932, short 120, turn 42. Owl: 78.1/1,093, 133.1/1,863,
  153.0/2,142 with short 106/109/108. The shortage is not set by the cap.
- **The shortage is the one-hop burn, and a second ship per station does not cut it** (2026-12-02,
  same seed 9092, 5 stations at 5/turn, 100 turns, 8-line spec `station-pairs-scenarios.txt`):
  0.4 ships/station (2) -> Kuma 1,050 delivered, short 118, fed from turn 42; **1 per station (5) ->
  1,168, short 58, turn 12**; 2 per station (10) -> 1,189, short 60, turn 13, **1,060 still aboard**;
  4 per station (20) -> 1,187, short 57, turn 12, **2,716 aboard**. Owl the same shape (1,100/111,
  1,188/53, 1,198/53, 1,216/51). So one ship per station is the whole lever; past it the stations
  only take one load's room (`Room = MaxSupplyForMiningStation`) and the extra ships load and come
  back full - stations reserve no inbound room, which is the missing `IncomingFood`.
- **The floor is travel time**: short ~57 food = 5 stations x ~11 turns of flight, which is why no
  fleet size moves it. Per-ship deliveries fall 525 -> 234 -> 119 -> 59.
- **At 4x the ship is the limit and the slow hull still loses** - Kuma loads its full 161 and leaves
  161 aboard, the 153-hold Owl delivers 10 % more on 14 trips to 13. 4 and 8 ships at 2x keep the
  same order (Kuma stocked 28/13, Owl 25/12).
- **The mod costs ~120 cells** (ten `ContainerDeck`s = +320 cargo) on a station using 356 of 784
  cells, and `BestStationWeCanBuild` gives every colony the heavy design.
- Written into SKILL.md §7d as "More station storage buys load, not supply". The section and the
  runner design are now **published** on the lab site (`1774561..eb819e4`). The bench file and
  `LLM Kuma Station Runner.design` are committed in the game repo as `acb48ec10` (the csproj
  `Compile Include` lines go with the other untracked harnesses and stay local).

## 2026-12-02 — the station freighter loses, and the reason is the station's own buffer

- **New design.** `game/Content/ShipDesigns/Prototypes/LLM Kuma Station Runner.design` — Kulrathi
  `Kuma Oki` (156 cells, four 2x2 engine mounts), 3 `ContainerDeck` + 2 `LargeCargoHold` + 1
  `MediumCargoHold` = 161 cargo, 2 x `WarpEngine_2x2` + 2 x `FrigateEngine`, 3 reactors, 71 conduit
  filler. Gate 1: role freighter, completion 100, 0 issues, mass 405, `stl` 315, `ftl` 82,444,
  306 credits (stock L 587). Built with `combat-data/tools/mkdesign.py` (spec json) plus a throwaway
  filler pass for the empty cells; mkdesign alone leaves ~35 % of the hull empty and drops engines
  it cannot route power to.
- **Flown against the same five-station cluster** (`combat-data/station-scenarios.txt` now 13 lines;
  seeds 12345 and 777, `PASS station`, ~97 s): Kuma 1,054-1,056 / 1,147-1,154 / 1,169-1,200 shipped,
  stocked turn 44-45 / 26-27 / 12-13 — against `LLM Owl Freighter` (153 hold) 1,099-1,102 / 1,183-1,188
  / 1,204-1,211, stocked 39 / 25 / 11. It never wins. The 161 hold loads 84.6 a trip against the Owl's
  78.7 and eight ships deliver the same food, because a station only takes 160
  (`MaxSupplyForMiningStation`), so a bigger hold has nowhere to unload the difference.
- **Warp, not thrust, is the trip.** The first fit was 3 frigates + 1 warp core: `stl` 467 / `ftl`
  42,884, delivered 1,040 / 1,162 / 1,169. Swapping one frigate for a second warp core gave `stl` 315 /
  `ftl` 82,444 and 1,054 / 1,154 / 1,200 — same loads (13-14 against 14), so neither engine split pays
  for the hull's mass (405 against the Owl's 288).
- **Published.** SKILL.md §7d has the new table (all four designs re-quoted from the 13-line run), the
  "dedicated station freighter has nothing left to buy" subsection, and a note that appending a row
  re-rolls every earlier row's seed. Site rebuilt and pushed (`1774561`, live md5-verified).
- Game repo still uncommitted: the new test + csproj + this design + SKILL.md sit beside the 15 dirty
  upstream-overlapping files, so the `origin/main` merge is still a commit-then-pull job.

## 2026-12-02 — station supply benched; planetary rearm is not food

- **The bench.** `UnitTests/Ships/FreighterStationSupplyTests.cs` (registered in
  `SDUnitTests.csproj`), the local-only `station` verb in the ignored
  `UnitTests/bin/Debug/_runner/Program.cs`, spec `combat-data/station-scenarios.txt` (ignored, like
  `cargo-scenarios.txt`). One surplus colony, five `Basic Mining Station`s 250,000 away, the real
  `PickupGoodsForStation`/`DropOffGoodsForStation` plan, 100 turns. `PASS station (71.7 s)`, exit 0;
  seed 12345 and 777 agree within 3 % and in the same order.
- **What it found.** A Basic Mining Station refines 4 points and the shipped content burns 0.25 food
  per point (`game/Content/Globals.yaml:46`; the code default in `GamePlayGlobals.cs:46` is 1), so a
  station eats 1 food/turn. Five stations want 5/turn and hold 800 together (160 each = half hold).
  S (hold 11): 2/4/8 ships deliver 198/396/792, only 8 stock the cluster (turn 19-20). L (174):
  1,077-1,082 / 1,144 / 1,190-1,194, stocked 37/23/10, but 8 ships leave 803 food in their own holds.
  LLM (153): 1,097-1,100 / 1,188-1,193 / 1,197-1,204, stocked 37-38/24-25/11. A pair of Ls covers the
  cluster; extra ships fill the buffer sooner, then park cargo nobody takes. Stations have no inbound
  reservation, so the test counts ships already bound for each station itself.
- **Planet on orbiting ships.** `Planet.UpdateOwnedPlanet` -> `GeodeticManager.AffectNearbyShips`
  (`Planet.cs:885`, `GeodeticManager.cs:181-236`): own/allied ships within 7,000, orbiting or tethered
  get ordnance and power (colony `Level x 5` with a space port, x2 without, x0.1 in space combat;
  power x10), a platform to full magazine, a shield charge when not in recent combat, and troop heal;
  own-loyalty troops load from the garrison out of space combat. No food or production: station food
  comes only by freighter. Written into SKILL.md §7d.
- **Pull status.** 49 ahead / 38 behind, 641 dirty. `git merge-tree HEAD origin/main` is clean (0
  conflicts) and no untracked name collides with an upstream path, so commit + `pull --no-rebase` is
  the safe move; `--rebase` (49 replays) is untested. But 15 dirty files are also changed upstream
  (README, `ShipAI.Combat.cs`, `Empire.cs`, `CombatTelemetry.cs`, `LoyaltyChanges.cs`,
  `SpatialManager.cs`, `Planet.cs`, `UniverseState.cs`, both csproj, `CombatDataCollectionTests.cs`,
  `StarDriveTest(.Context).cs`, SKILL.md, `docs/code-findings.md`), so a pull is refused until they
  are committed. Build and rerun the suite after the merge.

## 2026-12-01 (UTC) — the fleet task's planet assault: sequence, gates, knob map

- **Path.** `Fleet.UpdateAI` → `EvaluateTask` (`Fleet.cs:785`) → `DoAssaultPlanet` (:1050) steps 0–8:
gather/rally/projector (0–3) → assemble (4) → `EngageCombatToPlanet` + `WentIn` (5) →
`OrbitWhileTroopsLand`/`RearShipsToCombat` + `StatusOfPlanetAssault` (6) → 7 loops to 6 while troops
go in → 8 retarget (`TryGetNewTargetPlanet` + `GetMoreTroops`) or end. `AssaultPlanet`, `StrikeForce`
and `ReclaimPlanet` share every step and differ only in retarget scope; `GlassPlanet` (:1940) takes
no troops and ends when no hull keeps `Bomb60SecStatus` ≥ Poor; `DefendClaim` invades with
`targetBeingBombed:false`; `Exploration` calls the same status with bombing forced off.
- **The lead is a clock, not a condition:** `BombingLeadTurns = 5` → `TroopsFollowBombersAt = StarDate +
0.5`; star date +0.1/turn and `TurnTimer = 5 s` → **25 s** (+2.5 s grace). Shield/buildings/garrison are
never consulted. `TroopsHoldBack = bombing && BombersStillLead || PlanetDefensesStand`; the second
term is absolute — one live orbital station or homed defender and troops never land, and bombs cannot
kill either.
- **Landing math:** `GetFreeTiles` = tiles with no combat building, <2 troops, none of ours (so each
combat building deletes a landing slot); `troopsToSend = free - troopsLanding`, carriers first, whole
`TroopCount` per ship; `landingSpotsNeeded = theirs/ours` clamped 1–10 **only when not bombing**, so
bombing makes any single tile enough. `TroopsLanded` = any of our troops alive; `WaveNeverLanded`
(`TroopsSent && !Landed`) blacklists the planet via `PlanetsThatRepelledAWave` and ends the task.
75 % of troop ships must be in the well unless troops are down. Demand is level-scaled
(`groundStr × resistance × level`): ~2 900 troop strength for `packed`, unreachable. Player-only
5-turn war warm-up gate (`InvasionBlockedNotEnoughWarmup`). Bombers keep `Bombard` with a priority
order and are excluded from orbit/rear reassignments.
- **Validated with fleet timing** (`combat-data/doc/f1..f7.txt`, §16): first bomb lands at **30.7 s**
(T4) / **36.6 s** (T3), so **zero bombs fall inside the 25 s lead**. T3+16 troops at 25 s is identical to
troops alone (23 defenders at 172 vs 170 hp). T4 at 25/60/120 s all lose the wave (shield 1900/1565/797);
only at 240 s, after the garrison itself was bombed to 0, do 12/12 troops survive — with pop 0, so no
capture. One orbital (`holdorbitals=1`) blocks landings for the entire run and the world is glassed
instead (2 365 bombs, 8 combat buildings left). Bombing window is ~200 s either way: T3 hulls die by
143 s, T4 stops at 257 s when the colony dies (survivors sit at full 164/164 magazines).
- **Design levers that are ours:** time-to-first-bomb (run-in speed/range) to fit leverage inside 25 s;
bomb surface share >5 % so the planner buys it; bays × ordnance for `BombsGoodFor60Secs`; troop bays for
`PlanetAssaultStrength`; hard-vs-pop damage to keep buildings dying before the population does.
- **Escort is positional, never assigned.** `SortIntoFlanks` (`Fleet.cs:405`) sends every `RoleType !=
Warship` to `RearShips`, so bombers (`WarSupport`), carriers (`WarSupport`) and troop ships (`Troop`)
are all rear; only Screen/Center/Left/Right hold warships. Step 5 `EngageCombatToPlanet` (:2736)
orders those four and leaves the rear alone; `EscortingToPlanet` (:2722) is the only order the rear
ever gets — `Wait`/hold — and only on retarget and in `DoClaimDefense`; step 3 (:1105) retaliates with
the whole fleet only once a rear ship is already targeted in the system; step 6 `OrbitWhileTroopsLand`
(:2756) puts every non-bomber, non-landing warship in orbit — that shared well is the cover.
`RearShipsToCombat` (:2771) pushes only non-bomber, non-troop rear ships to the front; `ShipsOffMission`
uses `AllButRearShips` so rear laggards never hold the fleet. Sole literal `DoEscort`: `SendAtGroup`
(:2407) pairs leftover warships to rear ships, only in Hard+ cluster splits.
- **Bomb-bay knobs.** `StartBombing` (:2787) filters `HasBombs && supply >= Critical`, not role, so a
warship with a bomb bay is pulled into `Bombard` with a priority order — and `CanBeSentAtGroup`
excludes `Bombard`, so it loses cluster, escort and orbit duty and bombs alone. Bombing *is* orbiting:
`DoBombard` (`ShipAI.DoAction.cs:1160`) calls `Orbit.Orbit` then `DropBombsAtGoal(goal, InOrbit)`
(`ShipAI.Combat.cs:990`), which only drops when `InOrbit`; no role is consulted, just bomb-bay cooldown
and `Ordinance > required`. Below 5 % bomb surface
it is not `RoleName.bomber` (`RoleData.cs:68`), so it orbits and is treated as a fighting ship while
still able to bombard on a manual order. That classification also sits inside the `HullRole >=
freighter` branch (`RoleData.cs:57`), so a destroyer/cruiser/capital is never `RoleName.bomber` however
many bombs it carries: it stays a `Warship` in Screen/Center/flank and `StartBombing` still takes it,
after which it keeps its guns but loses all fleet movement, cluster and orbit orders. A bomber is
therefore never escorted: the hull must survive on its own or arrive with the fleet's orbiting
warships. §16.9.
- **Escort flight (§16.10):** harness knob `escort=<designs>` spawns warships and gives them the
  fleet's own `OrderToOrbit(planet, Aggressive)`. 8×T4 no escort vs same + 4×`Hades mk4`, seed 41600,
  12 troops at 25 s: defence ships 27→0 by 60 s, bombers 7/8 min hp 0.43 → 8/8 min hp 0.85 (avg 1.00),
  but first bomb still 30.7 s, troops still all die, population still 0, no capture — and the colony
  dies ~58 s *sooner* (last bomb 199.7 vs 257.5 s) because every bomber keeps firing. Escort buys one
  hull and no planet outcome; one of four Hades is lost to planet weapons.
- **Where the 30.7 s goes (§16.11):** bomber samples now carry `speed`/`velocityMax`/`distance`.
  T4 `Sweeper mk4-a` ceiling **172.7**, flies ~165, first bomb 30.67 s; T3 ceiling **174.4**, first bomb
  36.6 s — same speed, 5.9 s apart, so thrust/turn/insertion is in it too. Bombs fly at 1 350 u/s, so
  only 2–3 s of the clock is the bomb; ~25 s is STL closing ~6 400 units (plus one ~1 750-unit warp
  micro-jump at t≈3). The terminal approach is clamped at `OrbitalSpeedLimit = 300`
  (`OrbitPlan.cs`, `precisionSpeed = min(300, 0.95 × VelocityMax)`), orbit radius is
  `min(planet.Radius × 2 + ship.Radius, 7 500)`. Cruise 300 ⇒ first bomb ≈20 s, inside the 25 s lead;
  above ~316 is wasted. Thrust/turn matters as much as top speed: T4 bleeds to ~145 for ten seconds
  rounding onto the orbit, and no drop happens until `Orbit.InOrbit`.
- **Fast bomber (§16.12):** `Sweeper mk4-f` = `mk4-a` with one `WarpEngine_3x3` swapped for a second
  `CapEngines` (one grid cell, same 122 modules). Check `stl` 172.7 → **246.1**, `ftl` 42 122 → 21 446,
  same 87 % power shortfall; in flight cruise ~234. First bomb **30.67 → 22.68 s**, 7 bombs before 25 s
  (was 0), 452 vs 341 bombs in 60 s. Troops unchanged: 12/12 land at 25 s, all dead by 50 s, shield
  only 1 894 at the lead. Speed scales the run-in; ~300 (the clamp) predicts ~20 s.
- **Fleet approach (§16.13):** step 5 sends warships to
  `AO.OffsetTowards(avg, TargetPlanet.Radius)` via `EngageCombatToPlanet`, which addresses Screen/Center/
  Left/Right only — `RearShips` (bombers, carriers, troops) get nothing, and `EscortingToPlanet` tells
  them `Wait`. `StartBombing` fires at step 6 when *any* ship is inside the well, so bombers start their
  run from the last fleet gather point (up to `system.Radius × 2`). Formation movement warps to
  `FormationWarpExitDistance = 7 500` short of the slot, then `MakeFinalApproach` to `GetFinalPos(ship)`
  (`RelativeFleetOffset` slot); `SetOrdersRadius(…, 5000)` is an engage radius, not a move. Measured
  same T4 at spawn 6 000 / 9 300 / 12 000 / 30 000 → first bomb **4.72 / 30.67 / 34.8 / 35.4 s**: run-in
  saturates past the warp band, collapses only inside the well. The fleet's inside-the-well order exists
  and is withheld from bombers; our lever is terminal speed and arriving with the warships.
- **Harness:** added `holdorbitals=1` (mirrors `PlanetDefensesStand`) plus `landingBlocked` /
  `orbitalsAtLanding` result fields, `escort=` plus `escortsEnd`/`escortsHpEnd`/`defenderShipsEnd`,
  `speed`/`velocityMax`/`distance` on every bomber sample, and `spawnat=` (attacker start distance).
  Details in `combat-data/BOMBER-SCENARIOS.md` §16.

## 2026-12-01 (UTC) — how the AI buys bombers, and bombers + troops by tech tier

- **Build path.** `FleetBuildRatios.yaml` gives a ratio by best hull tier (`Bombers` 2–3 fighters,
  1–2 corvettes/frigates/capitals, 1–3 cruisers/battleships; set to 0 if `!CanBuildBombers`) →
  `EmpireAI.RoleBuildInfo` turns it into a **maintenance budget** (`PerUnitMaintenanceMax x capacity
  x wantedMin`), not a hull count → `GetAShip` → `ShipBuilder.PickFromCandidates(role)` takes the
  **strongest design whose `Role == RoleName.bomber`** inside the difficulty strength band, random
  among near-equals. A bomber is therefore bought as an upkeep share and picked by strength, never by
  bombs per credit.
- **Being a bomber is a 5 % rule:** `RoleData.GetDesignRole` returns `RoleName.bomber` only when
  Bomb modules cover **>5 % of hull surface area** on a hull role `>= freighter`. Below that it can
  still be ordered to bombard (`HasBombs`) but the fleet and planner ignore it — the “non-planetary
  bomber” trap from §3. `BombsGoodFor60Secs` = **bomb bays x ordnance band** (Critical 1/10, Poor
  1/5, Average/Good 1/2, Excellent/Max 1); that is what a fleet counts, and `GetBombers` adds hulls
  until `TaskBombTimeNeeded` is covered **or** `fleetCount x MinBombers` (1–3) hulls are added.
- **The task's bombing budget:** `BombTimeNeeded = ground strength x level / 20 + shield / 50`
  (packed = 70 s) but an assault floors it at **3 minutes = 180 s**; glassing asks
  `strength x level / 5 + ceil(pop) x 2` (134 s for packed). Our 8 Sweepers rated 7 bays x 8 = **56
  bomb-seconds**, so the requisition maths itself would ask ~26 hulls (3.2 fleets).
- **Troops are a substitute for bombers, not a companion.** `CoverMissingBombingWithTroops` converts
  each missing bomb-second into **+10 troop strength** (a vanilla invader troop measured exactly 10),
  so a troop-heavy fleet is legal for an assault; for `GlassPlanet` the shortfall is a hard
  `NotEnoughBomberStrength`. The landing gate (`Fleet.OrderShipsToInvade`) needs **0 free tiles only
  while the planet is being bombed**, else 1–10 spots; `BombersStillLead` gives bombers a 0.5
  star-date lead before troops follow.
- **Capture is a building check:** `TroopManager.Forces` counts defending troops **plus every
  attackable building**, so a planet with surviving combat buildings is not captured even when all
  defenders die; and a glassed colony (`pop 0`) loses its owner, so there is nothing left to capture.
  Ground combat does not destroy combat buildings (30 extra minutes, count unchanged).
- **Flights c1–c8** (one scenario per universe, seed 41600, 8 hulls, 12 troops landed at t=300 under
  live bombers; `combat-data/doc/c*.txt`): T1 `Hellmaker mk1-a` 120 bombs and pop 0 on `outpost` but
  **0 bombs** on `packed` (long-range defences). T2 341 and T3 663 bombs, **all absorbed, 0 aimed
  hits**, shield dips then returns to 1 900. T4 `Sweeper mk4-a` **2 453 bombs, shield to 0 at minute
  4, 405 aimed, 23 defenders dead, 8/8 hulls alive**; T3 lost 7 of 8. The difference is plate
  (`Crystal Armor` + `ArmoredShield4x4`), not bays — and T4's **0 ordnance lockers never mattered**.
  Troops alone: 16 landed, 0 survived, 23 defenders untouched. Troops landing while the shield held
  changed nothing (c4 == c6 exactly).
- **Doctrine:** glassers do not conquer. The assault wants buildings down and the colony alive, so
  bombers must stop short — the 3-minute assault budget is the game's own stop rule. Armour is
  uptime against the shield-recharge race; a bomb below the recharge rate is a no-op. Details in
  `combat-data/BOMBER-SCENARIOS.md` §14 (planner concept) and §15 (flights).
- **Harness:** new `landat=` (land troops mid-run, under live bombers) and `invadeseconds=`; warning
  notifications disabled (`Volcano.TryActivate` NREs headless through `Universe.Screen`). **Pinned
  for later:** the fleet task's planet-assault sequence (`Fleet.EvaluateTask` steps 1–8,
  `StatusOfPlanetAssault`, re-landing and `WaveNeverLanded`) — how a real fleet times bombers and
  troops is still unread.

## 2026-12-01 (UTC) — the planetary-defence tech gate

- `TotalInvadeInjure` is the sum of the military buildings' `InvadeInjurePoints` and is applied in
  full to every landing troop, so "build troop ships now?" is a tech-score question, not a taste
  question. Defence ladder read from `game/Content` today: `Military` 150 (reach 150, no injury),
  `PlanetaryDefenseI` 500 (650, +1), `II` 1 000 (1 650, +2, cumulative 3), `III` 2 200 (3 850, +2,
  cumulative 5), launch pads `CorvetteSquadron` 550 / `FrigateSquadron` 800. Attacker side:
  `FigateEngines` 220 (360) lands bomb bays, `ShipboardAssault` 600 (1 100) lands
  `TroopAssaultBay` + `MarineBarracks2x2`, `SustainedWarefare` 750 (1 850) the 6x3 barracks.
- Rule of thumb: defence reach < 650 → plain troop ships; 650–1 650 → two to three times the
  garrison; ≥ 1 650 → bombers first (bays gate 1 290 points earlier than that); ≥ 3 850 → waves,
  not transports. These are a reading, not a constant: re-read `Buildings/Military/*.xml` and
  `Technology/Socio-logistics/PlanetaryDefense*.xml` and recompute reach from `<RootNode>` on every
  mod change. Written up mod-agnostically in
  `combat-data/skills/llm-ship-construction/SKILL.md` (published by `build-site.py` to the lab site).

## 2026-12-01 (UTC) — bomber doctrine: waves vs line bombers

- Six single-universe flights (`combat-data/planet-doctrine{,2,3}.txt`, `combat-data/doc/<tag>.txt`,
  seed 41600, launchers off) compared cheap 2-bay hulls against armoured 8-bay hulls at equal bay
  count on the `packed` planet. No arm broke the 1 900 shield and every attacker died by 360 s;
  the numbers are about *delivery*, not about taking the planet.
- Module economics: a bomb bay is 4 credits / 4 cells / 4 ordnance, an `OrdnanceLockerSmall` is
  1 credit / 1 cell / 22 ordnance, a large locker 3 / 4 / 130, and a 1x1 plate is 3 credits /
  1 791 hp. **The bay is expensive and the magazine is nearly free.** `DropBombsAtGoal` fires only
  while `Ordnance > 2` (strict), so a bay with its own 4 ordnance fires **one bomb**; one small
  locker takes it to 12, one large locker takes four bays to 67 each.
- Measured (32 bays either way): 16x `Maggot Bomber mk1-a` (1 216 cr, 576-bomb magazine) delivered
  **254**; 4x `Neutron Bomber Mk2` (3 244 cr, 672) delivered **652**. Bombs per credit 0.21 vs
  0.20: the two schools tie per credit. 8 Maggots delivered **4** — the wave has a saturation
  threshold below which light hulls are free kills (8 died by t=120 s, 16 put 254 on the shield).
  With System Defence Torpedo + Cloud Peak kept, the 4 Neutrons delivered **0** (two dead in 60 s,
  the rest flee with full magazines) while the Maggot wave was unchanged at 254.
- Doctrine: ammo is cheap (never a bare bay), armour buys accuracy and uptime (`SelectTargetTile`
  hits at `(85+level) x HealthPercent`; below ~40 % the ship flees), cheap hulls are a saturation
  weapon not a cost saving, and armoured hulls are magazine converters that need the long-range
  buildings already gone. The two schools are a sequence, not a choice. Best value on paper is the
  unflown 6-bay/130-cell `Fang Bomber mk1` (0.73 bombs/credit). Details in
  `combat-data/BOMBER-SCENARIOS.md` §13.

## 2026-12-01 (UTC) — defenders

- Read the garrison rules for the planet harness. **Military buildings are unique per planet**
  (`Building.Unique` default true, `OnBuildingComplete` refuses a second copy of the same `BID`),
  so a legal planet has at most one Bunker / Gun Emplacement / Heavy Autocannon / Ion Cannon /
  Military Outpost / Planetary Shield / Planet Fortification / Colony Shield / launch pad /
  System Defence Torpedo / Cloud Peak. A tile holds **one troop per empire** (`IsTileFree`), and
  combat buildings block troops, so 35 tiles minus 12 buildings = 23 defenders. Buildings need a
  habitable tile (`CanPlaceBuildingHere`); the dummy planet rolls 9, `habitable=` overrides it
  (Terran_29 rolls 50–80 % = 18–28 of 35).
- Presets fixed to legal sets; new `outpost` (2 buildings, 2 troops), `battalion` (6 buildings,
  18 troops, 20 habitable), `packed` (12 buildings incl. Torpedo/Cloud Peak/pads, 1900 shield,
  28 habitable, 23 troops). `garrison`/`defended`/`full` no longer stack Gun Emplacements.
- Harness: per-sample `buildingStates`/`troopStates` (only on change), `buildingHp`, `invadeInjure`,
  `defenderShips`/`attackerShips`; new `habitable=`, `troop=`, `invade=`, `invadeSeconds=`;
  landing probe lands Player troops via `Troop.TryLandTroop` and keeps simulating. 14 flights in
  `combat-data/planet-defense-scenarios.txt`, `PASS planet`, 116 s wall (~7 400 sim-s).
- Findings: **long-range buildings are the bomber killer** — packed minus Torpedo/Cloud Peak/pads:
  8 bombers all survive 300 s, 1 307 bombs, shield 1900→646; packed with them: 8/8 dead by t≈132 s,
  16 reach 405 shield then die, 32 break the shield at t≈84 s and wipe the 3.35 B colony at t≈87 s
  with 29/32 still flying. Garrison **launches 18 of its 23 troops at the bombers** when the shield
  crosses 25 % (`TryLaunchTroopsVsBombers`), and they die in space. Bombs kill troops (24 militia
  gone in 600 s) while buildings lose only ~15 % HP. Landing: 30 troops → 23 tiles, 300→185 HP from
  `TotalInvadeInjure` 5, all dead, 1 defender lost. One bomber still wipes a 2 B outpost in 300 s.
- Game-code change: `AssaultBombers` null-guards `Universe.Notifications` (same headless NRE class
  as `WipeOutColony`). Details in `combat-data/BOMBER-SCENARIOS.md` §11.
- **Seed seam landed**: `Random` is now settable on `SolarSystemBody`, `Empire`, `UniverseState`,
  `PlanetTypes`; spec `seed=` (default `STARDRIVE_PLANET_SEED` 12345 + scenario index) seeds
  UState=seed, Enemy=+1, Player=+2, Planets=+3, planet=seed. Two runs of `planet-seed-check.txt`
  are identical in every bomb event and all 301 per-second samples (206/0 bombs).
- **Planetary launchers** need three things: a corvette/frigate design in `ShipsWeCanBuild`
  (`CorvetteLaunchPad` 6 corvettes, `FrigateLaunchPad` 4 frigates), `Owner.Money > 100` plus
  `ChargeCreditsHomeDefense`, and hangar ships (`CurrentNumDefenseShips`, refilled 1/pad per calm
  turn by `UpdateHomeDefenseHangars`, stopped once dangerous forces are present). Harness loads
  Eletron Mk1 + Ling mk1 and `AddBuildableShip`s them, adds `money=`/`dock=` (packed defaults 4000
  credits, full hangar), and reports `dockedShips`/`maxDefenseShips`/`defenderShipsPeak`.
- Same packed planet and seed 12350: no ships 91 bombs, 2 docked + 1200 credits 62 bombs, 10 ships
  23 bombs (-75 %). One Acolyte delivers nothing against 10 ships; `def-packed-noshield` drops from
  654 to 84 bombs. Details in `combat-data/BOMBER-SCENARIOS.md` §12.
- Seed determinism is per-universe: a 2-3 line spec reproduces exactly (every bomb event and
  sample), but the 15-line spec drifts in 3 late flights because all lines share the one Enemy
  empire (money/AI goals/construction) and earlier scenarios' planets and ships keep simulating.
  Those lines run standalone (`planet-drift-check.txt`, explicit `seed=`) reproduce exactly. A
  fresh universe per line is the missing piece for multi-line exactness.

## 2026-11-30

- Bomber/planet test plan written to `combat-data/BOMBER-SCENARIOS.md` (untracked, plan only, no
  flights). Read from the code: a bomb costs 2 ordnance and 4 s, removes **exactly 1 planetary
  shield point and nothing else** while the shield is up (`GeodeticManager.DamageColonyShields`),
  then 1 hard damage to one tile/building with hit chance `clamp(50+5*level-Defense,10,95)`; a bay
  holds 4 ordnance, lockers 130/22, so a magazine is `(ordnance-1)/2` bombs (Neutron Bomber Mk2:
  168, Acolyte bomber: 908, Nature Culling mk2-a: 11). Planet shields recharge 1/s under threat,
  else 20 %/s capped 5 %/s max; a 600 shield needs 600 bombs.
- The AI's `BombTimeNeeded` shield term is `ShieldStrengthMax / 50` = 50 shield per bay-minute,
  but a bay delivers 15 bombs/min = 15 shield: **3.3x optimistic**, with no ordnance or rearm leg.
- Fleet bombing accounting uses `DesignRole == bomber` while the order to bomb uses `HasBombs`, so
  the many troop-ship-role hulls with 3-12 bomb bays (Moonlight Veil, Heavy Dropship, Hiver/Sceptre
  Invader, Cocoon, ManOfWar, Wild Hunt) bombard but never count toward `BombSecsAvailable`.
  `PlanetDefensesStand` also ignores ground buildings, and `>` on the ordnance check wastes 2.
- Harness: the arena has no planet (`SpawnArena` is ship-vs-ship), so the plan proposes a `planet`
  verb + preset scenarios (bare/shield/garrison/defended/full) and a bomb-level JSON. S0 covered by
  existing patterns (`TestOrbitalBomb`, `InvasionPlanningTests`, `InvasionNeedsByLevelTests`).
- **`planet` verb is live**: `UnitTests/Planets/PlanetScenarioTests.cs` + `RunPlanet` in
  `_runner/Program.cs`; `./run.sh planet <spec>`, one JSON per line of
  `combat-data/planet-scenarios.txt`, presets bare/shield/shield+fort/garrison/defended/full with
  `level=/shield=/troops=/orbitals=/pop=/buildings=` overrides. Five flights, 2 700 s sim, 33 s
  wall, `PASS planet`. Telemetry added: `BombImpactEvent` (bomb, tile, source, aimed, building,
  shieldAfter, buildingHpBefore/After), per-second planet/bomber samples, per-bomb events.
- First-flight findings: under threat shield recharge is 1 per **5 s** (TurnTimer), so one Neutron
  Mk2 (2 bombs/s) strips ~145 of 600 then stalls against regen; four strip 600 and 35 more bombs
  kill the Planetary Shield. One magazine glasses 3/4 of a 4.5 B colony. A defended planet flaks a
  lone Acolyte to 49 % hull by t≈182 s — it flees, parks in Orbit at ~40 % for 400 s with 1 199
  ordnance, never rearms, shield back to 1600. `Bomb60SecStatus` counts bays not lockers (reports
  Critical with a full magazine). Game-code change outside telemetry: `WipeOutColony` now uses
  `Universe.Notifications?.` (null in headless runs).
- Harness limits: no RNG seed seam (`SolarSystemBody.Random` is `readonly ThreadSafeRandom`), so
  identical specs vary by run (shield-4 ended 0 or 97; full-1 fired 252 or 305); empire AI is not
  simulated, so these are a floor. Details in `combat-data/BOMBER-SCENARIOS.md` §10.

## 2026-11-29

- "Salvage ships can't be boarded" was the wrong reading (2026-11-29, issue #566). `CanBeBoardedBy`
  (`Ship_Troop.cs:32`) only restricts the design literally named `Salvage Platform`, and only to pirates.
  The real block is `AssaultShipCombat.cs:29`: `!IsFaction && Target.ShipData.Role <= RoleName.drone`,
  which returns before any launch. `RoleName` interleaves design roles with hull classes, so `station` 4,
  `troopShip` 10, `support` 11, `bomber` 12 and `carrier` 13 all sort *below* `drone` 17 and can never be
  auto-boarded, while corvette 18 and up can. Re-scored the TA1 survey telemetry (`sdrun-ta5`, 100 flights):
  every target at or below drone took **0 `TroopAssaultBay` launches**, every target above it launched
  (Venom 27, Yamamoto 33, Dodaving 89, Apollo 112). So `Ralyeh`/`DeathScythe`/`RazorLeaf`/`Quark`/
  `Crimson Night`/the station were never delivery failures - the carrier never fired a shuttle at them.
  `Yamamoto` (capital) is the one genuine delivery failure: 33 launches, 0 landings. Manual orders are not
  gated (`ShipMoveCommands.cs:68/:239` check only `CanBeBoardedBy`/`MayNotBoard`), so only the AI path is
  broken. Corrected the skill (boarding chain item 3 and the survey bullets) and posted the analysis to
  https://github.com/TeamStarDrive/StarDrive/issues/566#issuecomment-7264996544.

- Flak turret flown (2026-11-29): it is a **range anchor, not a damage gun**. `UpdateWeaponRanges` sizes
  `WeaponsMinRange` from `ActiveWeapons` (`DamageAmount > 0.1`, not true PD), and `ShortRange` = min x 0.9,
  so TA1 - whose `ArmoredTurret` UID is listed but **not placed**, leaving only 4 `MicroTorpedo` at 14,000 -
  parked at 12,600 under `ShortRange`, exactly its `Artillery` range. The 0-damage `EmpCannon` never counted.
  Swapping the two `EMPTurret2x2` for two `FlakTurret` (191 damage, 4,500, same 2x2 cells, one knob) drops
  the park to 4,050 and the troop ship finally arrives: 240 flights, 4 opponents x 20, both seats, 600 s
  (`arena-ta1-flak.txt`, `sdrun-ta1flak`) - Artillery 20/80 captures (Venom only, median L 4.32), ShortRange
  with EMP 20/80 (L 1.13), flak 30/80 with **`Apollo mk1-b` 10/20** (all 10 in the player seat; 0/20 for both
  EMP arms) and 114 landings vs 59/56; flak fired 4,321 shots, 812 k absorbed. `DeathScythe mk2` and `Ralyeh`
  stay 0 in all three arms, so the shuttle-attrition wall is untouched. `FlakTurret3x3` is not researchable
  (its `UnlockedMod` is commented out in `KineticWeapons.xml` - the rare-tech census misread it) and no 3x3
  `O` block is free on the hull. Designs `LLM Kestrel TA1 SR` / `... Flak SR`; skill row M55, §7c.

- Boarding-defence corpus scan + TA1 survey: of 1,315 non-prototype designs 566 (43 %) carry troops; Apollo's
  2 troops + 30 mechanical = 50 points, which 574 designs exceed, 307 over 100. Ten opponents x 10 flights each
  (`sdrun-ta5`): only `Venom mk1` (0 troops, 10 mech) fell 10/10; `Dodaving` 1/10, Apollo 0/10, all seven armed
  hulls 0/10 and 65/100 flights ended with TA1 destroyed. `DeathScythe mk2` (same 10-point package as Venom) was
  landed on **0 times** in 10 flights - it orbits at 2,700 while TA1 holds `Artillery` at 12,600, so the shuttles
  never dock. Delivery is the wall, not the garrison; 5 `RazorLeaf` flights ended with the target at warp.
- `LLM Kestrel TA1` = CV20 with the 4 `FighterBay` (48 cells) removed and 8 `MarineBarracks2x2` added: 16 marines,
  4 troop bays, role `troopShip`, gate clean. Measured 600 s, both seats: `mk3-d` 40/40 (CV20 13/30), `mk4-a`
  29/30 (CV19 0/8), `Apollo mk1-b` 0/30. Marine count is the lever - a 6-bay/12-marine variant fell to 16/20 on
  `mk3-d`. Apollo's 2 troops + 30 defence need ~8 simultaneous landings, and shuttle attrition keeps the wave
  at 4-6. The two `EMPTurret2x2` never fire (5,500 range vs 12,600 hold) and `EmpTorpedo` has no ship module.
- With a stun, the boarding load is **four marines, not one** (2026-11-29, simulation validated against the
  measured wall): `mechanicalDefenseChance` is the only term EMP changes, 50 -> 20 per point. Dice model
  (10-Strength marines, 45, pool 50, level 0, 5 s rounds, 40k trials) reproduces the arena at 50 % - 4 marines
  32 %, 5 98 %, 6 certain - then gives 1 marine **0 %**, 2 **0.1 %**, 3 **67 %**, 4 **99.9 %**, 5 100 % at 20 %.
  Capture time 20 s for 4 (4 rounds), 30 s for 3, so the stun must hold 20-30 s: one `EMPTorpedo` hit covers it,
  cannons must keep firing past the 60/s decay. Pool 30 falls to 2 marines (88 %), an 80-defence `CIC` still
  needs 5-6. Design upshot: a stun build can swap barracks cells for EMP mounts and still board better than
  CV20's 8. Skill row M54.

- Boarding defence is a control pool, and the skill now carries it (2026-11-29): `MechanicalBoardingDefense`
  is summed from `Active && Powered` command modules only - `Bridge` 30, `Cockpit` 10, `CIC` 50, floor 1 -
  and `Powered` is the conduit graph, not the power store, so nothing external can switch it off; only killing
  the module removes points, and repair is `if (!InCombat)`. Attackers roll `Strength` x `BoardingStrength`
  (Space Marine 4.5 a round) against the pool, defence rolls 50 % - level per point (20 % EMPed). Measured in
  `CV26` vs `mk3-d` (defence 50), 20 flights: 6+ landings captured 5 of 5 in the Space Marine seat, 5 or
  fewer 0 of 5 - about **8 defence points per marine**. Fits: 50 (`Bridge`+2 `Cockpit`, or one `CIC`) holds
  5-6; `CIC`+`Bridge` 80 holds 9-10. Ships per target by arithmetic (2-v-1 is not flyable): 2 for a
  50-defence cruiser or `Apollo` (30 + 2 troops), 3 for an 80-defence `CIC` fit. Correction: our Kestrels are
  not just a `Cockpit` - the CV26 JSON shows `MechanicalBoardingDefense` 10 **plus** `TroopBoardingDefense` 80
  (8 marines), 56 when Cordrazine flies the same hull with its 7-strength troop. One marine takes an *empty*
  Kestrel in ~3 rounds and is deleted by a loaded one (8 x 10 x 45 % = 36 defence successes in round one); the
  hull drops to 10 as the troops launch, and no Kestrel was captured in any of the 20 CV26 flights.
- EMP is a rate race, not a shield problem (2026-11-29, code + spawn JSON, no flight): shields are per module
  (`ShieldsAreActive` is that plate's `ShieldPower > 1f`), so EMP lands on any unshielded plate, and the only
  way through a live one is `ShieldPenChance` (45 % `EmpCannon`, 0 % `EmpTorpedo`). The wall is `EmpTolerance` =
  `SurfaceArea` + command `EMPProtection` (`Cockpit` 20 / `Bridge` 200 / `CIC` 400): `mk3-d` and `mk4-a` **550**,
  `Apollo` **620**, our Kestrel **440**, any `CIC` fit 710 - against 60/s of decay on high alert. `EmpCannon` is
  25 EMP/s a mount, so **two turrets are 50/s and can never stun**; 3 = 37 s to 550, 4 = 14 s, 5 = 8.5 s; `DualEmpCannon` (3x3) 62.5/s each, 2 = 8.5 s; `EMPTorpedo` 4,500 a hit = instant, holds 66 s (but 4.2 km range,
  15 ordnance, interceptable). A stun stops weapons, AI, engines, regen and halves the boarding defence roll to
  20 %. **75/25 siphon/EMP is below the 60/s floor by construction**; the minimum is 3 EMP of 8 mounts, and the
  workable fit is 3 EMP + 5 siphon (32 cells - both `FighterBay`s and the torpedo row) at 1,215/s of 1,240
  power. Siphon is 12 x 60 = 1,440 a volley = **221 shield/s a turret**, on shielded plates only; `mk3-d`'s
  25,100 at 160/s regen takes 89 s on 2 siphons, 35 s on 4, 21 s on 6. `EmpCannon`'s `SiphonDamage` 1200 is dead
  data - siphon is beam-only. Skill rows M52/M53.

- Siphon cannot help boarding (2026-11-29): `LLM Kestrel CV26` = CV20 with the two `EMPTurret2x2` swapped for
  `SiphonBeamTurret2x2` (one knob, 10,400 research vs 11,100, gate clean) took `mk3-d` **9 of 20** vs CV20's
  13 of 30 - the same rate for 700 fewer points. `CauseSiphonDamage` runs only from
  `CauseSpecialBeamDamageToShield`, `SiphonBeam` has `DamageAmount` 0 and no `PowerDamage`, so it does no
  module damage and drains no store; the defence pool rides on `Powered` wiring. Spec `arena-cap26.txt`, run
  `sdrun-v26`; skill rows M50/M51.

- Capture practice on `Blockade buster mk3-d` (2026-11-29): the ceiling is ~43 %, not consistency. Best build
  `LLM Kestrel CV20` (CV19 + 2 `OrdnanceLocker` -> `MarineBarracks2x2`, i.e. 8 marines, 4 bays, FA1 wing,
  2 EMP turrets, 11,100 research) took **13 of 30** fights, captures at 30-80 s. Nothing else moved it:
  bays (CV21, 8 bays no wing: 4/10; CV20 landed 79 troops vs CV21's 68, so bays were never the limit), EMP
  (CV24 = CV20 with `LRMmk1` back instead of EMP: **5/10**, and the target never shows a stun gap in
  `Samples` - `EmpCannon` shots land but a cruiser's tolerance absorbs them), troop count (LightCarrier hull
  is 20x36 and full - 2 free cells, no 2x3/2x2 filler block accepts a bay or barracks, so 8 marines is the
  cap; `MarineBarracks6x3` would need 15 cells for 6 troops we cannot place). Failures are 600 s timeouts
  with our hull at 0.61-0.63 and their defence still up: the 8 marines are a fixed pool, defence kills 2-3 a
  turn, and once the last one dies nothing more happens. A consistent win needs more marines than the hull
  carries or a working stun; neither is inside the 11,610 budget. Specs `combat-data/arena-cap2021.txt`,
  `arena-cap24.txt`, `arena-cap20.txt`; runs `sdrun-cap2021`, `sdrun-cap24`, `sdrun-cap20`.

- Boarding a same-tech cruiser (2026-11-29): CV17 (**10,970** research; CV16 9,870, FA1 1,960) vs three stock
  cruisers at that level. Unaided first: **0 captures in 20**, 13 losses - the heavy cruisers carry
  `MechanicalBoardingDefense` **50** against the 30 of the cheap `Neutron Mk1` it took earlier. With EMP
  (`LLM Kestrel CV19` = CV17 with 2 `EMPTurret2x2` in the `LRMmk1` 2x2 slots + `AdvancedCellMed` for the
  `ArmoredMissile`, since an EMP shot draws 800 and CV17's store was 400): **`Blockade buster mk3-d` (10,080)
  captured 2 of 6, at 55 s and 80 s**; 0 of 6 vs `Apollo mk1-b` (10,580, carries 2 troops) and 0 of 8 vs
  `mk4-a` (11,230, kills CV19 every time). Boarding is a roll race resolved in `Ship_Troop.cs`: attackers roll
  `Strength`-times-`BoardingStrength`, mechanical defence rolls 50 % per point (**20 % when EMPed**, `EMPBDisabled`),
  and defence successes damage the landed troops first. So a capture needs ~60-90 s of survival, no defending
  troops, and EMP; the dice alone never beat 50.
- Vanilla cruiser benchmark, and the new ladder ship (2026-11-29): `Blockade buster mk4-a` is the most
  expensive stock Terran cruiser inside the allowance (`Terran/LightCruiser`, 11,230 of 11,610 by
  `erapool.design_research`, gate completion 100, 10 weapons, 528 rounds). 20 flights vs the five stock light
  carriers at 600 s: **0 W/17 D/3 L**, dry in 18 of 20 at a median 230 s, our hull 0.57 vs their 0.80. Hand
  built the two layouts first (`LLM Kestrel CR1`/`CR2`, `mkdesign.py` + `powerpatch.py`) and dropped them on
  the user's call: stock cruiser for the ladder (page `3a187f5`), CV16 stays the ship we keep changing, now
  as the troop ship (CV17 is its boarding fit).
- Boarding takes the ship but not the round (2026-11-29, corrected): `LLM Kestrel CV17` = CV16 minus 8
  `MicroTorpedo` and 6 `OrdnanceLocker`, plus 4 `TroopAssaultBay` (2x3) and 6 `MarineBarracks2x2`
  (2x2, 6 marines after the hull cap). 20 flights vs the five stock light carriers at 600 s: **0 W/19 D/1 L
  with 19 enemy carriers captured** (~20 s each; `Boardings[]` = `{Design, From, To, At}` loyalty flips, one
  Space Marine's `BoardingStrength` 45 vs `BoardingDefenseTotal` 30). A single marine took a stock light
  carrier in 19 of 20 fights, twice in four of them; the enemy took one of our `FA1` fighters in four.
  Six marines cannot clear five carriers, so every fight drains to the 600 s cap as a draw.
- The gate that matters (2026-11-29, solved): `AssaultShipCombat.TryBoardShip` returns on
  `!Owner.Loyalty.IsFaction && Target.ShipData.Role <= RoleName.drone`, and `Ship_Game/Ships/RoleName.cs`
  orders `troopShip, support, bomber, carrier, fighter, scout, gunboat, drone, corvette...`, so carriers,
  bombers, fighters, scouts, gunboats and troop ships are all on the wrong side: a non-faction empire only
  auto-boards corvettes and up. Every other condition passes (live-printed: troops 6, ops true, 10.8 km
  inside `DesiredCombatRange*2` 32.4 km, in-space strength 40 > def/2 15, `AllowBoardShip` true, no treaty),
  which is why nothing looked wrong. Proof: CV17 vs a stock `Neutron Mk1` (role `cruiser`) boards and
  captures in 5 of 6 fights at 39-68 s **with no harness hook** (`combat-data/arena-board-role.txt`,
  `sdrun-kestrel42`). So absence of `Boardings` measures that rule, not the design.
- Hook kept for the carrier ladder: env-gated `DriveBoarding()` in `UnitTests/Ships/CombatDataCollectionTests.cs`,
  `STARDRIVE_COMBAT_BOARD=1` (scramble + `TryAssaultShipCombat` + direct `OrderTroopToBoardShip`), `=2` dumps
  every gate to `board-diag.txt` in the game folder (`/tmp` resolves elsewhere under wine). That file has
  1,300+ lines of pre-existing uncommitted edits, so the hook stays uncommitted; CV17 design committed
  `a1bf0270b`.
- Ten-minute clock (2026-11-29): `SECONDS_LIMIT=600`, same 20-flight rounds. CV13+FA1P 4 W/10 D/6 L
  (5 of 20 dry), CV15+FA1P 2/7/11 (8 dry), CV16+FA1P 10/5/5, CV16+FA1 12/6/2; 50 flights CV16+FA1P
  26/19/5, so the old 26/0/24 at five minutes was 19 losses that had not landed yet. CV16's losses
  die at 24-34 % hull (`SHIPDIED` in `game/blackbox.log`, last weapon `LRM1`), engines `Disabled`
  from 150-250 s; `ShipA.Modules` in the json is spawn data, so module loss is not in the telemetry.
  Seat matters more than the design: same ship 10 W/14 L in the A seat, 16/5 in B (A is always the
  player empire). `Duration` is the arena's stop time, shared by every fight in the chunk.
- `AwaitingOrders` in `Samples` is a 20 ms phase artefact, not a stuck ship: `SampleAll()` runs before
  `ReissueOrders()` and the AI log shows `AwaitingOrders` -> `AttackTarget` within 20 ms every second.
  The real park only happens dry - CV15 dry at 90-120 s then 100 % of snapshots awaiting (1 % before)
  and no gun damage after, no resupply. CV16 never went dry (min 1,164 of 2,304).
- Wing is not the lever (2026-11-29), measured: CV16 with FA1P 12/8, Talon 13/7, FA1 11/9, and no
  wing named 12/8 (dynamic pick launched `Vulcan Scout`), 20 flights each; at 50 flights FA1 31/19 vs
  FA1P 26/24 - 6 points, inside the noise. Our fighters deal 2.5 % of our damage; the enemy's deal
  18 % of the damage we take (their carrier's guns are weaker). So the magazine won the rounds, not
  the hangar. Every duel json has `Carriers[].Hangars[].Launched[]` (Design/Launches/DamageDealt/
  DamageTaken) via `CombatTelemetry.OnShipLaunched` - the only per-fighter attribution. An empty 4th
  spec field is not a no-fighter control: hangars stay dynamic and launch `Vulcan Scout`.
- Carrier ladder, rounds 1-4 (2026-11-29, five-minute clock): `LLM Kestrel` CV13/CV15/CV16 against the five stock light
  carriers, 20 flights a round, wing pinned on both sides. CV13+FA1 7 W/13 D/0 L; CV15 (2 x
  `LRMmk2`, plate armour) 6/14/0 - each `LRMmk2` shot costs 32 ordnance, so it was dry at ~118 s and
  dealt less than CV13 (387 k vs 423 k mean); CV16 (32 armour cells -> 8 x 2x2 `OrdnanceLocker`,
  2,304 rounds, 279 s of fire) won 12/8, then 13/7 vs Talon and 11/9 vs FA1, no losses, never dry.
  Cost 9,920 of the 11,610 budget. Designs committed `0b31ee6ef`; page `carriers.html` pushed
  `61e4322`.
- Harness: `Samples[-1].<A|B>.Ordnance` is the only end-of-fight ammo reading (`ShipA.HealthPercent`
  is a static stat). The wing pin is still symmetric, so promoting only the enemy's hangar is not
  flyable; every round puts the same fighter on both sides.

## 2026-11-28

- The yard validates the power budget (2026-11-28): `ShipDesignIssues.CheckPowerBudget` compares
  `Ship.PowerFlowMax` with `PowerDemand` (all idle draws + every weapon at `PowerFireUsagePerSecond`),
  as a new `DesignIssueType.PowerBudget` in the design screen's Issues panel and `run.sh check`
  (`POWER|flow=..|demand=..|coverage=..%|SHORT`, printed for every design whether or not it clears
  the 75 % completion gate). `Minor` 75-99 % coverage, `Major` 50-75 %, `Critical` under 50 %; it
  stays quiet when `recharge < 0`, which `NegativeRecharge` already reports. Unit test missing.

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
- Dataset capacity (2026-11-27): the net is not the limit. A 2-layer MPNN (36/11 features, hidden
  128) is ~139 k params with no per-design table, so N is free; a 24 GB card holds a few million
  edges (~420 MB activations at 412 k). The limits are simulation (114 flights/s) and full-mode
  storage (~390 KB/pair): N=28 -> 15 k flights, 2 min, 5.8 GB; N=70 -> 97 k flights, 14 min, 36 GB;
  N=144 -> 412 k flights, 60 min, 157 GB; N=300 -> 4.4 h, 683 GB. Era bands are cumulative
  (B1 0-1830, B2 2470-4400, B3 5140, B4 6390, B5 8700-10140; legal modules 113/138/142/149/154;
  new weapon types per band 48/12/2/1/5), so era 1 already has ~28 legal designs and later bands add
  mostly PD and delivery - build one cumulative graph with an era field, not five disjoint ones.
  Reps per edge, not node count, is the quality constraint: +-11 pts at 20 reps, +-8 at 40, +-5 at 100.
- Field trial harness (2026-11-27): `combat-data/tools/field.py` flies designs against a
  role-balanced field picked from `pool-e<era>.json` (`--field e1 --k 6 --reps 3 --fly`,
  `--report <tag>`, `--design` takes a comma list, `--against` names opponents directly). The
  arena flies one ship a side, so a task fleet cannot be flown as a fleet; `FleetRatios` /
  `FleetShips.ExtractShipSet` only chooses which roles to face. 18 flights = 0.4 s of sim.
- Hull ladder measured (2026-11-27): Hunter 200, Gunboat 480, LightCruiser 1,200 (all era 1),
  Battleship 3,500 (era 2), Dreadnought 6,500 (era 5). The LightCruiser is therefore an era-1
  hull, and era 2's new hull is the Battleship, which beat the e2 LightCruiser 12/12 (dead in
  15 s, taking 54,525-88,516). Frigates go 0/9 vs light cruisers. e3/e4 add weapons but no hull,
  so the five bands are three hull eras: cruiser e1, battleship e2-e4, dreadnought e5. No
  destroyer hull exists for any of the nine styles (the RoleName slot is unused), and there is
  no heavy cruiser: Terran cells are Hunter 42, Gunboat 70, Heavy Gunboat 94, LightCruiser 310,
  Battleship 780, Dreadnought 1,378. The 420-cell Light Carrier has role cruiser but is excluded
  as a carrier, the largest human hull a duel pool ignores.
- Trial results (2026-11-27), after the thruster fix: Talon Slayer mk1-e1 10/18 vs an e1 field
  (all corvettes dead, 0/3 vs both light cruisers even when it out-damaged one 30,333-29,162)
  and 6/12 vs an e2 field (kills e2 corvettes/gunboats, loses to e2 cruiser and battleship).
  E1 and E2 Gunboat each go 0/9 vs light cruisers, dead in 11 s: one era = about one hull class.
- Gotcha (2026-11-27): `WarpEngine_*` is typed `Engine` with thrust 0, so picking engines by
  type gives a ship two drives and no thruster; with `strict: false` mkdesign silently drops
  the module that will not fit. Those ships have zero speed and produce fights where neither
  side fires. `erapool.py` now requires `thrust > 0`, tries engine sizes as fallbacks, and
  `check` fails a design with no thruster (column `no thr`).
- Per-era pools built (2026-11-27): `combat-data/tools/erapool.py` (`list`, `build --era all
  --reps 20`, `check`) writes one all-pairs pool per Human band, node = hull x weapon family x
  defence, gated on the research cost of the unlocking tech and excluding all 28 secret-gated
  modules. Human hulls are the Terran ones (race file `ship_type: Terran`, not Cordrazine): 4 at
  era 1, 5 from 2, 6 from 5 (Dreadnought 6,500).  200 nodes / 158,560 flights across e1-e5 after the plasma cut, 45 GB
  raw / 2.1 GB on disk; e2-e4 are the same node set because only 3 weapons arrive after 4,400.
  No explosive family exists (bombs are planet-only), and plasma is dropped: its only mount
  reaches 1,000 vs a 24,000 start and dealt 0 in 12 of 12 flights (`MIN_RANGE = 4000`).
  Hunter has two outward cells and carries one 1x2 gun or one rack; IonCannon1x2 hit for 6,144
  while HVVulcanCannon dealt 0 in 4 of 4, so a dud is per-mount and only a flight finds it. Outputs: `pool-<era>.json`, `arena-<era>-pool.txt`.
- Sharding (2026-11-27): `combat-data/tools/shard.py` (plan/check/stitch) + `shard-run.sh` split
  the pair matrix into N arena specs and merge results; e1 = 992 pairs in 8 shards, check proves
  each pair once, stitch reads the `log-*.txt` PASS/FAIL lines (not 460 GB of duel JSONs) and
  writes `index-<tag>.json` with the glob for `nnshape.py export`. Spec paths resolve against the
  harness cwd - make them absolute before cd.
- Stance is a design attribute, not a flight setting (2026-11-27): `DefaultCombatState` lives in the
  .design and `Ship_Initialize` applies it at spawn, so stance is a node axis the net must emit. 13
  values in `Ship_Game/AI/ShipAI/CombatState.cs`; 7 are ranged movement (Artillery, BroadsideLeft/
  Right, OrbitLeft/Right, AttackRuns, ShortRange), 2 stationary (HoldPosition, OrbitalDefense), rest
  non-fighting. Stance is now a build axis: `STANCES = ShortRange/Artillery/AttackRuns` in erapool.py,
  mirrors skipped. Terran Light Carrier hull is unlock-free, its FighterBay needs FighterTheory (550
  RP). `DebugDisableShipLaunch` (PrepareHarness) only blocks planet/shipyard launch plans; hangar
  fighters are gated by `CarrierBays.DisableFighterLaunch`, unset in the arena - a carrier has no
  fighters because no design carries a FighterBay with a per-slot HangarShipUID. One pool now, no
  eras: 192 nodes, 36,672 pairs, 733,440 flights at 20 reps, 208 GB raw / 10.3 GB disk, ~3.1 h on 8
  installs. 8 hulls x 4 families x 2 defences x 3 stances; Hunter packs only with 1x1/1x2 fallbacks.
  Era gates are gone from erapool.py (BANDS = [('full', inf)]); ungated modules now count as legal.
- Scenario datasets (2026-11-27, planned not built): freighters/colony/troop/scout/carriers come
  after the duel matrix as a second dataset - same node features, different targets, so a separate
  edge table, never merged into the battle tensor. Harness shape: a `scenario` mode beside `arena` in
  `UnitTests/bin/Debug/_runner/Program.cs`. What the code already measures: freighter =
  `ShipAI_Trade` + `Planet_Trade.AverageFoodImportTurns`; colony = `Ship_Cargo.StartingEquipment()`
  (NumberOfFood/Equipment/Colonists/DeployBuildingOnColonize) plus arrival time - production and
  population are planet tiles and fertility, not the ship; troop = `LandTroopsOnPlanet` landed count
  against `Planet_BuildDefenses`; scout = `Ship.SensorRange` (20,000 default), mostly geometry.
  Order: scout, colony, freighter, troop.
- Lineages, 2026-11-27 (measured): `combat-data/tools/lineage.py` screens every stance design of
  one hull (24 per hull) against same-hull anchors + one weak reference, then loops evolve.py with
  cap 8 gens, plateau 2 at +2%. Result 243 designs from 6 of 8 hulls: Light Carrier 7 gens/63,
  Hunter 5/45, Heavy Gunboat 5/45, Gunboat 4/36, Battleship 4/36, Dreadnought 2/18
  (`lineages.json`, designs named `AI L*`). Military Transport and LightCruiser never engaged:
  0 of 48 pairs in 200 s despite dps>0 and thrust/mass~20 on all 24 designs - open packer/power
  defect. Hunter is flight-inert for kinetic/energy/beam (only guided lands hits, 18 of 24 nodes
  dead), so `erapool.py check` (guns present) does not prove a design fights. Fitness vs a weak
  anchor saturates (209k, 368k) because dealt/(taken+1) divides by ~0; rank within a round only.
  evolve.py mount types fixed: weapons are Turret, Weapon, MainGun, MissileLauncher, Bomb, Drone
  (was Turret/Weapon only, so every missile-elite mutation was skipped).
- Training-set spec, the formula behind the plan (2026-11-27, restated from the chat after a
  compaction lost it, then corrected twice by the owner; final wording 2026-11-27):
  **designs = empire × signature-tags × signature × combat stance.** Role is not an axis - it is
  derived from the signature (`RoleData.GetDesignRole`), and a tag set is a property of the
  signature, so the product is a coverage grid filled by generated signatures, not a count (the
  doc's own `role × group × signature` overcount, SCHEMA 294). The opponent side is a mirror of
  AI-built ships - one empire is not enough, though it may be deferred for the first test.
  Signature tags are the multi-label groups of `groups.py` (31 from 199 modules; "kinetic, shields,
  armour, point defence" is one such set), enumerated so that each (empire, tag-set) cell holds
  signatures covering different tag combinations - the axis the 192-node pool never varied; there is
  no era axis either. (My earlier "race × role × signature × 2" was a misreading of this.) empire = every
  empire whose own tech tree unlocks the hull, fully unlocked apart from secrets: measured, that is
  8 races at 5-7 duel hulls each, Remnant 1 (Xeno Cruiser only), Corsair and Draugar none - see the
  hull-validity bullet; role = *derived* from the modules (`RoleData.GetDesignRole`) and not the
  hull, so
  freighters, colony ships, troop ships, scouts, carriers and support ships belong in the data - the
  net is meant to be given hull + role + the pile of modules this race can field and emit a design,
  so the civil roles are how it learns engines/cargo/colonisation/landing trade-offs, not filler;
  signature = the module multiset on a hull (`signature.py`), with sig-group as a multi-label
  feature. Order of work: all
  combat roles first, then scenario datasets for the civil ones (freighter = goods delivered over
  time, colony = time and modules that make a good colony ship, troop = landings, scout = sensor
  coverage, carrier = fighter complement). Combat stance is a build axis, not a separate edge -
  owner: "the combat stance is baked into the ship design": `DefaultCombatState=` in the `.design`,
  applied at spawn; `CombatState.cs` has 13 values and the pool carries **3 for now** (owner: "we
  likely can reduce it by taking only these stances for now"): ShortRange, Artillery, AttackRuns -
  the three where the ship picks a distance against its weapon range, which is what a missile boat
  gets wrong by closing. Deferred: Broadside L/R and Orbit L/R (mirrors add pairs, not decisions),
  HoldPosition/OrbitalDefense (fixed targets); Evade/AssaultShip/GuardMode/None never fight. 9
  stances would be 504 Terran designs / 21.5 h / 1.44 TB raw; 3 is 168 / 2.4 h / 159 GB.
  Coverage on 2026-11-27: 1 race of 10 (Terran), 64 signatures x 3 stances = 192 designs, 4 roles,
  243 evolved designs across 6 of 8 hulls; **race axis 0 of 8 usable races, civil roles 0 designs,
  sig-group only a feature, and 48 of the 192 sit on hull files no tech unlocks.**

- Hulls must be researchable (2026-11-27, parsed `game/Content/Technology/**/*.xml`: 190 techs,
  125 hull files). A hull counts only if a non-secret technology lists it in `HullsUnlocked`,
  because "no empire can use hulls it can not normally research". 53 combat-role hulls pass over 8
  races (45 once single-seat fighters are dropped): Terran 8/7, Kulrathi 7/6, Vulfen 7/6,
  Cordrazine/Draylok/Opteris/Pollops/Ralyeh 6/5, Remnant 1 (Xeno Cruiser @ Cruisers), Corsair and
  Draugar 0. `Terran/Caravan` is `VisibleName=Military Transport` - a transport with no unlock
  entry, so its 0 damage in 48 pairs is a freighter, not a packer bug - and the spaced
  `Heavy Gunboat` / `Light Carrier` files duplicate the researchable `HeavyGunboat` / `LightCarrier`
  (same role, same size, no tech names them): 24 + 24 of the 192 designs are those orphans, and
  Light Carrier is also the lineage whose fitness saturated. `LightCruiser` **is** researchable
  (Cruisers, 1,200, ShipHull, no prereq), so its zero damage is the open packer/power defect and
  must be fixed before the pool grows.

- Freighter hulls are out of the duel pool for now (owner, 2026-11-27: "we can do it later with
  special scenarios rather than duel combat"). What the era work already established, so the
  scenarios do not rediscover it: a carrier built on a freighter hull keeps `HullRole=freighter`
  while deriving `RoleName.carrier` and setting `CanBuildCarriers`; the tech picker can target it and
  then needs `FighterTheory`; the fleet planner picks it for a carrier slot
  (`UnitTests/Ships/FreighterHullCarrierTests.cs`, 420 lines, one test per gate). And a freighter
  only earns anything inside an economy - `CanSupplyStation` wants two colonies with free
  export/import slots and `ShipAI_Trade` cancels when the exporter runs dry (SCHEMA 551) - which a
  duel has no way to score. Carriers themselves stay legal nodes (LightCarrier @ Cruisers 1,200),
  flying as gun platforms until `mkdesign` writes the 4th slot field that names a hangar's fighter.

- Fighters are their own pool (2026-11-27, owner): "single pilot fights are also important. its what
  the empire starts with and they are used in carriers", and carrier-only designs are spawn-only
  ("there is a carrier only tag ... those cant be built by the game ai normally"). Built as
  `erapool.py build --fighters`: the 8 researchable fighter hulls x families x defences x the 3
  stances, **no warp engine** (a hangar fighter needs no FTL, `bill()` now skips the warp slot), each
  design written `IsCarrierOnly=true` (`mkdesign.py`). That flag is the
  design-level carrier restriction - `ShipDesign_WriterParser.cs:64` writes it,
  `ShipTechLineFocusing.cs:112` refuses to target such a design without `CanBuildCarriers`,
  `ShipAI.OrderAction.cs:885` keeps it with the carrier, `ShipDesign_Stats.cs:262` drops it from the
  pickable set - so no game AI builds one; only a spawn produces one, which is what the arena does.

- The first matrix is archived off the working drive (2026-11-27): 32,510 files / 3.74 GB (10,764 duel
  json, 21,542 hits/samples csv, 204 arena run json) zipped to
  `/mnt/dirt/archive/stardrive-combat-data-2026-11-27.zip` - 119 MB at deflate 6, `testzip` clean and
  entry/byte totals matched against the source list *before* the originals were deleted. It is
  archival, not a training set: it is the stale 192-design pool (48 designs on orphan hull files,
  3 stances). `combat-data/` went 3.7 GB -> 79 MB. Kept in place: `tools/` (55 files),
  `nn/SCHEMA.md`, `pool-*.json` (7), `champions/` (5), `arena-*-pool.txt` (7) and the prototype
  `.design` files under `game/Content/ShipDesigns/Prototypes/`.

- Pair start distance changed 2026-11-27 (owner: "10X the ships maxium sublight speed ... assur[e]
  5-10 sec approach"): both spawn paths now use `ApproachRange` in `CombatDataCollectionTests.cs`,
  `10 * max(sublight) + rA + rB`, instead of max sensor range. Start ranges are 367-1,461 units
  against 24,000 before, so contact takes 5-10 s. On a 200-flight sample of the rebuilt 168-node
  pool, zero-damage flights fell 112/200 -> 61/200 at a 120 s cap; raising the cap to 240 s does
  not move those 61, so they are kiting standoffs, not slow approaches. Start distances (measured
  over 200 pairs): mean 871, median 919, range 367-1461. The 10 x speed term is only 220-390 of
  that; hull radii make up the rest, so a cruiser pair really closes for ~20 s, not 5.
  Costs at the new start, one install: 133 ms sim + 936 KB apparent per flight at a 120 s cap
  (240 s: 266 ms, 1.09 MB) = ~525 GB for the whole pool. That number is apparent size: the same
  output tarred and `zstd -3`'d is 11 KB/flight, i.e. **~6 GB for all 561,120 flights**, so the
  pool does not need chunked writing at all. `du -sb` lies about this (apparent size), and
  /mnt/fire's btrfs `compress-force=zstd:1` only bought 4% on these files - compress explicitly.

- A timeout can be decisive (owner's call 2026-11-27): `StandoffWinner` in the harness names a
  winner when one side dealt >= 10x the other's damage at the cap, otherwise "none". On the
  200-flight sample it settled 99 of 167 timeouts (49 attacker, 50 defender) and left 68 even
  trades, taking decisive labels from 33/200 to 132/200; the stricter "took no damage" rule
  settles 87, so 10:1 scores lopsided exchanges too without a zero special case. Arena pairs use `Recorder.DealtBy`, the single duel sums its own Weapons
  aggregates (`DuelRun.DealtBy`). `win_a` is therefore no longer NaN on every timeout - SCHEMA's
  target table and the comment in `nnshape.py` were updated to match, and pairs where neither
  side landed a shot still come out `winner: none`, pinned to 0 by the probe.

- First-run shape (owner, 2026-11-27): the **attacker side is the AI-generated ships**, not the
  design grid - `AI*` prototype designs are what the game's own AI fields, so they are the opponent
  the net has to beat. One race only: the 285 AI designs split Terran 244 / Cordrazine 41, and the
  first run takes the 244 Terran ones. Defender side stays the 168 FULL nodes, reps 1, tag `full`, so
  the spec is 244x168 = 40,992 flights (`tools/arena-spec.py --race Terran --reps 1 --out
  arena-ai-first-run.txt`). Note this is no longer all-pairs: every edge has an AI ship on side A.

- Driving it: `tools/fly-chunks.sh <spec> [chunk=400] [parallel=8]` splits the spec and flies one
  chunk per install through `install-arena.sh`, which now takes `PARTS=<dir>` so install i flies
  part-i.txt (before that, N installs flew the same spec N times). `ROOT` holds `parts/` and the
  installs, and each chunk gets a `.done` marker, so a killed run resumes. 400-flight maps measured
  0.12 s/flight sim (400 flights = 49.5 s at a 90 s cap), i.e. no worse than the 200-flight maps
  (0.13). Eight installs actually run ~12 flights/s (a batch of 8x400 = 3,200 flights takes
  260-310 s), so 40,992 flights is about an hour. The driver's own rate line was 8x too high until
  2026-11-27: with `PARTS` each install flies one part, so multiplying the parts' sum by the pass
  count double-counts.

- Live dashboard: `tools/dashboard.py` rewrites `combat-data/dashboard.html` every 5 s (`--watch 5`),
  and the page reloads itself on a 5 s meta refresh, so one open tab is the whole UI - no server,
  works from `file://`. It digests each finished map once into `<root>/dashboard-cache.json` rather
  than re-reading the output, and shows run progress + ETA, who is winning, top/worst 5 designs with
  W-L-T, damage dealt/taken per flight, damage per cost, the `hull family defence stance` signature
  and the weapon UIDs pulled from each `.design`, plus an ELI5 glossary. Handoff prompt for a deep
  dive is `combat-data/ANALYSIS-PROMPT.md`.

- First-run defect, 2026-11-27 (needs a builder fix, not a harness one): a block of `FULL Battleship`
  designs deal **exactly 0 damage in every flight** while taking 85-120 k per flight - e.g. `FULL
  Battleship guided shield Artillery` (`QTCannon`), `FULL Battleship beam plate ShortRange`
  (`DisintegratorArray`), and their family neighbours. They carry a single gun on a 400-600 cell hull
  with one `PowerPlant`. Across the same sample the AI attackers win ~71% of decided fights against
  FULL designs, which is the wrong way round for max-tech ships vs era builds, so treat the early
  win/loss split as suspect until both ends are explained.

- Power/ammo fix, 2026-11-27: the zero-damage battleships had no engine room. `bill()` ranked plants
  by footprint, so `BosonTransmiter` - typed PowerPlant, 1x1, flow 1/s, store 0, it is the power
  *transmitter* - won the tie for smallest, and 96 of 168 FULL designs carried thirteen of them plus
  one QTCannon that needs 2850 per shot. `erapool.py` now sizes the plant from the battery
  (`power_plan`: flow >= 1.25x continuous fire + every module's PowerDraw, so warp is indefinite;
  store >= 1.1x the dearest shot) and the ammo from 3x the 120 s fight (360 s; `OrdinanceCapacity`
  read from the module xmls, 130 per locker), and refuses a design whose written placement lines fail
  those checks. Switches: `AMMO_SECONDS`, `POWER_HEADROOM`, `MIN_PLANT_FLOW` (100 excludes
  transmitters/solar). Pool is now 162 nodes - 6 Hunter guided dropped because no guided mount plus
  three fights of ammo fits a 42-cell hull - and `check` reports 0 no-power / 0 no-shot / 0 dry.

- Start distance is 10,000 units + both hull radii (`ApproachRange`), not 10 s of travel: at 10k the
  long mounts (BigCannon 12.5k, QTCannon 12k, beams 11k) start inside their own reach. 200-flight
  probe (`ROOT=/mnt/fire/sdrun-power`, `arena-probe-power.txt`): start 10,238-11,208, 8/200 zero
  damage, 161/200 decisive, AI 57 / us 40, and the split now mixes by family (guided 22-10 ours,
  beam 7-33) instead of the old 71% AI sweep.

- `combat-data/PIPELINE.html` is the end-to-end explainer: scripts table, why the game's own AI ships
  are the attacker baseline, how a node is chosen, the power/ammo/start rules, and when the net takes
  over as chooser (after the tensors; evolution is the chooser until then).

- The Linux build was broken by one character of case: `StarDrive.csproj` compiled
  `Ship_Game/Universe/StarField.cs`, the tracked file is `Starfield.cs` (`CS2001`). Fixed in the
  csproj; without it nothing in `Ship_Game` rebuilds on this machine, so no harness change can be
  compiled at all.

- Sharding scales with private installs (2026-11-27, measured, 12 cores): `combat-data/tools/install-arena.sh`
  flies one arena spec in N private installs at once - each gets its own `<root>/game`,
  `<root>/UnitTests/bin/Debug` and `<root>/prefix` (btrfs reflinks: 12 installs = 30 GB apparent,
  `df` unmoved). 124-pair shard, all launched at once, every instance PASS: N=1 7.9 s 15.6/s,
  2 8.2 s 30.1/s, 4 9.5 s 52.2/s, 6 12.1 s 61.7/s, 8 15.1 s 65.7/s (peak), 12 24.5 s 60.6/s
  (per-shard time 3.1x solo: memory + the write, not a lock). Two shared files caused the old flat
  15.5/s ramp: `game/blackbox.log` (exclusive lock for the process lifetime, dies ~1 s) and the
  prefix's `StarDrive.user.config` (`GlobalStats.LoadConfig` rewrites it every start, dies ~110 ms,
  ConfigurationErrorsException "changed by another program"). 1.6 M flights -> ~6.8 h at 8 installs;
  222,600 (106-design pool, 20 reps) -> ~1 h; the 28 h and 4 h numbers are withdrawn. Arena output is
  `arena-<timestamp>.json` with no tag, so instances need separate `combat-data` dirs and stitch must
  glob across them. Half a shard is still the JSON write (2.8 s, ~284 KB/flight) - the next lever.
  `matrix` mode stays ~100x slower per flight (124 lines = sequential duels, 76 in 570 s).
- Eras are nearly free to drop (2026-11-27): e5 reaches 153 of the 199 catalogued modules and
  full unlock adds only `CanopyShield` (154); 17 modules have no Human research path and 28 are
  secret. The real expansion is race: the hull file carries 125 hulls and 57 combat hulls over
  ten races plus Misc (Terran 10, Remnant 7, Kulrathi 6, Vulfen 6, Cordrazine 5, Draylok 5,
  Opteris 5, Pollops 5, Ralyeh 5, Corsair 2), about 285 designs at 5 nodes per hull -> ~80,900
  ordered pairs, ~1.6M flights, ~3h55m, ~460 GB raw. `docs/era-explorer/era-scan.py --race <Name>
  --json <path>` emits a per-race dataset, so this is a loop, not new machinery. Net input becomes
  a tech envelope, era optional. Seeding: freeze an anchor set for scoring, keep every past
  target in the buffer, rebuild the LLM target on a ~70 % win-rate trigger rather than every 5
  rounds.
- Module groups (2026-11-27): `combat-data/tools/groups.py` counts a group per module type
  and per catalogue tag: 199 modules -> 31 groups, 2^31 possible group sets, 20-23 of them
  with >=3 modules in a given era, and the pools realize only 26-28 patterns (at most 4 piles
  per pattern; the coarsest era-1 pattern merges Gunboat kinetic plate at 19 parts with
  LightCruiser kinetic plate at 86). Groups are a multi-label feature vector, not an identity:
  keep the pile, use groups plus area share as features.
- Battle tensor (2026-11-27): a flight is a cell in [era, my design, their design];
  role is derived, not a free axis: `RoleData.GetDesignRole()` combines hull role, declared
  `Role=`, `ShipCategory` and module **area shares** (hangar 10 % -> carrier, bombs 5 % ->
  bomber, troop bays 10 % -> troopShip, supply/inhibitor 10 % -> support, colony module,
  cargo 50 % + civilian -> freighter, Recon + unarmed -> scout), then clamps gunboat/corvette
  to corvette and carrier to battleship. Our builder packs none of those modules, so all 200
  designs derive to their hull role (the Gunboat hull is role frigate). Built set = 7,928 ordered
  pairs / 158,560 flights = 19.9 % of the 39,800 all-pairs matrix (cross-era
  never flown, e2-e4 repeat). Complete e1-e5 all-pairs = 796,000 flights (1h56m), 226 GB raw /
  11 GB disk; the 106 unique signatures = 11,130 pairs / 222,600 flights / 0h32m /
  63 GB raw / 3.1 GB.
- Signatures (2026-11-27): `combat-data/tools/signature.py` (`show | roles | group`) reduces a
  design to `hull|module xN;...` with placement dropped. 200 designs collapse to 106 signatures,
  42 spanning eras (94 duplicate nodes, mostly e2/e3/e4), and a pile is 7-8 distinct parts over
  16-86 copies - e1 LightCruiser kinetic plate is 86 parts, 53 of them conduits. Signature ->
  design file is 1:1 because mkdesign is deterministic, so it works as an action space for
  "hull + role + module counts -> ship". Role-vs-role is one bit: e1 champions went cruiser 6/6,
  gunboat 1/6, hunter 0/6, so module signal needs same-hull matchups. Gunboat guided dealt
  24,998 vs the cruiser's 12,644 and still lost 0/3, all at the 90 s cap.
- Dataset cost, measured (2026-11-27): one full-mode flight output is 283,796 B raw and 14,101 B
  under `compress-force=zstd:1` on /mnt/fire (20.1x, better than gzip -9 at 13,769 B). So the raw
  capacity numbers are 20x too pessimistic on disk: N=110 cumulative set = 68 GB raw / 3.4 GB on
  disk, N=300 = 509 GB raw / 25 GB. A lite index is 540 B/flight (129 MB for that set); a distilled
  target table is 40 B/flight (~10 MB). Keep designs + spec + exported tensors (all MB-scale) and
  delete the pair jsons once export is frozen - the sim is deterministic, so they regenerate in ~35
  min for N=110. The net is 543 KB fp32 / 272 KB fp16 (2.2 MB with Adam); training memory is batch-
  driven (~0.8 GB at 65k edges, 2.9 GB full-batch), the dataset never enters VRAM.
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
