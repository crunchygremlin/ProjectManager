---
name: stsa-ship-lab
description: Design, audit and place Star Trek Shattered Alliance (STSA) StarDrive ships - the 21 races in 11 module clusters, the research rungs and their switches, the hull/module build gate, .design authoring, and the scan-page verification loop. Use when adding, replacing or reviewing an STSA design.
---

# STSA ship lab

STSA is not vanilla with skins. Its `Mods/Star Trek/Globals.yaml` sets
`UseVanillaShips: false` and `UseVanillaTechs: false`: 21 races, 352 hulls, 2,099
designs and a tech tree of its own (312 techs). Modules, weapons, buildings and
races are inherited (`UseVanillaModules/Weapons/Buildings/Races: true`), so a vanilla
module UID is valid here - but the tech that unlocks it is STSA's.

The working copy is `~/Code/STSA-Ship`. `/mnt/fire/StarDrive` is the pristine vanilla
checkout and is never modified: no mod files, no designs. Modded installs live in
`stardrives/stardriveN/` and are gitignored; the committed product is `designs/`.

## 1. The three axes

A ship is placed by **cluster x rung x role**. None of the three is a field in the
`.design` file; all three are derived, and the derivation is what makes STSA work
different from vanilla. A rung is the research reach of the chain the design
needs; there is no era cap, and the ladder runs from a 0-point corvette to a
23,781-reach capital.

### Cluster: who shares a tech line

The tech *tree* is shared almost whole by every race (312 techs, only 5 hidden), so
clustering on the tree merges everyone into one blob. The scan clusters on the
**module UIDs a race's designs actually mount** (Jaccard >= 0.5, single linkage) and
gets 11 clusters:

| cluster | label | races |
|---|---|---|
| C1 | Cordrazine | Cordrazine, Draylok, Human, Kulrathi, Opteris, Pollops, Ralyeh, Vulfen (8) |
| C2 | Corsair | Corsairs, Draugar |
| C3 | Cardassia | Cardassia |
| C4 | dominion | Dominion |
| C5 | FreeBorg | FreeBorg |
| C6 | Klingon | Klingon |
| C7 | Corsair | Orion Syndicate |
| C8 | Remnant | Remnant |
| C9 | Romulan | Romulan |
| C10 | fed | StarFleet |
| C11 | vulcan | vulcan |

`Unknown` and `Revoran` exist as race files but have no designs and no cluster.

A cluster is the unit you design for: races in one cluster can share hulls and
modules, and a gap in C1 is one design covering 8 races. `docs/roster.md` words the
cluster rule as "reachable-tech Jaccard >= 0.85"; that sentence is stale. The code
(`tools/stsa-scan.py`, the `jaccard(race_data[x]['modules'], ...) >= 0.5` loop) is
the truth.

### Research: what the tree charges, and what it gates

**Price is not the sticker.** `Technology.ActualCost` at the galaxy default
`SettingsResearchModifier` of 1, with `ChangeResearchCostBasedOnSize: true` and
`CostBasedOnSizeThreshold: 3000` (both set by the mod), charges
`Cost x (1 + Cost/3000)` at or under the threshold and `Cost x 2` above it:
300 -> 330, 600 -> 720, 1,000 -> 1,330, 2,000 -> 3,330, 3,000 -> 6,000,
23,781 -> 47,560. `TechEntry.TechCost` then adds the two multipliers that are not
in the XML's `Cost`: a root node x101 (roots are force-researched at start, so
never budget one) and a multi-level tech x `MultiLevelCostMultiplier^level` (11
techs here; Coherency, Energization and OrdnanceDevelopment run 15 levels).

**Reach** is the planning number: the cheapest sum of node costs from any free
node. `tools/tech-line.py` computes it, and reach and price order the tree the same
way at settings 1.0 - the multiplier above is what makes the top rung so much dearer
than its sticker.

**The switches, as set in v1.60.0014.** Check them again before trusting a ladder;
`python3 tools/tech-line.py --switches` prints them from the installed Globals and
content:

| switch | value | what it means for a design |
|---|---|---|
| `EnableShipTechLineFocusing` | **false** | the AI's line-focus ship picker is off |
| `DisableShipPicker` | **true** | and so is its cheapest-ship picker |
| `ChangeResearchCostBasedOnSize` | true | the price curve above |
| `CostBasedOnSizeThreshold` | 3000 | where the x2 starts |
| `UseDestroyers` | false | no destroyer rung to plan |
| `EnableECM` | false | ECM modules and bonuses do nothing |
| `EnableSalvageOps` | true | salvage techs are on the tree |
| `ResearchStationProductionPerResearch` | 1 | stations give 1 research a turn, not 1.5 |

With both pickers off, `ShipTechLineFocusing.FindBestShip` falls through to
`UseShipTechProgression` on every call: the AI researches the missing techs of the
**cheapest researchable ship**, sorted by remaining bill, and takes a hull-only
shortcut when `TechCost / MaxResearchPotential <= TotalPopBillion`. Nobody in game
follows a line. The line is our planning overlay, and the ship the AI picks at a
rung is the one with the smallest bill - so a design whose bill is the minimum at
its rung is the only one that steers it.

The tech-side switches, counted by the same command:

- 312 techs: 259 on the tree, **33 secret**, 15 free at start for a Klingon, 5
  hidden from it. A secret tech cannot be researched at all - 21 of them carry
  hulls or modules - it arrives from exploration, a derelict, conquest or a spy.
- Free at start is **trait-gated**, not race-named: `Militaristic` gives Corvettes,
  ArmorTheory, KineticWeapons, Energy Cannons, LaserBeamTurrets, Fighter_Shields,
  AutoTuretsMk1/2/4 and Military. That is why a Klingon's first rung is a corvette
  at 0 while a Cordrazine's corvette sits at 100.
- **`UnlockedMod/Type` and `UnlockedHull/ShipType` are the race gate.** 1,694 of
  1,899 module unlocks name a people, and `IsTypeUnlockableBy` accepts only empty,
  `ALL` or this empire's `ShipType`. A Romulan battery is not an option at any
  price, and a module's cost is the cheapest tech that names it **for this race**.
