# STSA-Ship

## 2026-11-30 (LLM- naming rule; the after-action report is the ladder)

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
