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

### Design knobs: what we set, what the race sets

Four levers. Three are ours; the fourth is race data, and this is someone else's mod,
so a design can work around it but never change it.

| knob | whose | where it lives |
|---|---|---|
| control amount | ours | cells spent on `Cockpit` / `Bridge` / `CIC` / `Astrometrics_3x3` per design - accuracy takes the max, tracking sums |
| rung placement and bill | ours | which tech each mounted module first needs; the design's bill is its `TechsNeeded` closure |
| role spread | ours | which roles exist on which rung; one design per (rung, role) gap |
| production cost | the race's | `ShipDesign.GetCost` = module `Cost` sum x `ProductionPace` x (1 + `Traits.ShipCostMod`); platforms and stations x0.7; a design's `FixedCost=` overrides the sum |

`ShipCostMod` is per race, not per design: **Starfleet Standards +25%** (StarFleet),
Naval Tradition -20% (Klingon, Dominion, Vulfen, Kulrathi, Draylok), Forced Labour
-25% (Cardassia), Drone Shipyards -30% (FreeBorg). A Fed ship is a quarter dearer
than the identical Klingon one, so plan the Fed line in fewer, larger hulls. Do not
edit race data; the designs are ours.

**The design set is the line focus.** With `EnableShipTechLineFocusing: false` and
`DisableShipPicker: true`, `FindBestShip` falls straight to `UseShipTechProgression`
(`ShipTechProgresion.cs`): sort the researchable designs by remaining locked tech
cost, research the cheapest one's non-hull techs, and jump a hull tech when a design
has "only hull left" and that hull is researchable within `TotalPopBillion` turns. A
design more than one hull tech away is not considered at all. So the empire's next
research is whatever the cheapest design's bill says, and ordering the design set is
the only line focusing that exists in play: reuse modules so each rung's "only hull
left" arrives sooner, keep the next bill one small step up so it stays the cheapest
thing left, and treat a tech only one design needs as branch cost - bought once,
never reused.

Measured 2026-11-30 (throwaway `/tmp/technest.py`, cheapest-closure bills): vanilla's
170 priceable Human designs are bought out of **68 techs**, and only 22 of those (16%
of the sticker spend) sit off the top ship's path - the set is one corridor, so the
cheapest-bill walk cannot wander. STSA is not that shape. The mod's own Klingon folder
holds 95 designs before ours, but only **22** of them are priceable: 70 mount modules
no Klingon tech unlocks (`Amplifier` x38, `AdvAmplifier` x27, `CompositeAlloys*`,
`Ceramic Armor*`, `Fighter_Shield` - `CompositeArmor` and friends name every people
except Klingon, StarFleet, Cardassia, Dominion, Romulan, vulcan, FreeBorg and Orion),
and 3 use hulls nothing unlocks. Those 22 touch **81 techs** with 42% of the spend off
the top ship's path; our 51 Klingon designs touch 68 techs with 53% off
`KL Negh'Var Warbringer mk1`'s path. Vanilla gets its line focusing from its design
set for free; ours has to be ordered deliberately.

Turning `EnableShipTechLineFocusing` on does not change these numbers - the switch
picks which *ship* is chased, never which techs exist. It adds two things: `BestCombatShip`
sticks until it is buildable (`LineFocusShipTechs`), and `ShipPicker`'s
`techRatio = researchDepth / techsResearched` penalises a design that shares few
already-known techs. At game start every design knows the same handful, so the ranking
is by bill either way: on the mod's 22 originals the picker's top six and the
cheapest-bill top six are the same six, and a walk simulation of both modes reaches
the same ship for the same 75 techs / 119,790 sticker. Treat focusing as a tie-breaker
between similar bills, not as something that rescues a bad order.

### Off-path budget is a per-rung knob

How far a rung may wander off the flagship's path is not one number for a whole line.
It is a budget per rung, and it should grow with the rung: early bills run 600-5,000, so
a detour there is one cheap branch; late bills run 20,000-78,000, so a whole role branch
costs the same fraction. Measured on our 51 Klingon designs, ordered by bill:

| band | new-tech spend | off-flagship | share | single-use |
|---|---|---|---|---|
| rungs 1-25 | 17,431 | 13,150 | 75% | 600 (1 tech) |
| rungs 26-51 | 106,871 | 32,400 | 30% | 17,800 (5 techs) |
| whole line | 124,302 | 45,550 | 37% | 18,400 (6 techs) |

Cumulative off-path share peaks in the *middle* - 13% at rung 5, 75% at rungs 25-26
when the weapon families are all open, 37% at the flagship once the 16k-78k hull bills
land. Absolute drift is late: the carrier branch at rung 42 (`Titans` 6,500,
`Shuttlebay_5x9` 4,250, `BattleRaiders` 2,250, `FighterTheory` 550) is 17,800 while the
rungs around it cost 21,601-32,621. That is about one rung's bill - the same ratio as a
600-tech detour at rung 9, and why "300 tech against a 5k next tech" is cheap while the
same 300 against a 700 bill is not.

Rules that follow:

- Cap a rung's off-path spend at roughly its own bill, or the next rung's. That is what
  makes the budget grow without it ever being a fixed tech count.
- Early rungs may open exactly one race-identity branch - the weapon family the theme is
  built on. It is cheap and every later rung reuses it.
- Essential roles are not off-path, they are scheduled: bomber, troop ship, carrier and
  station branches are bought where the theme says the race fields them, usually the
  late half where the bills can carry them.
- No single-use tech unless that rung *is* the branch. `crusier_dock` (4,250, one
  design, mod typo in the name) is a dead end, not a knob.

Line focusing exists in Blackbox for the opposite case: the 14b-era stock designs were
not hand-made with a line in mind, and flipping play designs on drags that pool in. Our
line is ordered by hand, so the switch would only add stickiness we already build in.

### Two dials: research variance and build cost

The knob above is one reading of a dial with **two independent readings**, and the second
one is the racial concept. A rung costs the player twice:

- **research bill** - the sticker cost of the techs it needs (`design-bill.py`,
  `line-groups.py`): how fast the empire gets the class;
- **build bill** - `ShipDesign.GetCost` = `BaseCost` x `ProductionPace` x
  (1 + `Traits.ShipCostMod`), where `BaseCost` is the sum of the mounted modules' `Cost`
  (`ShipStats.GetBaseCost`, one term per placement). Hulls carry no cost tag, so this is
  purely module choice. Naval Tradition **-20%**, Starfleet Standards **+25%**, Forced
  Labour **-25%**, Drone Shipyards **-30%**.

The two do not move together, so one percentage cannot set both. A refit mounting modules
already researched is research-dear and build-cheap (a 2,880-research plasma refit built
for 130); a new hull with the old guns is the reverse. Measured on 34 Klingon designs
(module sum, before -20%), build/research runs 0.61 at the bottom band, 0.27-0.34 in the
middle (where the refits sit) and **0.88 at the top** - the yard bill overtakes the lab
bill exactly where capitals are fielded. Armour is the luxury: 54% of the Warbringer's
build bill is filler plate, while the C9 Rampage is 73% weapons.