- **Module role flags** (`FrigateModule`, `StationModule`, ...) are the yard's
  filter (`ModuleSelectScrollList`). `Kli_station_hevey_torpedo_mk1` is 5x6 and
  81,144 dps but Station/Platform only: a ship mounting it is a hand-authored
  bypass of the builder, not something a player can make.
- `RequiresResearchStations/MiningOps/SalvageOps` hide 5 techs when the galaxy
  turns those features off; `HiddenFrom` / `HiddenFromAllExcept` hide more per
  people (`SolarArrays*` for a Klingon).
- `LowPriorityCostMultiplier` is 1 on all 312 techs, so nothing is discounted to
  the AI.

### The rung ladder

`python3 tools/tech-line.py --race Klingon` prints it. Reach / real points, with the
combat hulls each rung adds:

| reach | real | hulls (cells) |
|---|---|---|
| 0 | 0 | D12Brel corvette (48), KTar scout (18) |
| 380 | 420 | D10Riskadh frigate (170), Kvek frigate (158) |
| 600 | 720 | L24KomoVal corvette (130), D11OneWing corvette (70) |
| 1,280 | 1,820 | Vorcha cruiser (358), SuQJagh cruiser (280) |
| 1,600 | 2,450 | Kvort frigate (258), Raptor fighter (38) |
| 2,600 | 4,850 | VoDleh frigate (280), D4Predator corvette (108) |
| 4,780 | 9,560 | Kron battleship (758), BirdOfDeath (725), D7Ktinga frigate (262) |
| 6,600 | 13,200 | FekLhr cruiser (438) |
| 11,280 | 22,560 | C9Warblood capital (1,124) |
| 14,781 | 29,560 | QehRal capital (1,188) |
| 23,781 | 47,560 | NeghVar capital (1,665) |

Every race shares that skeleton except the trait-gated start: 15 of the 21 race
files reach a frigate at 380, but only 8 of them (the `Militaristic` ones) also have
a corvette at 0 - the Cordrazine/StarFleet/vulcan group starts its corvette at 100
and its frigate at 480. Corsairs, Draugar, Orion Syndicate, Revoran and Unknown own
no combat hull at all. `--races` prints every race's first rung per role. 25 of a
Klingon's 28 legal hulls sit at or under 9,000 reach; only the three capitals are
above it, and 224 of the 273 reachable techs are too.

**Line rule.** One design per rung, cheapest hull first, and the design's bill must
be that rung's node set: a ship that needs a tech off the line is a detour that
delays the next hull. The bottom three rungs (0, 380, 600) are 720 real points
together; 4,780 is 9,560 by itself, and everything past FekLhr at 6,600 is 34,360 of
the 47,560 points to the top.

**Alternatives when the next rung is too dear.** Take a tech off the line only if
it is (a) at or below the current rung's reach, so it cannot delay the next hull,
and (b) unlocks a module the rung's hulls can actually mount. That is the
low-hanging fruit, measured with `--fruit`:

| module | reach | real | cells | dps | range |
|---|---|---|---|---|---|
| Kling_DisruptorCannonMk1 | 150 | 150 | 2x2 | 224 | 4,000 |
| auto_turets_mk1 | 160 | 160 | 2x4 | 600 | 5,000 |
| AdvancedKineticTurret_3x3 | 400 | 450 | 3x3 | 321 | 6,600 |
| DisruptorTurret3x3 | 440 | 500 | 3x3 | 300 | 6,500 |
| MissileLauncher1x3 | 380 | 420 | 1x3 | 52 | 13,000 |
| PlasmaThrower | 530 | 620 | 2x2 | 1,120 | 800 |
| Kling_PhotonTorpedoMk1 | 560 | 660 | 1x4 | 1,594 | 4,500 |
| Kling_DisruptorBeamMk2 | 590 | 700 | 3x8 | 315 | 7,200 |
| MRM mk1 / LRMmk2 | 3,200 | 6,400 | 2x2 / 3x3 | 178 / 354 | 5,000 / 13,000 |
| Klingon_kenetic_disrupter | 4,540 | 9,080 | 4x6 | 3,180 | 10,800 |

The station batteries are the trap in this table: `Kli_orbital_defence_torpedo`
is 480 reach (550 real) for 18,621 dps and `Kli_station_hevey_torpedo_mk1` is 5,380
for 81,144, but their role flags are Station/Platform only. A frigate rung's real
best is a 600-dps turret or a 1,594-dps torpedo, not an orbital.

When the next hull is more than twice the current rung in real points - the
4,780, 11,280 and 23,781 jumps - the cheaper move is a second design **at the
current rung** with modules already unlocked: a refit for the missing role, not a
new branch.

### Eras are a label, not a cap

`stsa-scan.py` still bands designs by the 600-point seam on sticker cost, and the
published page uses those bands as reporting buckets. Do not treat one as a
restriction: the tree runs 0-23,781 reach, 224 of its 273 reachable techs are under
9,000, and a design at any rung is legitimate. The bands are also computed by
`era-scan.py`, which still has the `<RootNode>0</RootNode>` defect, so a design that
mounts one of those 8 techs is banded and billed too low in `docs/stsa-data.json` -
priced with `tech-line.py` instead.

### Role

`Role=` is written in the file, but the game re-derives `carrier`, `bomber`, `troop`
and `support` from module shares of the hull's cell count (`RoleData.GetDesignRole`):
carrier > 10% hangar, bomber > 5% bombs, troop ship > 10% with at least one bay and
one capacity, and a `carrier` with no hangars falls back to `battleship`. So a token
bay makes a carrier whatever the header says. Write the role you intend and check it
afterwards; a role that does not match the modules is a design bug that no scan can
see.

### Race themes: one per race, written down before the first design

A race build starts with a theme, and the theme is a rule, not flavour text. It settles
which weapon families the race spends its rungs on, what stance its designs default to,
and what the hull trades away. Write it here before building so the next session
inherits it instead of re-inventing the race.

**Klingon (C6).** Disruptors first: `Kling_DisruptorCannonMk1` banks on corvettes and
frigates, `Kling_DisruptorBeamMk1/Mk2` on cruisers, `Klingon_kenetic_disrupter` as the
heavy beam from the battleship rung. Then photon torpedoes (`Kling_PhotonTorpedoMk1/Mk2`
and the 4,480-reach `torpedo_bomb_mk1` battery on battleships and capitals) and, from
Plasma Vectoring II, plasma throwers as the knife-fight weapon; missiles for standoff.
Ships are fast and nimble in sublight - fill the E block with `CombatEngine_2x1` and keep
mass down - and cramped: cockpit and sensor only, no barracks, no hangar unless the
hull's role demands one. Aggressive and honour-bound: `ShortRange` for cannon and plasma
loadouts, `Artillery` only when the damage is torpedoes and long beams.

Klingon arcs are **wide and merging**. Lay the batteries to cover as much of the sky as
the cells allow: main tubes and heavy beams on the **centreline** (`x = GuiDWidth/2`), so
their arcs overlap into one forward cone rather than sitting in separate corners, and
turrets out on the flanks so a target is under fire whichever way it comes in. Front-line
ships are **attack-run** ships: a bow that is mostly weapons, `DefaultCombatState=ShortRange`
(or `AttackRuns` on a hull fast enough to make the pass pay), and `Artillery` reserved for
the torpedo/beam ships that are meant to hold the cone open.

Corollary from the capital flights: a Klingon capital's damage comes from the heavy
beam on the centreline, with torpedoes as the signature and the arc-widener, and point
defence is not optional once the enemy mounts it. A torpedo wall with no beams and no
PD looks strong on paper and fires nothing.

The other clusters still need their themes written before their lines are built: C1
Cordrazine, C2 Corsair, C3 Cardassia, C4 Dominion, C5 FreeBorg, C7 Orion, C8 Remnant, C9
Romulan, C10 StarFleet, C11 vulcan.

## 2. Ground rules for a new design

- **Hull must be unlockable by the race.** A hull with no tech naming it in
  `<HullsUnlocked><UnlockedHull>` is unreachable: 34 such hulls exist. The hull's
  `.hull` file also carries `Role=` and the `Slots` grid; the design inherits both.
- **Hull and module techs are the whole gate.** `WeCanBuildThis`
  (`Ship_Game/Empire_ShipsWeCanBuild.cs`) asks `IsHullUnlocked(hull)` and then that
  every tech in `TechsNeeded` is researched. `TechsNeeded` is the hull's tech closure
  plus, for each unique module, the closure of the tech that unlocks it, each node
  paid once. That union is the design's bill, and its deepest node is its rung.
- **Never mount a dead module.** A module no tech in this content root unlocks makes
  the design unbuildable for every race. The current nine: `Raider Bay` (15 designs),
  `MeteorPart` (7), `Pirate Inhibitor` (6), `PirateAssaultBay` (6),
  `CombatEngine_2x2` (5), `SalvageCargo1x1`, `SalvageCargo2x2`,
  `TEST_ModuleAmplifier`, `TEST_ModuleShield`. Re-run the scan before trusting the
  list; fixing one is a tech-file job, not a ship job.
- **Style is the race's `ShipType`, not its name.** Human is `Terran`, StarFleet is
  `fed`, Draugar is `Draug`, vulcan is `vulcan`, Corsairs and Orion Syndicate are both
  `Corsair`. Faction empires filter designs on `Traits.ShipType == ShipStyle`
  (`Empire_ShipsWeCanBuild.cs:223`). A major empire is gated by hull + techs, not
  style, so a stray style does not make a ship unbuildable - but it does make it
  invisible to faction logic and to the roster's attribution. Set it exactly.
- **Do not orphan a race default.** `Races/<race>.xml` names designs in
  `StartingShip`, `StartingScout`, `PrototypeShip`, `DefaultSmallTransport`,
  `DefaultTroopShip`, `DefaultColonyShip`, `DefaultConstructor`,
  `DefaultAssaultShuttle`, `DefaultSupplyShuttle`, `DefaultResearchStation`,
  `DefaultMiningStation`, `DefaultMiningShip`, `DefaultSalvageShip`. If you replace a
  design that one of those names, either keep the name or update the race file.
- **No duplicate design names.** The game keeps one design per name and picks by
  cost / warp / strength (`RemoveDuplicateShipDesigns`), so a duplicate silently
  deletes its twin.

## 3. The `.design` file

Plain `key=value` header, then one line per placed module. **Do not author this by
hand** - write a `.layout` and compile it (section 4); hand-editing the placement list
is retired. The yard is for checking a compiled design in the builder's own editor,
and hand-edit afterwards only the header, the role and a refit. Rescan after any hand
edit.

```
Version=1
Name=Akira mk4                  # must match the file name, no .design
Hull=Terran/Fed_Akira           # path under Hulls/, no extension
Role=battleship                 # derived roles may disagree; see above
Style=fed                       # the race's ShipType
ModName=Star Trek
Size=24,39                      # exactly the hull's Size=W,H
GridCenter=12,18               # Size / 2
DefaultCombatState=Artillery
ShipCategory=Unclassified
HangarDesignation=General
IsShipyard=false
IsOrbitalDefense=false
IsCarrierOnly=false
# Maps module UIDs to Index, first UID has index 0
ModuleUIDs=Fed_ablative_ship_armor_Small;Fed_PhaserCannon_3x3;warpcore_4x4
Modules=3                       # MUST equal the number of placement lines
# gridX,gridY;moduleUIDIndex;sizeX,sizeY;turretAngle;moduleRot;hangarShipUID
8,0;0
9,0;1;3,3
10,12;2;4,4
```

- Multi-cell modules repeat their footprint (`3,3`, `4,4`) and are placed at their
  lower-left cell. 1x1 modules are just `x,y;index`.
- `Modules=` is a count of placement lines, not of cells. A mismatch means the game
  cannot find the design at all: `SPAWN-FAILED|Failed to find ship template`.
- `ModuleUIDs` takes **module** UIDs (the part), not weapon-type names.
- The hull's `Slots` grid is the cell map: `_` empty, `O` outer, `I` inner, `IO`
  either, `E` engine mount. A design that needs more cells than the grid has shows
  up in the scan as `modules overflow hull (N > M cells)`.
- Completion is placed area / hull area; fill the grid (100%), and use armour for the
  leftovers. The yard refuses a design under 75%.

## 4. Verification loop

The survey is the gate, and since 2026-11-29 the mod can also be **flown headless**.
The install's prefix carries `ActiveMod = Mods/ Star Trek/`, so a run started from
that install loads STSA content; the arena spec is one line per flight,
`Attacker|Defender|tag[|wing]`, comments allowed, minimum two lines per map.