**Build posture, in the theme's words.** Each rung is **Lean** (cheapest legal filler,
one gun family, hardpoints part-empty, under 0.5x its research bill), **House** (the era's
plate the rung already paid for, two families, 0.5-1.0x) or **Gilded** (best legal plate,
every hardpoint, top engine grade, over 1.0x). Gilded is a showcase - one rung per line,
at the top - and a rung may never be research-detoured *and* build-gilded at once. Keep a
Lean variant at every rung: with `DisableShipPicker` the AI fields the cheapest
researchable design, so Lean is what it builds in numbers.

**The dial is the detune lever, and it moves both ways.** An efficient line can end up too
efficient - the player stops choosing and stops losing ships. So the same words answer a
complaint: *too hard* = drop the rungs the player is stuck at one posture and give that
band a bridge design on the hull already owned; *too easy* = move that band up one posture
and add its second gun family. Never raise research cost to create difficulty - that only
lengthens the wait. Detune by posture, not by damage: a weaker ship is a cheaper ship
(fewer modules), never an unpowered or wrong-arc one. Two numbers per rung, research bill
and build bill, are the whole fix.

`tools/build-bill.py` prints both numbers and the posture they imply. One caveat when
reading it: the posture is build / the rung's **marginal**, so a support rung that pre-pays
a shared node makes the next combat rung look richer than it is (the Klingon Torch reads
1.35 after the bomber rung buys `Ace Training`, and 0.80 against its own 1,010). Read that
combat rung against its own closure; the design did not change, only who paid first.

The full schedule - detour caps by bill band, the 2x anti-jump rule, the bridge design,
the posture table and the four settings - is `~/Code/STSA-Ship/specs/line-variance.md`.

### Bombers: a free rung with expensive rules

The bomber research in `combat-data/BOMBER-SCENARIOS.md` (StarDrive repo, §11 defenders, §13
doctrine) changes the rung maths, not the tech maths. `NuclearBombBay2x2` is unlocked by
`FigateEngines` (360) with an empty `<Type>`, so every people gets bomb bays in the first era,
and `OrdnanceLocker` / `OrdnanceLockerSmall` come with `SpaceWeapons`, a free root. A bomber rung
costs almost nothing to research: it is scheduled by theme, not by tech - the cleanest case of
"essential role, sooner or later" above.

What it costs is design discipline:

| fact | number |
|---|---|
| bay | 4 credits, 4 cells, 4 ordnance |
| `OrdnanceLockerSmall` | 1 credit, 1 cell, +22 ordnance |
| a bay without a locker | **1 bomb** - `DropBombsAtGoal` stops at `Ordnance > 2` (strict) |
| 16 cheap Maggots (32 bays) vs 4 Neutron Mk2 (32 bays) | 254 vs **652** bombs, both 0.20-0.21 per credit |
| 8 Maggots | **4 bombs** - below the saturation threshold, dead by t=120 s |
| armoured hull, long-range buildings kept | **0 bombs**; both survivors flee at ~40% health, magazines full |
| 4 bays + 2 lockers on the line battleship (32 bays over 8 hulls) | **2,091 bombs, shield 1,900 -> 0, colony wiped, 8/8 alive**; the same 32 bays as 4 dedicated D7 bombers = 389 bombs, all dead by 80 s |

So: never a bare bay (one small locker per bay, or one large per four bays); plate to stay above
~60% health, because `SelectTargetTile` hits at `(85 + level) x HealthPercent` and below 40% the
ship flees; and choose wave or magazine-converter by role - the wave eats long-range fire, the
armoured hull converts its magazine after. One token bomber in a rung does nothing.