```bash
python3 tools/tech-line.py --switches                                  # flags, gates, free set
python3 tools/tech-line.py --races                                     # every race's rungs
python3 tools/tech-line.py --race Klingon --fruit 900 --role frigate    # rung + cheap guns
python3 tools/tech-walk.py --json specs/tech-walk.json                 # 149 budget steps
python3 tools/step-matrix.py --walk specs/tech-walk.json --steps 1-9   # designs + spec
bash tools/arena-parallel.sh specs/matrix/step-001.txt 32 60 4         # 4 installs
```

Every knob the rig exposes - the harness env (`STARDRIVE_TEST_MOD`, `_SECONDS`,
`_ARENA`, `_LITE`, `_WING`, ...), the four `arena-parallel.sh` positionals, the
`.layout` directives and the read-side flags - is listed with its default and what it
allows in `specs/instrumentation-knobs.md`. Two of them are traps: `STARDRIVE_COMBAT_BOARD=2`
is inert (only `1` does anything, and `1` already prints the boarding gates), and a
flight with no wing in the spec's 4th column never launches a hangar.

Both tools build their own view (`/tmp/stsa-view`: pristine `/mnt/fire/StarDrive`
Content plus the install's Mods) unless `--repo` names a different one. They share
one model: `RootNode` read as an int, the race gate on `UnlockedMod`/`UnlockedHull`,
module role flags, and `ActualCost`.
A step is a reach budget; the walk adds whatever comes online at or under it.
`--fruit REACH --role ROLE` answers "what could this rung already carry" and is the
honest way to find an alternative without leaving the line.

Measured 2026-11-29: **16.3 flights/s** at 256 flights of 30 s on four installs
(7.9/s on two), so the batch shape is chunks of 32 pairs and `60`-`120` s caps.
Three traps, all of which make a design that looks fine and fights for nothing:

- **Only mod designs spawn.** A vanilla design resolves by name but dies with
  `Failed to find ship template` - STSA ships no vanilla hulls. A name that is not a
  design aborts the whole map (`Could not find ship '<name>.design'`).
- **An unarmed ship is invisible.** The packer silently skips a module that will not
  fit, so a 3x5 main gun on a 10x9 corvette becomes a ship with `Weapons: []` that
  logs a clean timeout. Check the design's `ModuleUIDs` for the gun, and check the
  duel's `ShipA.Weapons`, not just whether the flight ran.
- **Power, not layout, decides whether a ship moves.** Stock `D12 B'rel mk1` is
  8x `Engine` + 4x `WarpEngine` for 101,600 thrust and a 300-unit store, powered by
  two `PowerConduit`s strung along row 6. `stsa-pack.py` lays no conduits and lights
  mounts with 1x1 plants, and the E block has only a few neighbouring hull cells -
  so a big engine count leaves most of them `WARN unpowered` and the ship does 60
  speed instead of 342. Four engines is what a small hull powers that way; anything
  faster needs a conduit trunk in the packer.

### Build from a `.layout`, not from a placement list

`tools/shiplayout.py` is the build path (2026-11-30). The design is written as blocks
and compiled; nothing counts cells in the author's head, which is what made a 1,124-cell
capital impossible to draw and every refit a re-transcription.

```
Name: LLM-C9 Warblood Rampage mk1
Hull: Klingon/Kling_C9Warblood
Role: battleship
Style: Klingon
Combat: Artillery

legend:
c Cockpit
K Klingon_kenetic_disrupter
C Kli_CanopyShield
E CombatEngine_2x1

blocks:
c 23 8
K 6-9 28-33
E 3-4 25-54
```

**Every design an agent builds is named `LLM-...`** - the file name and the `Name:`
field. The prefix is how a design is told apart from the mod's own ships in a log, a
spec and a report; the old race tag (`KL ...`) is gone, and the E4 survey batch lives
in `designs/e4/` so `designs/*.design` stays the line. Logs written before the rule
say `KL ...`; `aar.py`, `line-groups.py` and the roster page all still read those.

- `<letter> <x0>-<x1> <y0>-<y1>`, `y=0` at the bow, `x` right; spans are inclusive and
  a lone number is a 1-cell span. A block is one module or a **tiled run**: a span that
  is a multiple of the module's native size gets copies (`E 3-4 25-54` = fifteen 2x1
  engines), and a 1x1 module fills the span cell by cell (the C9's ~460 armour cells
  are filler, not blocks).
- `legend:` is letter -> module UID. Header keys are the `.design` keys, plus `Combat:`
  (writes `DefaultCombatState`) and `Fill:` (three UIDs: outer, inner, engine mount;
  defaults `Kli_PlaSteelArmorSmall`, `NuclearReactorSmall`, `Engine`).
- Blocks are checked for overlap against each other, so a cockpit inside a canopy is a
  compile error (`block 'r' 23-25 12-14 overlaps block 'c' 23-23 12-12 at 23,12`) and
  not two modules fighting for the same cells.

The commands, in the order a hull is built:

```bash
python3 tools/shiplayout.py --new Klingon/Kling_C9Warblood specs/layouts/foo.layout
python3 tools/shiplayout.py --map Klingon/Kling_C9Warblood                  # 50x55, 1124 cells
python3 tools/shiplayout.py --fits Klingon/Kling_C9Warblood EnergyPDHeavy   # legal origins
python3 tools/shiplayout.py specs/layouts/foo.layout --dry                  # compile, write nothing
python3 tools/shiplayout.py specs/layouts/foo.layout                        # -> designs/<Name>.design
python3 tools/shiplayout.py specs/layouts/foo.layout --force                # write despite errors
python3 tools/design-bill.py designs/foo.design                             # rung, dead modules
```

A layout with errors is **not written** (`not written: 4 error(s)`), so a broken
compile cannot replace the good design at that path or sit in `designs/` looking
finished; `--force` is for inspecting a half-built hull.

`--new HULL` writes the starter: header from the `.hull`, the filler legend, and the
hull's **cell map as comment rows** (`O` outer, `I` inner, `B` either, `E` engine, `.`
empty), which is the map laid out the way the compiler reads it. `--map` prints the
same grid on demand and `--fits` prints every legal origin for one module as a `%`
overlay plus a per-row x list - use it instead of guessing which cells a 4x6 beam can
occupy.