**The tech gate: `PlanetaryDefenseII` (reach 1 650) is where bombers stop paying.** A 32-bay wing
(4 D7) wipes a colony at PD I (300 shield, broken at 59 s) and does **nothing** at PD II (900:
407 bombs, shield floor 507, zero ground hits); at PD III (1 900) a 32-bay wing reaches only 1 521
and a 128-bay one 1 593, 322 points short, with every magazine empty. The arithmetic is one bomb
per shield point plus 1 recharge per 5 s: a wing needs `shieldMax + 0.2 × seconds` bombs against
`bays × 104`, so PD I costs ~314, PD II ~914, PD III ~1 915, and each tier quadruples the hulls a
world costs. Same wall in vanilla (identical building XMLs and tech costs; the stock Neutron
carries 169 a hull but lands its first bomb at 28.9 s against the D7's 5.6 s and is wiped by PD
III's long-range fire). Do not plan a 32-bay run against PD II+; above 1 650 treat bombs as a
128-bay shield-stripping wave, not a siege. Flights: `specs/stsa-tech-*.txt`, data `/tmp/tech-stsa`.

That is also why bombs belong on line hulls once the shield bill appears: against the same PD II
world, **4 Bombardiers (16 bays) wiped it at 302 s where 4 D7 (32 bays) never reached the ground**,
and 2 hulls (8 bays) broke the shield at 543 s with no time left. Delivery is the bay rate (1.9 /
3.8 / 7.3 bombs a second at 8 / 16 / 32 bays) and the torpedo magazine never binds - each C9 ended
at ~6 500 of 7 076 ordnance. The working fit is 4 hulls at PD II and 8 at PD III, never one.
Specs `specs/bb-shield-{2,4,8}.txt`.

Vanilla answers the same way with `Alliance-Class Mk Ia Hvy Assault` (Terran battleship,
`Role=bomber`, 10 bomb bays, 3 411 ordnance ~ 1 700 bombs): 2 hulls wiped a PD II world at 355 s
where the 32-bay bomber wing got 660 bombs and no ground hits, 1 hull was destroyed at 191 s, and
4 hulls wiped at 198 s. The draw is that the order holds the ship on the bomb orbit: the same four
hulls orbiting killed 3/3 cruisers untouched, while on `Bombard` they killed 1/3 and took damage -
they still fire back, they just stop chasing. So bombers on a line hull are a fit for a flank, not
for the line.

**The class threshold is the magazine, not the flag.** PD II needs ~950 delivered bombs, so hulls
needed = 950 / bombs a hull, plus attrition. Vanilla stock bomb designs: 48 gunships (Light Ancient
Bomber, 26 a hull), 18 frigates (Hellmaker, 90), 5 light cruisers (Sweeper, 264), 2 battleships
(Alliance, 1 705) - cruisers are the first class where a line-sized formation pays. STSA inverts it
because the mod's lockers are huge and **bays** bind: 2 Steamrunners (24x32, 8 bays, 776 bombs) wipe
PD II at 310 s, while the 4-bay C9 needs 4 hulls and a B'rel (3 bays, 39 bombs) dies 0/6. Pick bays
per surviving hull. Vanilla arms `combat-data/bb-class-*.txt`, STSA `specs/stsa-class-*.txt`.

This is also where troop ships stop paying. Measured on `packed` (23 defenders): 30 troops land
23, `TotalInvadeInjure` 5 takes 115 of their 300 HP on touchdown, and the remainder die killing
one defender. Bombs are what buy that landing - they wipe the garrison (24 militia gone in 600 s)
while buildings only lose 15-35%, and the garrison kills itself sallying at 25% shield (23 troops
to 5). A defender worth invading therefore wants a bomber rung ahead of the troop rung.

**Two rungs exist on the Klingon line (2026-12-01), and they cost no new research.**
`LLM-B'rel Bomber mk1` (3 bays, 167 build, rung 410 = `Ace Training` on the engine) sits at
G1b, just above the Sabre; `LLM-D7 Bomber mk1` (8 bays, 561 build, marginal **0**) sits at
G3b, just above the K'tinga that pays its hull. Both are `Role: bomber` and the module share
derives it (25% and 12% bomb cells against the 5% threshold).

The build gate is power, not cells. `NuclearBombBay2x2` is `Restrictions O` and draws 5, a
`PowerSolar` (O, 1x1, 15 flow) lights one strip, and a `NuclearReactorMed` must sit on `I`.
So: pair bays with a plant **between** them - two 2x2 bays stacked go dark, because the plant
then sits two rows from the outer one. A plant cannot go on an engine mount, so a hull's
aft-most E row can only be lit by a module that straddles it: on the B'rel every 1x1 `Engine`
there is dropped as an unlit stub, and `CombatEngine_2x1` - which draws no power - is the
only engine that fills the row. That is why the corvette bomber's rung carries `Ace Training`
(410), the gate on that engine: a hull constraint coming out as a research cost.

Posture of the two: 0.41 (Lean) and 0 (free rung). Both build **below** their rung's combat
ship (Sabre 945, K'tinga 814). That is fine for the research picker - what keeps a bomber
from being the default pick is its *research* key sitting above the combat ship's - but if a
player or the AI picks production by build cost, a 167-credit bomber is the cheapest hull in
the yard by half. Watch it in a flight before trusting it with `DisableShipPicker`.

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

**StarFleet (C10).** Phasers first, and only the cannon family has wide arcs: the free
`Fed_PhaserCannon` is 90°, the 2x2 is 180° at 150, the 3x3 is **360°** at 2,210, and the
4x4 heavy is 180° at 6,070. `Phasor_Beam_mk1/2/3` are **15/45/90°** - bow lances, not
broadsides - so they go on the centreline (the mk3 is 3x8, 11,000 range and worth the
cells; the mk1 is a 15° gun that only a bow-on pass fires). Photon torpedoes are the
signature: Mk1 (1x3, 45°) and Mk2 (2x6, 45°) as a massed forward rake, Heavy Mk1 (3x6,
90°) and Heavy Mk2 (3x8, **180°**, 8,593 dps, 11,000) as the standoff battery. Skip
quantum: 5,480 and 12,340 buy range and cells, not the promised photon identity.

Defence is the identity. `Fed_Shield_1KW` (600, 12,665 hp in 4 cells) tiles everywhere;
`Fed_CanopyShield` (10,700, 100,556 in a 3x6) is the forward block, two side by side for
a 6x6 bow wall; `Fed_ArmoredShield4x4` (5,200) is bought as the gate to the canopy, not
for its 2,155 hp/cell. Do not buy `Fed_Shield_10KW` (1,978/cell) and do not plan a
capital around `Fed_frigate_shealds`: it is **FrigateModule-only** in the yard, 9,436
hp/cell or not. Armour is steel 210 -> plastic 660 -> ceramic 1,760 ->
`Fed_Organic_Bioplates_Small` (**18,810** hp/cell at 4,260) -> `Fed_Organic_cristal_Small`
(**25,080** at 9,360); composite and crystal are dominated by the cheaper bioplates and
ablative ship plate (20,652 at 19,330) is worse per cell than organic crystal.

Engines are warp-heavy and STL-light, and the footprint decides the hull: `WarpEngine_2x2`
(360, 468k warp) fits the Excelsior, `WarpEngine_3x3` (960, 1.37M) starts at the Akira
(38 origins), and `WarpEngine_4x4` (2,960, 3.17M) fits **only** the Sovereign and Galaxy
- there are zero legal 4x4 origins on the Oberth, Miranda, Excelsior and Akira, and zero
3x3 origins on the first three. STL comes from `FrigateEngine` / `CapEngines` / `Titan`
and is thin on purpose. Stance: `ShortRange` while the battery is 45° photons, then
`Artillery` from the 90° heavy photon and the 11,000-range beam on; the Federation
closes once and volleys, it does not attack-run. The full line, its six hulls and every
step's cost are at `specs/federation-line-plan.md`.

**StarFleet's first twelve rungs exist (2026-12-02)** - the Oberth, Miranda, the whole
Excelsior block and both Akira refits, in `designs/fed/` and `specs/layouts/`: Cutter
(210), Sabre (560), Bulwark and Flak (both 660), then Halberd, Rampart, Aegis, Sentinel,
Shield and Phalanx on the same 450-cell hull at rungs 1,380 / 4,260 / 4,260 / 4,260 /
5,200 / 10,700, and the two 642-cell Akiras - Spear (8 x 2x6 Mk2 photon) and Lance
(6 x 3x6 heavy photon) - at 10,700. Price them with
`design-bill.py --race StarFleet` - on the default `--race Klingon` every Fed module reads
DEAD and every rung 0. The Sabre beat the Klingon Flak (520) and Sting (710) 2-0 both ways
at 100% health; the Bulwark and Flak each took the Sabre 2-0; the Cutter split with the
free B'rel and lost to the 350 Buckler.

**The Excelsior block's result is its ordering:** plate first, then arcs, then
interceptors, then block shields, and the canopy last. Bioplates (`Fill:
Fed_Organic_Bioplates_Small`) are the best 4,260 in the line - the Rampart went 2-0 over
the Halberd with no other change. Six 3x3 360-degree arrays beat eight 2x2 180s; six
`EnergyPDHeavy` took 93 missile kills and won 2-0; four `Fed_ArmoredShield4x4` won 2-0
because a 4x4 tiles the saucer flanks where four 2x2s do not. The canopy (`Phalanx`) is
the exception: its 6x6 wall costs two arrays and two interceptors, draws the Shield and
loses to the 21,310 Bloodwing - a gate to the Akira, not a combat step. Build bills stay
3,368-3,850 while research runs 4,260 -> 10,700, so the Fed dial is the lab, not the yard.

**A detached nacelle needs a relay, and `BosonTransmiter` is that relay.** The Akira's
nacelles are 3-wide E columns (x0-2, x21-23, y18-38) cut off from the saucer by empty
cells, and a plant cannot stand on E - but `BosonTransmiter` is a 1x1 `PowerPlant` with
**`Restrictions IOE`** and **`PowerRadius 4`**, so it stands on an engine cell and carries
power in, and **relays light each other** so a chain runs the length of a nacelle. The
mod's own `Akira mk3.design` does exactly this. `shiplayout.py` now solves the lit set as
a fixed point (`power_lit()`) and places relays where no plant reaches - an arena probe
with a four-relay chain reports every module `Powered=True` and the thrust the model
predicted. Do not skip a hull for detached engines: check `--fits` and give each column a
relay row.

**Power draw is a design constraint, and the canopy is the expensive one.** The Spear's
first finished flight did **zero damage** with `Power` at 0: flow 2,601 against a 5,189
draw, of which 3,600 was four `Fed_CanopyShield` at **900 each**. Fix by making the
non-forward wall 1KW cells (12,665 hp for 45) and by filling with
`small_antimatter_reactor` (110 flow / 300 store for one cell) instead of
`NuclearReactorSmall` (57 / 100). Budget `sum(PowerDraw)` against `PowerFlowMax` before
flying: a Phalanx-class surplus is ~700, the Spear's is ~3,600.

**The Fed-vs-Klingon ladder, matched build bill (2026-12-02, tags `fkv-`).** Fed ships
are cheap in the lab and dear in the yard, and it shows once the opponent is a frigate:
the Miranda Sabre loses both ways to the D7 Sentinel and Anvil (its 4-0 was against
corvettes), and Cutter/Bulwark/Flak lose too. The Halberd and Rampart are the first Fed
ships to beat a same-bill Klingon (2-0 over the D7 K'tinga), then the Kron/Bloodwing wall
takes over - Bloodwing mk1 beats the Halberd 2-0, mk2 holds the Shield to a draw and a
loss, and the Kron Warden beats the Aegis and Sentinel while only drawing the Phalanx.
**The Akira Spear breaks it**: 2-0 over the Kron Warhammer and the C9 Hive at 100% health,
and two draws with the Phalanx. Tables in `specs/federation-line-plan.md`.

**The Akira Lance is a bearing upgrade, not a damage one (2026-12-02, tags `lan-`).**
Six 3x6 `Fed_HeavyPhotonTorpedo_Mk1` replace the Spear's eight 2x6 Mk2 rake on the same
642-cell hull - three per rim is all the rim holds. The heavy is 264 dps/cell against the
Mk2's 505, so nominal bow dps falls 51.0k -> 31.0k, but the compile's coverage line goes
**fwd45 2.5k -> 31.0k** and range 8,000 -> 10,000: it is the battery that still bears when
the target is not dead ahead. Flown, it draws the Spear twice at ~100% (a 3M-hp hull
tank is bigger than either battery in 90 s), beats the 4,540 Warhammer and 5,129 Hive 2-0
each at 100%, and loses to the 7,932 C9 Rampage and the 8,703 Iron Talon - ceiling ~1.7x
the bill, which is the Sovereign's job.

**A 3x8 beam does not fit an Akira, and the beam is 9 dps.** `Phasor_Beam_mk3` is 3x8 at
90 degrees and `--fits` puts its only legal origins in the bow triangle; the one 3-wide
by 8-tall run is the canopy wall, so mounting it costs a 100,556-hp `Fed_CanopyShield`
for a weapon the armoury prices at 9 dps (56 damage / 6 s). The Lance carries no beam and
`beam_wepons_mk2`/`mk3` (1,250) are bought by nothing: its group's real marginal is the
heavy photon node alone (2,860, not the plan's 4,110). Check `--fits` before pricing a
beam into a line.

**The Sovereign is built, and it beats the ships that beat the Lance (2026-12-02).**
`LLM-Sovereign Vanguard mk1` (1,096 cells, 0 errors, build 8,350, rung 11,380, line key
47,840) mounts eight 3x8 `Fed_HeavyPhotonTorpedo_Mk2` (180°, 11,000) - four across the bow
tip at y2-9, two per rim at y10-17 - behind seven 3x6 canopy blocks and a keel block. Ten
flights at 90 s: **2-0 over the C9 Rampage** (96/67, 97/65), the ship that had taken the
Lance 2-0, and **2-0 over the Fek'Lhr Bloodwing mk2** (99.8/60); draws against the Lance
and the 8,703 Iron Talon at ~100/98; 0-2 to the 23,881 Negh'Var Warbringer (83/98). Spec
`specs/sovereign-vanguard.txt`, tags `sov-`. Eight 3x3 360° arrays do not fit once the rake
is down, so the hull carries four arrays and nine `EnergyPDHeavy` (512 PD).

**A 4x4 engine does not light on a nacelle, whatever `--fits` says.** The Sovereign has 41
legal `WarpEngine_4x4` origins and six 4x4 slots per nacelle, but a nacelle's only plant
site is the I band at y51-54: a radius-5 `small_antimatter_reactor` lights about five rows
and a `BosonTransmiter` relay three, and a 4x4 block fills the whole 4-wide column so no
relay run fits beside it. Two 4x4 per nacelle light, not six. Use the Akira shape - 3x3
engines at x1-3, relay column at x4 - which fills and lights every cell: four
`WarpEngine_3x3` and four `CapEngines` per nacelle, 1.34M thrust. Run the reach arithmetic
before believing a fit count.

**Cardassia (C3).** The gunboat that arrives with more tubes than it should. Forced Labour
(-25% build) plus a free corvette hull means the line fields more hulls than anyone; the
race has both Militaristic and Eagle Eyed, so massed 45-degree torpedoes land at bills
where a beam ship would miss. Torpedoes first (`Car_PhotonTorpedoMk1` 560, Mk2 2x3 5,273,
`Car_HeavyPhotonTorpedoMk1/2`, `torpedo_bomb_mk1` 2x5 11,250), disruptors second
(`Car_DisruptorCannonMk1-3`, the 3x8 `Car_DisruptorBeamMk3`), free `LaserBeamTurret2x2`
as filler. Shields are race-specific (`Car_frigate_shealds`, `Car_advanced_crusier_sheaild`,
`Car_ArmoredShield4x4`, `Car_CanopyShield`). **No free armour**: the generic
`SteelArmorSmall`/`PlaSteelArmorSmall` are dead for Cardassia and the cheapest live plate is
`Car_Ceramic_Armor_Small` at **1,550**, so a 0-rung hull is either under the yard's 75%
floor or skinned in `PowerSolar` - the Dagger is the solar version and loses everything.
`LLM-Kimal Javelin mk1` (rung 560, 100 cells, 14,289 dps in six tubes) went 8-0 in four
matchups. Stance `ShortRange` on tubes, `Artillery` from the 90/180-degree heavy battery.
Two more traps: `Hull:` must be the HullName **tag** (`Cardassia/Car_Kimal`, not
`Cardassian/Car_Kimal` - the path compiles and then the game refuses it), and `Name=` must
equal the file name or the arena cannot find the template.

The other clusters still need their themes written before their lines are built: C1
Cordrazine, C2 Corsair, C4 Dominion, C5 FreeBorg, C7 Orion, C8 Remnant, C9 Romulan, C11
vulcan. `designs/fed/` is the only line outside the Klingon one, and every
Fed line label lives in `line-groups.py LABELS` beside the Klingon ones (keys are
module-only, so the Miranda Flak's 3,210 prints after the Halberd's 3,030).

### Crew quality: `Level`, bridges, and where a race's crews come from

`Ship.Level` (0-10) is the crew level, and it is **not** a bridge stat.
`SetInitialCrewLevel` (`Ship_Initialize.cs:177`) starts at 0 and adds only
`BonusFighterLevels` for fighter/corvette/drone, `BaseShipLevel`, `RoleLevels[role-1]`,
and the AI difficulty `ShipLevel`. After that the only source is kills (`Ship.AddKill`):
a kill is worth `ExpPerLevel * (1 + Level)` and the next level costs the same, so one
equal-role kill is about one level, scaled by `EmpireData.ExperienceMod`.

What the level actually buys:

- **Aim, quadratically.** `Weapon.AimLevel(crew, loyalty, fireControl)` is
  `(crew + Traits.Militaristic)^2 + TargetingAccuracy`; the target error is
  `max(WeaponInaccuracyBase / (aim + 5) - 16, 0)`, then cut by `TargetingModifier`.
  A 2x6 photon has `WeaponInaccuracyBase` about 1,140, so crew 0 with a Bridge has an
  error radius of ~87, crew 5 ~16; a 1x3 tube is effectively accurate by crew 5.
- **Advanced targeting at level 5** (`CanUseAdvancedTargeting`): the firing solution
  predicts acceleration. Weapons already over 66% accuracy get it at any crew level,
  and missiles inherit the owner's level.
- **Turn** +5% per level (`GetTurnRadsPerSec`), **repair** +20% per level
  (`BonusRepairPerCrewLevel = 0.2`), and **tracking slots**
  `1 + TrackingPower + Level`.

**Bridges are fire control, not crew.** A powered command module is what sets
`HasCommand`; without one the engines are disabled (`ShipEngines.GetEngineStatus`) and
the ship cannot fight. A command module is also a critical hit (`ShipModule.Die` tags it
"bridge") and a repair source (Bridge 500, CIC 1,200, Cockpit 200). Its accuracy is
`TargetAccuracy`, which defaults to `TargetTracking` when the XML leaves it at 0:
Cockpit 1x1 = +2, Bridge 2x2 = +6, CIC 4x4 = +10. Accuracy takes the **max** across
modules, so a second CIC does not stack; `TargetTracking` **sums** (`ShipStats`), and
the mod's `Astrometrics_3x3` adds 18 tracking with no accuracy.

Race levers, bluntest first:

- race XML: `BaseShipLevel` (all ships; only Remnant has 3), `BonusFighterLevels`,
  `RoleLevels` (one per role), `ExperienceMod` (kill XP).
- traits: `Militaristic` (+1 in the aim formula, not a level) and `Eagle Eyed`
  (`TargetingModifier 0.2`). Klingon, Cardassia, Romulan and Vulfen have both;
  StarFleet has neither.
- techs: `Ace Training` (410, shared) is the only crew tech in the mod: +2
  `BonusFighterLevels` and +2 corvette/drone `RoleLevels`, applied retroactively
  (`IncreaseEmpireShipRoleLevel`, +2 to ships already owned). A corvette built after
  it reads both fields, so it starts at +4.
  `TechEntry` also understands `ShipRoleLevels` (role names in `Tags`) and
  `Ship Experience Bonus`, but no STSA tech uses either - that is the hook for a
  race-specific "ace pilots" tech on cruisers or capitals.

So a high-crew race is a race-XML or tech change, not a hull change; "more control
systems" is `TargetTracking`/`TargetAccuracy` on modules, independent of crew level and
stacking only in the tracking direction.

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

### Flying a design against a planet (2026-12-01)

The arena is ship-vs-ship. The `planet` verb lives in the vanilla checkout
(`UnitTests/Planets/PlanetScenarioTests.cs`), so fly it with the **vanilla-built**
runner against an STSA install's merged `game/Content`:

```bash
INST=~/Code/STSA-Ship/stardrives/stardrive1
cp designs/"LLM-D7 Bomber mk1.design" "$INST/game/Content/ShipDesigns/STSA/"
sed -i 's/^ModName=Star Trek/ModName=/' "$INST/game/Content/ShipDesigns/STSA/LLM-D7 Bomber mk1.design"
cd "$INST/UnitTests/bin/Debug"        # cwd must sit three levels under game/
STARDRIVE_COMBAT_DATA=/tmp/stsa-planet WINEPREFIX="$INST/prefix" WINEDEBUG=-all \
  wine 'C:\Program Files\dotnet\dotnet.exe' \
    'Z:\mnt\fire\StarDrive\UnitTests\bin\Debug\TestRunner.dll' planet /abs/spec.txt
```

Four traps, each of which reads as a design fault:

- **`ModName` is the spawn filter.** With no mod active `IsShipValidForCurrentMod`
  accepts only an empty `ModName`, so a line design fails as `Failed to find ship
  template` - the same error as a missing design. Blank the header on the install
  copy only; `designs/` keeps `ModName=Star Trek`.
- **Activating the mod instead does not work yet.** `PlanetScenarioTests` hard-codes
  vanilla `Platform Base mk1-a`, `Eletron Mk1` and `Ling mk1`; under
  `UseVanillaShips: false` designs load only from the mod, which does not ship those
  three, and the constructor throws from `LoadStarterShipsForTesting`.
- **Use the install's Content, not the vanilla tree.** The installs already carry
  STSA hulls, modules, weapons, races and 2,171 designs merged into `game/Content`,
  and the vanilla runner reads that without activating anything.
- **One arm per spec for an A/B.** `seed=` pins the planet, not the universe: the
  planet's turns run on `SeededRandom(index+1+steps)` and the scenario's position
  follows its line number, so the slot an arm sits in changes its run (two identical
  arms in one batch gave the same bombs but `ordnanceMax` 22 vs 44). Put each arm
  alone in a one-line spec so both run at index 0; use the overrides (`dock=0;money=0`,
  `escort=`, `spawnat=`, `holdorbitals=1`) to isolate them. Many-arm specs
  (`specs/stsa-planet.txt`) are for exploration, not A/B deltas.

First read (2026-12-01, `specs/stsa-planet.md`): `LLM-D7 Bomber mk1` (8 bays, 208
ordnance) drops **98 bombs** on an undefended world - its whole 104-bomb magazine -
but 8-61 on `packed`, and its `ordnanceMax` falls 208 -> 22-208. **The bays are being
killed, not emptied**: `NuclearBombBay2x2` is 2,000 hp over 4 outer cells (500/cell)
against 1,791/cell for plate, and `Restrictions O` puts every bay on the outer ring.
Escorts are the one lever that clearly moves delivery (8-16 -> **61** with four
Anvils, escorts 4/4 alive and the launch-pad ships cleared) and they buy time, not bay
hit points. The first volley lands at 5.5 s from ~4,700 units, so `InOrbit` is a state
flag and not a radius test; `ShortRange` and `Artillery` gave the same first-bomb
time. A defended world recharges 1 shield per 5 s, so a packing below ~12 bombs/min
never moves the shield at all.

One more flight (2026-12-01, `specs/stsa-planet-fleet-*.txt`, one arm per spec): the
same bomber alone vs with the fleet's orbiting warships (`escort=`, what
`Fleet.OrbitWhileTroopsLand` orders) delivered **8 / 40 / 48 bombs** - alone, with
four K'tinga frigates, with the C9 battleship and two frigates. The escort buys
passes, not bays: the bomber makes 5-6 volleys instead of 1 and still flees at
25-31% hull with a live bay and a full locker. All of it lands on the shield (every
bomb a shield hit, shield back to 1,900 by 180-240 s), so on a shielded world the
extra delivery still does not reach the city. The payload is why: stock
`NuclearBomb.xml` is `DamageAmount 0` / `BombHardDamage 1`, so a bomb takes exactly
**1 point** off a colony shield - 48 bombs could not empty even a 100-point shield
(floor 58, `specs/stsa-planet-dmg-sh100.txt`), while the `packed` shield is 1,900.
With the shield buildings removed, 61 bombs made 32 aimed hits for **4 hp of 143
buildings** (repaired within two minutes) and killed 0.91 B people
(`specs/stsa-planet-dmg-noshield.txt`): bombing is a population weapon, never a way to
open a developed colony. That is the low end of a curve the vanilla lab already flew on
`packed`: 16 `Neutron Bomber Mk2` delivered 1,107-1,515 bombs and still ended at 1,900
(floor 405), and 32 wiped the colony at ~87 s
(`/mnt/fire/StarDrive/combat-data/BOMBER-SCENARIOS.md` §10.1) - read the lab's numbers
before flying a new payload arm; this one only confirms the mod inherits them.

**Bombs belong on the line hull once it has torpedoes (2026-12-02).** A spin-off of the C9 —
4 x `NuclearBombBay2x2` + 2 x `OrdnanceLocker` in the port wing band, nothing removed: 24 of
1,124 cells, 22 credits, rung unchanged, bomb surface 1.4 % so `Role` stays `battleship` — broke
`packed`'s 1,900 shield and wiped the colony with 8 hulls, **2,091 bombs, 8/8 at full health**.
The same 32 bays on 4 `LLM-D7 Bomber mk1` delivered 389 and all died by 80 s. The reason is the
magazine: `OrdinanceMax` is 7,076 (2 heavy photon x 500 + 4 tri-torpedo x 1,000 + 4 turret x 450 +
260 lockers + 16), because `baseOrdnanceMax` sums every module's `OrdinanceCapacity` into one pool
that the bays spend from — a torpedo battleship carries 27x a bomber's locker load for free. One
hull alone is worse than none (54 bombs, dead at 63 %, while the unarmed control lived), because
`Bombard` pulls it out of the line; the fit is a squadron weapon. It arrives at 14.0 s against the
D7's 5.6 s, so it never fits the 25 s lead, and the shield still has to break before any bomb
touches ground. Layout `specs/layouts/LLM-C9 Warblood Bombardier mk1.layout`; flights
`specs/bbombs-*.txt`; write-up `BOMBER-SCENARIOS.md` §18.

Two warnings on the numbers. Two *identical* arms in one batch still differ (8 bombs
each, but `ordnanceMax` 22 vs 44): `seed=` pins the planet, not the universe, so
repeat an arm before believing a small gap. And a vanilla design cannot run in this
rig at all - the merged STSA modules break its power/thrust, and `Sweeper mk4-a`
spent 300 s at 6,500 units and dropped 0 bombs - so there is no vanilla baseline to
compare against here.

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
  speed instead of 342. `BosonTransmiter` (1x1, `IOE`, radius 4, relays chain) is the
  answer for a detached or deep E column - `shiplayout.py` places them automatically
  since 2026-12-02 - and `small_antimatter_reactor` is the 1x1 plant to fill with when
  flow, not radius, is the shortfall.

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

### The command module is a single point of failure, and power is local

The C9's two losses to the stock ship on 2026-12-01 were not gunnery losses. The duel
report shows **every weapon silent from t~20 s** while the ship still held 97% health:
the single 500-hp `Cockpit` is one of the kills, and `HasCommand` off disables the
engines; 90 of the 106 1x1 `NuclearReactorSmall` plants died in the same volleys, and
because power is radius-local the surviving guns lost their plants even though the hull
still had 16 of them. Two rules follow:

- **A capital gets a `Bridge` (2x2, 2,700 hp, `TargetAccuracy` 6) and a spare `Cockpit`.**
  Bridge is unlocked by `FrigateConstruction` (380), so it is one node, reusable by every
  later capital; a 1x1 cockpit is 500 hp and accuracy 2. A frigate can stay on cockpits
  when the 380 would reorder its group: on the Sentinel a Bridge pushed the key from
  8,190 to 8,570, past the Anvil's 8,350, so it carries three cockpits instead.
- **"Redundant" 1x1 plants are not redundant.** `NuclearReactorSmall` is 57 flow and 200
  hp per cell; `warpcore_3x3` is 5,190 flow in 9 cells at 4,600 research. A line built on
  the hull chain alone reaches ~6,900 flow where the stock C9 has ~17,000, and 6 beams at
  `BeamPowerCostPerSecond` 700 is 4,200 of it. If a capital goes silent under fire, read
  the victim module list for reactor deaths before touching the battery.
- **The filler plant is the power core, so price it before the hull is done.** One 1x1
  swap moves the whole fit: `NuclearReactorSmall` 57 flow / 200 hp / radius 3,
  `small_antimatter_reactor` 110 / 1,200 / radius 5 at `AntiMatter` (**3,950** through its
  closure, not the 2,500 sticker), `Fusion Reactor` 2x2 410 / 1,400 / radius 4 at 450,
  `AntiMatterReactor` 3x3 1,850 / 3,450 at the same 3,950, and `NuclearReactorMed` 2x2
  280 / 800 / radius 2 which is **free**. Check the group key against its neighbour first:
  on the Rampage the swap took the key 50,490 -> 54,440, which is 180 over the Warbringer's
  54,260, so bill order now prints G15 after G16.

**And check the hull can power what the loadout table asks for.** The Excelsior's nacelles
are E at y20-26 and y35-40 with I only at y27-34, and a fission plant reaches 3.25 cells, so
only the 2x2 origins at y24-25, y35-36 and y37-38 - three per column, six in all - can be
lit. The plan's ten 2x2 engines were impossible; the thrust came from `CombatEngine_2x1`
(44,800 each) in the two single rows still in reach. `shiplayout.py` says
`no free cell within reach for ...` and refuses to write the design, which is the cheap
version of this lesson.

**And check that every gun can actually bear.** The Rampage's four `auto_turets_mk4` are
7,000-range; an `Artillery` ship holds 12,600, so they had never fired a shot in any flight.
Changing the same design to `ShortRange` took it from 2 losses to 2 wins against the Talon
and 2 draws against the stock C9, with no change to research or build. Stance is a combat
knob, not a label.

## 7. After-action report

`tools/aar.py` turns a batch of duel JSONs into the report a design review needs: the
flown ships as the line's research groups, then their matchups. It reads every
`combat-data/duel-*.json`, keeps only the newest run of each tag (a rerun reuses tags,
so a replay would otherwise count twice), scores each flight on the last sample's
`HealthPercent` (+-5% = draw), and prices each design against `designs/LLM-*.design`
with the same `Ladder` `line-groups.py` uses.

It reports the **empire under test**, not a side of the duel: `--race` names that empire
and each flight is scored from its seat, chosen by the hull's own name (`Terran/Fed_*` is
StarFleet, `Klingon/Kling_*` Klingon). Never trust the duel's `Empire` field - it is only
the A/B slot marker, so every log calls side A "The United Federation" and side B
"Cardassia" whatever is flying. A flight between two ships of the empire is scored for
**both** seats, so the line sparring with itself gives each design its own complete record;
`--ours` (default `LLM,LLM-,KL`) only keeps the empire's stock ships (`Klingon_Prototype`,
`Defiant mk1b`) out of its table, and they still show as opponents.

```bash
python3 tools/aar.py --tag fek-,c9-,qeh-,neg-      # the four capitals, Klingon under test
python3 tools/aar.py --race StarFleet --tag lan-   # the Fed line under test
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
group           ships  buy off  buy def  buy sup  new mod new hull  new all dead-end       def sh/hp/pd  supp cv/sup/trp  designs (win-draw-loss)
G10 KVORT           2        0        0        0        0     1600     1600     1600          6K/168K/0                -  LLM-K'vort mk1 [FF] 4W 0D 3L | ...
                                             buys - (every node already on the line)
                                             dead Spaceport:200, Shipyards:400, SmallStations:1000
G10a SENTINEL       1        0     1500        0     1500        0     1500        0        583K/254K/0                -  LLM-D7 Sentinel mk1 [CA] 1W 0D 1L
                                             def  Heavy_Shields:1500>G10b
                                             dead -
```

`designs/*.design` is the line; `designs/e4/` is the separate era-4 survey batch and
is not part of it. Every name in the report carries its `LLM-` prefix.

- **The list is saved at `specs/klingon-line-groups.md`**: `python3
tools/line-groups.py --md > specs/klingon-line-groups.md` writes the same table
(three buys columns, dead-end, designs and records) followed by one `### G...` block
per group with its arrowed buys. It is appended to, not reflowed: a new rung adds one
table row and one block, and nothing above it is renumbered.

- **The key is the design's own closure, not a running total.** Sum the
  cheapest-parent chain of every module tech the design mounts (`chain()` in
  `tech-line.py`; free/secret nodes cost 0). The hull's chain is priced in its own
  column, so a refit of a hull already on the line adds no hull row, and a design
  carrying nothing new still gets a row with 0 and 0.
- **Marginal is "in no earlier group".** `new mod` and `new hull` are what the
  ladder must actually buy to reach that group, and the marginals add up to the
  line total. Quote the marginal, not the key, when asking what a step costs.
- **Labels are permanent.** G0 BARE 0, G0a SHIELD 350, G0b ARMOUR 450, G0c FLAK 520,
  G0d STING 710, G1 SABRE 1,080, G1a TROOP 1,100, G2 TORCH 1,420, G3 K'TINGA 1,520,
  G4 BIRD 1,700, G5 BLAZE 2,970, G6 PURPLE 3,440, G7 MISSILE 4,010,
  G8 PREDATOR 4,200, G8b HARRIER 5,630, G9 BLUE 5,920, G10 KVORT 6,320,
  G10a SENTINEL 8,190, G10b ANVIL 8,350, G10c AEGIS 10,760, G11 HAMMER 11,210,
  G11a HIVE 13,180, G11b WARDEN 16,360, G12 KRON 18,850, G13 BLOODWING 21,310,
  G13a BLOODWING2 25,310, G13b IRONCLAD 25,870, G13c VANGUARD 31,730,
  G14 TALON 43,690, G15 RAMPAGE 50,110, G16 WARBRINGER 54,260.
  A design inserted mid-ladder takes the label of the group it follows plus a letter
  (`G10a`, `G10b`, `G10c`), and nothing above it is renumbered.
- **The one renumber so far.** Three inserts under the Sting (350, 450, 520) pushed it
  from G0b to G0d. Prefixes cannot sort before a letter already in use, so when a
  block is inserted at the *bottom* of a run the label at the end of it moves; say so
  when it happens rather than inventing `G0b2`.
- **Explain each step by its driving nodes and their value**, not by the total:
  name the two or three nodes that are most of the marginal and what they buy per
  point (dps per research point, hp per cell, range, arc).
- **A step can only be cut where no later design needs the node.** Cutting a node a
  later design still mounts does not remove it from the line - it moves it forward
  and raises the next group, which is the one thing this report must not do. So the
  late groups are mostly untouchable node by node, and an intermediate design is the
  honest way to break a big step: it buys part of the next group's marginal on a hull
  already unlocked, and the next group's marginal falls by exactly that amount.

### Reading the table

`group | ships | buy off | buy def | buy sup | new mod | new hull | new all | dead-end | def sh/hp/pd | supp cv/sup/trp | designs (win-draw-loss)`

- **ships** is how many designs the group holds. The header used to be `n`, which
  nobody could read.
- **buy off / def / sup** split the group's module marginal into the three baskets a
  player actually shops in. Each node is filed by the modules it unlocks, weighted
  by footprint (`Ladder.basket()`): a weapon (`Turret`, `MainGun`,
  `MissileLauncher`, `Bomb`, `Drone`) is offence, a shield or armour plate is
  defence, an interceptor (`PD` in the weapon's tags) is defence too, and a hangar,
  troop bay, engine, reactor or sensor is support. A node that unlocks several sorts
  goes to the basket with the most cells, so `FighterTheory` reads as support (a
  12-cell fighter bay) rather than offence (a 2-cell ion cannon). The three add up
  to `new mod`; the hull chain stays in its own column. Current line: offence
  44,100, defence 34,540, support 13,570.
- **`>G13a` after a node is the next group that mounts it** - the buy pays twice.
  A node with no arrow is this group's dead end. That is the column to read when
  deciding where a sub-buy is wasted: the fix is to move a later group's node
  forward, not to drop the module.
- **def sh/hp/pd** is the design's own defensive loadout, summed over the group:
  shield power from every `Shield` module, hit points from every `Armor` module, and
  the count of mounts whose weapon carries the `PD` tag (interceptors). Cells are
  counted, so a 2x2 1KW cell reads 43K, not 11K. It is the number that shows a step is
  a defence step rather than another gun: G0a is `43K/13K/0`, G0c is `0/10K/6`.
- **supp cv/sup/trp** is the support loadout: hangar cells, supply bays
  (`supply_bay`) and troop bays or barracks. `-` means the group has none, which is
  almost every combat rung. G11a HIVE is `124/1/0`; G1a TROOP is `12/0/4`.
- **dead-end** is the part of that group's marginal that no *later* design mounts -
  module or hull (not "sits in a later closure": a prerequisite that no later ship
  carries counts as dead). It is the number to
  check when a step feels too wide - a big dead-end cannot be closed by adding an
  intermediate, because that branch is on the way to nothing. G15's 7,520 (the C9's
  two autoturret nodes) and G16's 19,570 (the Negh'Var's hull chain and ablative
  plate) are exactly this: the last things the line buys.
- **win-draw-loss** is read from every duel log (`tools/aar.py` scoring: last
  sample, within +-5% is a draw), matched on design name; `unflown` means no flight
  is on disk yet. `--no-flights` skips the lookup.

### The intermediates, added 2026-11-30

Seven, one per gap wider than 1,000 points. Each reuses a hull already on the line
and buys nodes a later group needs, so the line total stays 118,291 over 26 groups
(the five in the next table add 12,400 to that; see below).

| design | group | key | new mod | what it buys / leaves |
|---|---|---|---|---|
| `LLM-D12 Sting mk1` | G0d | 710 | 710 | Mk1 photon tube + Mk1 cannons; leaves warp, engines and missiles to G1 |
| `LLM-D7 Harrier mk1` | G8b | 5,630 | 4,920 | Advanced_Torpedos + Mk2 photons; the Bloodwing's step falls to 4,000 |
| `LLM-D7 Sentinel mk1` | G10a | 8,190 | 1,500 | Heavy_Shields; the Anvil's step falls to 2,650 |
| `LLM-D7 Aegis mk1` | G10c | 10,760 | 8,600 | CanopyShields + Armored_Shield; the Ironclad's step falls to 3,600 |
| `LLM-Kron Warden mk1` | G11b | 16,360 | 6,450 | kinetic disruptor + tri-tube + heavy photon; the Kron's step falls to 0 |
| `LLM-Qeh'Ral Vanguard mk1` | G13c | 31,730 | 5,860 | Mk2 heavy photon; the Talon's step falls to 11,960 |