**`Hull:` is the `HullName` tag, not the file name.** The game sets
`ShipDesign.Hull = hull.HullName` and indexes hulls by that key, and 71 of the mod's
352 hulls are filed under another name: `Hulls/Klingon/Negh'Var Class revised.hull` is
`HullName=Klingon/Kling_NeghVar`. Two tags also collide with another hull's path
(`Remnant/Remnant Mothership` is the tag of `Remnant Custom Carrier.hull`), so the tag
wins where the two disagree; `--new` prints the file it resolved as a `# file:` comment
and writes the tag on the `Hull:` line. Sweeping all 352: every scaffold's map equals
`--map`, and every `Hull:` value resolves back to its own grid.

**Tested on the largest hulls (2026-11-29).** `Draylok/Aferka` 106x110 / 4,978 cells,
`Vulfen/Type XVI` 64x133, `Remnant/Behemoth` and `FreeBorg/Borg_Cube` 4,096,
`Opteris/Queen01` 108x109, `Kulrathi/Protector`, `Remnant/RemnantPortal`,
`Terran/Scarlet`, `Pollops/Eldritch`, `Terran/Fed_StarBase`, `Negh'Var` and `Qeh'Ral`:
cockpit + sensor + a tiled 2x1 engine run compiles with 0 errors in 0.13-0.18 s, fill
96-100%. The four live capitals (`C9`, `Qeh'Ral`, `Fek'Lhr`, `Negh'Var`) also compile
0 errors. A scaffold's default filler alone fills 81-100% and drops the unlit engine
stubs, so an empty scaffold is not a design.

What the compiler does, so the author does not have to:

- verifies every span against the module's native size and the hull's `Restrictions`,
  and checks every occupied cell is a hull cell; a `3x7` tube declared on a 4-row band
  is an error, not a silent overlap;
- fills every remaining hull cell - outer -> armour, inner -> reactor `I`, engine mount
  -> small engine - so completion is by construction;
- **plumbs before filling.** It simulates `Ship_PowerCalc`'s radius strips (the corner
  test is `(rad+0.25)^2`, so a radius-3 reactor does not reach a diagonal) and drops a
  radius-3 `NuclearReactorSmall` or a 1x1 `PowerSolar` next to any mount that would be
  dark, then re-checks: a mount still dark is an error (`unpowered: EnergyPDHeavy at
  2,23`), because a gun with no power is a gun that never fires and a dark engine is a
  ship at 60 speed. Plumbing after the filler had nowhere to go and silently dropped
  every plant it could not place - it runs first now.
- reports `placements`, fill %, total thrust, filler and plumbing counts, errors, paper
dps per weapon and coverage at bow / fwd45 / beam / aft135 / stern.

What it does **not** do: price the design, check the module is unlocked by any tech, or
derive the role. `AdvAmplifier` mounts and compiles and is **dead** (nothing in the
content unlocks it); `design-bill.py` reports it in a `DEAD:` column. So compile, then
bill, then read the role section above - the compiler writes the `Role` you gave it.

### When a compile or a flight floods

Zero errors is the only pass. `unpowered`, `overlaps`, `does not fit`, `unfilled`
non-zero, or a duel whose ship logged `Weapons: []` / `Thrust 0` is a **failed**
run, whatever the exit code said.

Thresholds, so a bad round cannot be discovered four rounds later:

- **>20 errors in one compile is a representation fault, not typos.** It means the
  grid or a module's size is being read wrongly, and more hand-editing makes it
  worse (the C9 went 68% -> 44% fill that way). Do not patch cells; re-read
  `--map` rows as 50-char character grids (`O O i I I E . C c`), confirm every
  span against `--fits`, and recompile from the layout.
- **Two attempts, same fault, is the cap.** If the second compile returns as many
  or more errors than the first, stop and report the `BLOCKED / CAUSE / LEFT /
  CHOICE` block from `~/Code/AGENTS.md` in that message, with the first ~10 error
  lines verbatim and the affected rows of `--map`. Then wait for the call.
- **An attempt is one change.** Batch edits inside it, but never start a second
  speculative pass on top of an unread error list.
- **A partial hull is reported as partial.** "68% fill, 274 fit errors" is a
  report; "the capital is basically built" is not. Say the fill %, the error
  count, and which blocks are finally placed.
- **A flight that ran is not a flight that worked.** Quote damage dealt/taken from
  the duel JSON and the ship's `Weapons`, `Powered` and `MaxSTLSpeed`, or say the
  flight proves nothing.

A span that is a multiple of a module's size is legal even when it does not divide the
hull neatly; the C9 nacelles are `E 3-4 43-54` and `E 44-45 43-46` + `E 45-46 47-54`
precisely because the 50x55 grid steps in by two at the stern.

Weapon **arc** has to enter the layout, not just the damage tally: `torpedo_bomb_mk1`
is 30 degrees, `Klingon_kenetic_disrupter` 60, photon torpedoes and `auto_turets_mk2/mk4`
180, `Kling_DisruptorCannonMk3` 360. Only a 360-degree mount can answer a stern attack.
The compiler's coverage line is **arc width, not a firing solution**: it sums the dps
whose half-arc covers a bearing and ignores where the mount sits and which way it
points, so a 60-degree gun in the stern blocks still reads as bow coverage. Read it as
"this design has / has not got an answer to that bearing".

**Beams out-damage torpedoes at capital level.** The dps model (`DamageAmount x
SalvoCount / FireDelay`, `tools/armoury.py`) is sound for projectiles and underrates
beams by roughly 30x, so never rank a beam by it. In the first C9 Warblood flight the
eight 30-degree bomb tubes never fired at all and both heavy photon tubes' shots were
intercepted, while the stock `C9Warblood mk1`'s kinetic disruptor landed 739,194 in
the same 90 s. Two consequences: carry `EnergyPDHeavy` (2x2, arc 120) against torpedo
and fighter fire, and take `Kli_CanopyShield` (3x6, 153,000 shield power) seriously -
that is where a stock capital's hit pool comes from.

**Price the design, not just the hull.** `tools/design-bill.py` reports a whole
`.design`'s rung (max of hull and every module it mounts), so a design can be checked
against the rung it was built for and an opponent picked at the same bill:
`python3 tools/design-bill.py designs/*.design`.