`LLM-SuQ'Jagh Rook mk1` was **cut on 2026-12-01** - the one detour-plus-gilded design,
1,071 build on an 820 dead-end node. The node did not leave the line: `MissileTurret` is
in the Missile Bird's own chain, so the missile rung now pays its own 2,820. That day also
made the two hull-payers complete (K'tinga 814 -> 2,752, eighteen photon tubes; the Ironclad
was already armed) and brought Sentinel and Rampage back to House; `specs/line-variance.md`
section 7.1 has the numbers and the one trim that was refused.

Flown 2026-11-30 against the group before and after, both directions
(`specs/gaps.txt`, tags `gap-`): Rook 1W 1L, Harrier 0W 2D, Sentinel 1W 1L,
Warden 1W 1D, Vanguard 0W 2D, Aegis 0W 2L, Sting 0W 2L.

**Flown again 2026-12-01, after the retune** (`specs/retune.txt`, tags `rt-`, 16 flights,
90 s, both directions, two installs): K'tinga **6W 0L** (was 1W 5L), Sentinel **0W 4L**
(was 1W 1L), Rampage **2W 4L** - Rom-Hveik both ways at 100%, the stock C9 both ways,
the Talon by five points each way. The Sentinel's lean is the one retune that made a ship
worse: on 262 cells the 622 credits of hull points were what fought, so reverting it is
the open question on that rung. A batch's record is not comparable with the older
figures - different opponents, so quote the batch.

Two of them lose to their cheaper neighbour, and that is the finding, not a bug to
paper over: a canopy shield on a 262-cell frigate is not worth 5,500 research
without the guns to go with it (Aegis, to the 8,350 Anvil), and a single-tube
corvette does not out-fight the free B'rel (Sting).

### Defensive increments and support vessels, added 2026-11-30

Five more, after the seven above. Three are defensive steps under the Sting and each
buys a node a later group already needed, so they cost the line nothing; two are
support branches and do add research.

| design | group | key | new mod | what it is |
|---|---|---|---|---|
| `LLM-D12 Buckler mk1` | G0a | 350 | 350 | one 2x2 1KW cell (`Energy_Shielding`), free steel filler, free lasers |
| `LLM-D12 Rampart mk1` | G0b | 450 | 450 | laminate armour (`Advanced Materials`) plus six free fighter shields |
| `LLM-D12 Flak mk1` | G0c | 520 | 520 | six 1x1 `LaserCannon` interceptors (`Point Defense`) |
| `LLM-D10Riskadh Legion mk1` | G1a | 1,100 | 1,100 | troop transport: two assault bays, two marine barracks (`ShipboardAssault`) |
| `LLM-C9 Hive mk1` | G11a | 13,180 | 11,300 | carrier: `crusier_dock` + four `FighterBay` + `OrdnanceSupplyBay` |