**A rung is not a bill.** The rung is one node's reach; the bill is every node in
`TechsNeeded`, each priced once. They are different numbers and both matter: the
stock `C9Warblood mk1` is rung 12,150 against our C9's 11,280, but bill 147,540
against our 119,330. A tag like `c9-stockC9-81540` is an era-scan bill, not a rung -
never subtract it from one. The specs' "same bill" comments are era-scan numbers
too: `Leviathan mk2` bills 9,810 there but its rung is 1,850 in the duel's
`TechsNeeded` (nine of its modules are dead), so a win over it is a floor test, not
a peer win. Section 7 reads the two numbers side by side.

**Comparing weapon lines without confounding it.** `tools/klingon-clusters.py` is the
worked example: group a race's weapon modules by `era-scan.family`, sort every design
into the family that does most of its paper damage, then pair the groups **only on
hulls they share** and fly each pair both directions. Mixing hull sizes measures the
hull, not the gun. Score kills first, then damage - the arena only names a winner at
10x damage, so a 90 s standoff comes back `none` and needs its own rule. Read the hit
csv when attributing damage: designs are hybrids (the Klingon torpedo capitals did
most of their damage with a beam they carry), so the group label is about the
loadout, not a pure gun test.

**One race, priced properly.** `era-scan.py` must see pristine `Content` with the
install's `Mods` on top. Build a throwaway view, never point it at the install (that
Content is already patched by STSA and every mod file would count twice):

```bash
cd ~/Code/STSA-Ship
V=$(mktemp -d); mkdir -p "$V/game"
ln -s /mnt/fire/StarDrive/game/Content "$V/game/Content"
ln -s "$PWD/stardrives/stardrive1/game/Mods" "$V/game/Mods"
python3 ~/Code/era-explorer/era-scan.py --repo "$V" --mod "Star Trek" \
        --race StarFleet --designs starfleet --top 10
```

`--designs` is a folder under `ShipDesigns` in either content root; `.` reads the
mod's whole design tree.

**The whole mod** (27 folders, a couple of minutes):

```bash
python3 tools/stsa-scan.py --repo stardrives/stardrive1 --mod "Star Trek" --out docs
python3 tools/build-page.py
```

Expected clean-ish output: 21 races, 352 hulls, 2,099 designs, 11 clusters, 6 eras,
0 scan errors, 0 undefined modules, 0 missing race defaults. Broken / foreign /
dead-module counts should not grow; if one does, the new design is why. Rebuild the
page after every scan - `docs/` is what Pages serves, and it is generated, never
hand-edited.

**Which folder to put a design in.** The install is disposable and its Content is
already patched, so a design saved by the yard lives in the prefix
(`AppData/Roaming/StarDrive/Saved Designs`) and is invisible to the scan until it is
copied:

- `stardrives/stardrive1/game/Mods/Star Trek/ShipDesigns/<race folder>/` - priced as
  that race's folder, which is what you want when testing a new ship.
- `stardrives/stardrive1/game/Content/ShipDesigns/Prototypes/` - picked up by the
  `.` pass and attributed from `Style`; also what `tools/sync-designs.sh` exports.

Then `tools/sync-designs.sh 1` copies the design into `designs/` (only files newer
than the install's `.sync-baseline`, so a fresh install exports nothing). Commit
`designs/`, not `stardrives/`.

## 5. Traps

- **`<RootNode>0</RootNode>` is not a root node.** The game's `IsRootNode` is
  `RootNode != 0`; reading the element's presence frees 8 mod techs - including
  `AntiMatterWeaponry`, 3,450 cost for a 2,071-dps projector - and puts 56 nodes at
  reach 0 instead of 15, so the walk's first rung arrives 41 techs deep.
  `era-scan.py` still does this; `tech-line.py` and `tech-walk.py` do not, so a
  ladder from those two is the one to quote.
- **`UnlockedMod/Type` is the race gate, and the scan drops it.** `era-scan.py`
  prices a module by the cheapest tech that lists it, whoever's `<Type>` is on the
  entry, so its module costs mean "some people can unlock this". For a design, only
  empty, `ALL` or the race's own `ShipType` counts.
- **Module role flags are the yard filter.** A `StationModule`/`PlatformModule`
  battery (e.g. `Kli_station_hevey_torpedo_mk1`, 5x6, 81,144 dps) has every ship
  role set false, so the in-game builder will not offer it; packing one onto a
  frigate produces a ship a player cannot reproduce.
- **The install's Content is not vanilla.** The STSA patcher copied 544 files into
  `game/Content/`. Any tool run against the install double-counts the mod; use the
  pristine `/mnt/fire/StarDrive/game/Content` as the base.
- **The scan's 319 techs are not the runtime tree.** `stsa-scan.py` merges vanilla
  and mod `Technology` by file name without honouring `UseVanillaTechs: false`, so 7
  vanilla leftovers (`advamplifier`, `armoredshield`, `crystalarmor`,
  `energyshielding`, `fighter shields`, `heavyshields`, `integrated systems`) are
  counted. The mod's real tree is its 312 UIDs. A module whose only unlock is one of
  those seven is actually dead even if the scan calls it live.
- **Folder is not race.** The scan's attribution uses `Style` first (race name or
  `ShipType`) and falls back to the folder; the game does not gate major empires on
  style at all. Cardassia's `StartingScout` is `Shuttle scout mk1` with
  `Style=Terran`, so the survey counts it as a Human design. Junk styles (`Misc`,
  `Platforms`, `Hulls`, `capital`, `vulcan huls`) fall back to the folder guess.
- **Two races share `ShipType` `Corsair`** (Corsairs and Orion Syndicate), so a
  `Style=Corsair` design is ambiguous. The scan resolves it first-match-wins; do not
  read Orion's design count as authoritative.
- **Pages caches for 600 s.** Verify a deploy by md5-comparing `docs/*.html` against
  the bytes at `https://crunchygremlin.github.io/STSA-Ship/?cb=$(date +%s)`.
  A generated `x.html` beside `x.md` breaks the Jekyll build; `docs/_config.yml`
  excludes the `.md` files for that reason. `.nojekyll` in `docs/` did not fix it.