Where the nodes came from: `Energy_Shielding` was G10a's first 350, `Advanced
Materials` was G2's 450, `Point Defense` was G11b's 520 - so those three groups fall
by exactly that and the only new research is the troop transport (1,100) and the
carrier (11,300 module + 6,500 hull chain it reaches before the Rampage), which takes
the total from 118,291 to **130,691** (31 groups at the time; 32 after the Fek'Lhr
refit below). A support branch is a dead end by construction; the `dead-end` column now
says which steps those are instead of hiding it.

Flown 2026-11-30 against their neighbours both directions (`specs/support-def.txt`,
tags `def-`, `sup-`): Buckler 2W 0D 0L (it beats the free Ember both ways), Rampart
1W 0D 1L, Flak 0W 1D 1L (draws the Rampart, loses to the Sting's torpedo), Legion
0W 0D 1L (a troop ship, expected), Hive 0W 1D 0L against the 4,780 Hammer - and its
`hangar -/-/4` proves the four bays launch.

### Buys in three baskets, and the one refit that paid, added 2026-12-01

The report now splits a group's module marginal into offence, defence and support, and
marks each node with the next group that mounts it (`Heavy_Shields:1500>G10b`). That
answers the player's question directly: a cheap buy *before* a hull is only wasted if
no later design mounts it. Where one does, the fix is to move that later node forward
on a hull already unlocked, which cuts the later group by exactly its cost.

| design | group | key | new mod | what it buys / leaves |
|---|---|---|---|---|
| `LLM-Fek'Lhr Bloodwing mk2` | G13a | 25,310 | 6,860 | the Mk2 tri-tube bay, forward from the Talon (`Advanced_Torpedos_mk2`); the Talon's step falls 11,960 -> 5,100 |