- **A design is only as good as its modules.** The vanilla ship-construction skill
  (`/mnt/fire/StarDrive/combat-data/skills/llm-ship-construction/SKILL.md`) holds the
  engine laws that still apply here - power store before flow, conduit adjacency,
  stance range as a multiple of weapon range, PD cannot shoot ships, carrier launch
  radius is sensor range. Read it before arguing about a layout; do not copy its
  vanilla tech clusters or its no-era-cap rule.

## 6. Building a capital: what the flights taught (2026-11-30)

Four Klingon rungs were flown end to end - Fek'Lhr 6,600, C9 11,280, Qeh'Ral
14,781, Negh'Var 23,781 - fourteen to twelve flights each against same-bill
designs, both directions. Four rules came out of it, each measured rather than
argued.

### Armour is the hull, and the filler decides it

`HealthMax` on the armour module, not the hull, is what a ship's hit pool is
made of. Klingon `O`-restricted 1x1 plate, by rung:

| UID | hp/cell | rung |
|---|---|---|
| `Kli_PlaSteelArmorSmall` | 1,791 | 450 |
| `Kli_Crystal_Armor_Small` | 5,372 | 8,550 |
| `Kli_Organic_cristal_Small` | 16,280 | 9,150 |
| `Kli_ablative_armor_Small` | 32,560 | 19,720 |

The dearest is not always the toughest: organic crystal (9,150, +55% beam and
explosive resist) beats crystal plate (8,550) three times over. Pick the best
`hp/cell` whose rung is **under the hull's own cost** and the design's bill does
not move: the C9 at 11,280 went from 1.1-1.5M hull points to 6.1-8.1M, and its
record from 8-6 to 12-0-2, with no change to its weapons. Write it as
`Fill: <armour> NuclearReactorSmall Engine` in the layout header.

The Fek'Lhr is the counter-example: at a 6,600 hull every better plate is priced
above it, so it keeps the laminate and fields 0.56M points against opponents
holding 2.8-5.5M. Its six losses are all hull mass, not gunnery.

The price of that hit pool is mass. A 100%-filled capital is almost all plate: the
Negh'Var at 1,282 modules weighs 9.69M against 4.82M thrust, so its duel block
reads `MaxSTLSpeed 0.50` and `TurnRadsPerSec 0.0006` - it cannot close, turn or
disengage, and fights only because 10-25k opens inside its tubes. The Qeh'Ral
keeps 632 STL, the C9 505, the Fek'Lhr 453. Read `MaxSTLSpeed` in the duel's ship
block before trusting a capital to fight to a plan that needs it to move.

### Only the wide arcs bear

Across 36 capital flights, a 180-degree 3x7 tube fired 7-9 times a fight; a
60-degree beam fired 3; a 360-degree 4x4 disruptor cannon fired constantly for
331 damage a shot, and 7,000-range turrets fired not at all. These fights open at
10-25k, so a mount shorter than 10,000 never engages and a 60-degree mount rarely
bears.