The Fek'Lhr is the one old hull that paid to keep. Its `Cruisers_2` gate (4,000) was a
dead end with a single ship on it; a second Fek'Lhr carrying the Mk2 tri-tube takes
that dead end to 0 and pulls the node forward 18,380 points. Flown 2026-12-01 against
its neighbours (`specs/bloodwing2.txt`, tag `oldhull-`): **1W 1D 0L** - beats the mk1
and draws the 25,870 Ironclad.

### Carriers: the wing is the upgrade, the dock is not

Tried the same idea on the carrier branch: `LLM-C9 Brood mk1`, the Hive's C9 hull with
the Mk2 heavy photons, crystal armour and a cruiser wing - key 46,030 and *zero* new
research, since every node was already on the line. It lost 0W 0D 4L to the Talon and
the Rampage, and the duel's `Carriers` block says why: the 6x12 `crusier_dock`,
`Shuttlebay_5x9` and `FighterBay` all launched the same `D1 Raptor mk3`, and the wing
dealt 88k of a ~10M hp capital fight while taking 727k. In this build a bigger bay does
not buy a bigger hangar ship; `MaximumHangarShipSize` and `PermittedHangarRoles` are
not what the launch resolves against.

The wing *design* does resolve: the arena's fourth spec column is honoured for
fighter-role craft (`Fang Fighte mk6` launched when named). So a carrier upgrade means
authoring a stronger Klingon wing - a `LLM-D1 Raptor mk4` on the free fighter hull,
fitted with nodes the line already buys - not buying a bigger dock. Until such a wing
exists, carriers are screening support, not combat rungs. The Brood is kept as an
off-line experiment at `specs/wip/` with its flights in `specs/wip/brood*.txt`.

Gaps left, and why they are not split:

| gap | step | the whole step is |
|---|---|---|
| G0 -> G0a | 350 | `Energy_Shielding` |
| G0a -> G0b | 100 | `Advanced Materials` |
| G0b -> G0c | 70 | `Point Defense` |
| G0c -> G0d | 190 | cannons + Mk1 photons |
| G1 -> G2 | 340 | WarpTheory/engines/missiles, four nodes |
| G2 -> G3 | 100 | `WirelessPower` |
| G3 -> G4 | 180 | plasma throwers, three small nodes |
| G5 -> G6 | 470 | `Plasma Vectoring III` |
| G6 -> G7 | 570 | `MissileTurret` + `MRM_mk1` |
| G7 -> G8 | 190 | the D4 hull nodes |
| G9 -> G10 | 400 | `Plasma Vectoring IV` |
| G10a -> G10b | 160 | `frigate_shealds` |
| G12 -> G13 | 4,000 | the Fek'Lhr hull chain (`Cruisers_2`, now reused at G13a) |
| G13 -> G13a | 6,860 | `Advanced_Torpedos_mk2`, moved forward from G14 |
| G13b -> G13c | 5,860 | `HeavyPhotonTorpedo_Mk2` |
| G14 -> G15 | 7,520 | `AutoTurretsMk3` + `AutoTurretsMk4` |
| G15 -> G16 | 19,570 | the Negh'Var hull chain (`dreadnoughts`) + ablative plate |

A rail of one design per node would make the ladder 40 groups long and buy nothing:
these are single techs, and the line already prices them.