Rank batteries by *shots landed per fight x damage per shot*, never by paper dps:
a heavy photon tube is worth ~4x a kinetic disruptor and ~46x a 360 cannon for the
same cells. Beams belong on the bow-run ships (Fek'Lhr, C9) as flavour and
close-range filler; a capital's main battery is 180-degree tubes.

### Score the flight on health, not on `Winner`

The duel JSON's `EndReason` and `Winner` contradict its own samples: a flight that
ends with our ship at 98.9% health and the enemy at 83.7% is reported as
`defender destroyed`, winner the enemy. `HealthPercent` in the *last sample* is the
one trustworthy number - compare the two sides' final fractions and treat a margin
inside +-5% as a draw. (The per-ship `HealthPercent` block elsewhere in the file is
always 100; that trap is older.)

With a 90 s cap, the top rung mostly draws: both armour walls sit at 100/100 when
neither can break the other in time. A draw against a ship holding twice the
research is the expected result, not a failure.

### Where the line landed

| design | rung | hull points | record |
|---|---|---|---|
| `LLM-Fek'Lhr Bloodwing mk1` | 6,600 | 0.56M | 6W 2D 6L |
| `LLM-C9 Warblood Rampage mk1` | 11,280 | 6.1-8.1M | 12W 0D 2L |
| `LLM-Qeh'Ral Iron Talon mk1` | 14,781 | 6.5-8.7M | 9W 1D 0L |
| `LLM-Negh'Var Warbringer mk1` | 23,781 | 23.1M | 3W 8D 1L |

The only design that beats the C9 is the mod's own `C9Warblood mk1` at 2-0: rung
12,150 against 11,280 (870 deeper), bill 147,540 against 119,330. It is a near-peer
in line position, not a seven-times-reach ship - the old `81,540` figure was an
era-scan bill. Everything the C9 met at 1.6x its rung or more (BirdOfDeath mk4
18,750, Kulrathi-Protector 23,781, C9Warblood mk2 28,350) it beat 2-0.

## 7. After-action report

`tools/aar.py` turns a batch of duel JSONs into the report a design review needs: the
flown ships as the line's research groups, then their matchups. It reads every
`combat-data/duel-*.json`, keeps only the newest run of each tag (a rerun reuses tags,
so a replay would otherwise count twice), scores each flight on the last sample's
`HealthPercent` (+-5% = draw), and prices each design against `designs/LLM-*.design`
with the same `Ladder` `line-groups.py` uses.

```bash
python3 tools/aar.py --tag fek-,c9-,qeh-,neg-      # the four capitals
python3 tools/aar.py --tag c9- --json              # raw rows
python3 tools/aar.py --since 2026-11-30T05:40      # one sitting
```

```
┌────────────────┬───┬──────────────────────────────────┬─────────┬──────────┬─────────┬───────────┬────┬────────┐
│ group          │ n │ designs                          │ new mod │ new hull │ new all │ record    │ PD │ hangar │
├────────────────┼───┼──────────────────────────────────┼─────────┼──────────┼─────────┼───────────┼────┼────────┤
│ G13 BLOODWING  │ 1 │ LLM-Fek'Lhr Bloodwing mk1 [CC]   │   6,480 │    4,000 │  10,480 │ 6W 2D 6L  │ 42 │ -/-/0  │
│ G14 TALON      │ 1 │ LLM-Qeh'Ral Iron Talon mk1 [BB]  │  17,820 │        0 │  17,820 │ 9W 1D 0L  │ 98 │ -/-/0  │
└────────────────┴───┴──────────────────────────────────┴─────────┴──────────┴─────────┴───────────┴────┴────────┘

2 design(s) in 2 of the line's 19 groups; marginals are the line's, not the flown subset's.
```

The group is the design's module-only closure key, labelled G0..G16 exactly as the
line is. `new mod`, `new hull` and `new all` are that group's marginals on the **line**
(nodes in no earlier group), not on the flown subset, so the numbers match
`line-groups.py` and quote what the ladder actually pays at that step.

Under the table each design keeps its matchup detail: the duel-derived role and hull,
then `rung`, `hull` (the tech in the bill that names the hull), `modules` (rung - hull
rung) and `bill` (the closure total), then one row per opponent - its role, rung,
`excl`, flights, W-D-L, PD kills and mean final health for both sides.

How to read it:

- **`excl` is the fair-fight test**, not the rung. A small `excl` with a comparable
  rung is a peer; tens of thousands of exclusive tech means the two ships took
  different branches of the tree, so the result says less about the design.
- **`modules +0` is normal and good**: every module's tech already sits inside the
  hull's rung, so the design costs the line nothing extra. A positive number is
  research spent above the hull, and it has to be bought before the next rung.
- **`PD` is `MissileKills`** - intercepted projectiles and fighters. Zero PD kills
  against a torpedo or carrier opponent is a design gap, not a quiet fight.
- **Hangar kills and captures are not in the log.** The harness records launches,
  fighter damage and hits only, so the column prints `-/-/n`. Never read that as
  zero kills; read the `Carriers` block for damage dealt and taken.
- **The report does not re-price dead modules.** `TechsNeeded` is what the game says
  the ship needs, so a design with a dead module reads slightly cheaper here than in
  `design-bill.py`, which is the tool that flags it.

## 8. Where the work stands (2026-11-29)

2,099 mod designs; 121 broken (104 unbuildable for their own race, 17 over their
hull's cells), 158 on another race's hull, 34 hulls with no unlocking tech, 9 dead
modules, 0 undefined modules, 0 missing defaults.

Thin roles, cheapest wins first: construction 9, bomber 15, supply 19, colony 21,
scout 28. C2 has never built scout, corvette, battleship, carrier, bomber, platform,
freighter, colony, construction or supply at any era, and stops at E3. Roles a
cluster has never built at all are listed in `docs/roster.md`; the raw answer to any
"what exists / what is missing" question is `docs/stsa-data.json`, which is
generated. Regenerate rather than quote from here once content changes.

## 9. Reporting a line as research-cost groups

Danny reads a line as research-cost groups and refers to them by label, so report
a line in that shape and keep the labels stable across sessions.

`python3 tools/line-groups.py` prints it: one row per group plus its node row,
sorted by the design's module-only research closure, with a label.

```
group            n  new mod new hull  new all  designs | nodes
G10 KVORT        2        0     1600     1600  LLM-K'vort mk1 [FF] | LLM-Plasma Bird mk1 [PC]
                                               -
G10b ANVIL       1     5560        0     5560  LLM-D7 Anvil mk1 [CA]
                                               Energy_Shielding:350, PhotonTorpedo_Mk2:1060, ...
```

`designs/*.design` is the line; `designs/e4/` is the separate era-4 survey batch and
is not part of it. Every name in the report carries its `LLM-` prefix.

- **The key is the design's own closure, not a running total.** Sum the
  cheapest-parent chain of every module tech the design mounts (`chain()` in
  `tech-line.py`; free/secret nodes cost 0). The hull's chain is priced in its own
  column, so a refit of a hull already on the line adds no hull row, and a design
  carrying nothing new still gets a row with 0 and 0.
- **Marginal is "in no earlier group".** `new mod` and `new hull` are what the
  ladder must actually buy to reach that group, and the marginals add up to the
  line total. Quote the marginal, not the key, when asking what a step costs.
- **Labels are permanent.** G0 BARE 0, G1 SABRE 1,080, G2 TORCH 1,420, G3 K'TINGA
  1,520, G4 BIRD 1,700, G5 BLAZE 2,970, G6 PURPLE 3,440, G7 MISSILE 4,010, G8
  PREDATOR 4,200, G9 BLUE 5,920, G10 KVORT 6,320, G10b ANVIL 8,350, G11 HAMMER
  11,210, G12 KRON 18,850, G13 BLOODWING 21,310, G13b IRONCLAD 25,870, G14 TALON
  43,690, G15 RAMPAGE 50,110, G16 WARBRINGER 54,260. A design inserted mid-ladder
  takes the label of the group it follows plus `b`; nothing above it is renumbered.
- **Explain each step by its driving nodes and their value**, not by the total:
  name the two or three nodes that are most of the marginal and what they buy per
  point (dps per research point, hp per cell, range, arc).
- **A step can only be cut where no later design needs the node.** Cutting a node a
  later design still mounts does not remove it from the line - it moves it forward
  and raises the next group, which is the one thing this report must not do. So the
  late groups are mostly untouchable node by node, and an intermediate design is the
  honest way to break a big step: it buys part of the next group's marginal on a hull
  already unlocked, and the next group's marginal falls by exactly that amount.

### The two intermediates, added 2026-11-30

Both reuse a hull already on the line, so neither adds a hull node.

| design | label | key | new mod | hull | what it takes / leaves |
|---|---|---|---|---|---|
| `LLM-D7 Anvil mk1` | G10b | 8,350 | 5,560 | D7 4,780 (paid) | takes Mk2 photon torpedoes, 10KW heavy shields, frigate shealds; leaves the 4,480-reach bomb tube and the 11,250-dps heavy photon to the Hammer |
| `LLM-Qeh'Ral Ironclad mk1` | G13b | 25,870 | 9,100 | Qeh'Ral 14,781 (paid) | takes the canopy shield and organic bioplate; leaves prototype armour, the Mk2 heavy photon and the Mk2 tri-tube (17,820) to the Iron Talon |

The Hammer's marginal falls 8,420 -> 2,860 and the Talon's 26,920 -> 17,820; the line
total is unchanged at 118,291, now over 19 groups. Both compile 0 errors (Anvil 100%
fill, 12.6k dps; Ironclad 99%, 36.1k dps) and bill at their design rung - **neither
has been flown**, so their records are unknown.
