# ship lab

## 2026-12-15 (graphify test: LLM plan nodes for c1 — heading split rejected)

- User said heading split is not enough. Nodes must be graph-ready. LLM decides units and links.
- New tool `mosan/mcp/graphify.js`: reads an LLM JSON plan, checks each excerpt is verbatim in the file, reports coverage, stores nodes, writes pointer stub, keeps backup in `.nodify-backup/<ts>/`.
- Plan file: `mosan/mcp/plans/c1-cordrazine.graph.json`. 32 nodes. Kinds: weapon, defence, race-counts, cheapest-hull-row, dial, theme, ship-record, tool, inventory.
- Each node has concept edge `is_a -> concept:...` and typed edges e.g. `part_of -> concept:cluster:C1`, `placement -> concept:placement:flank`, `uses_tactic -> concept:tactic:ShortRange`.
- Dry-run: 0 problems, coverage 96.8%. Missing text is joins and blank lines only.
- Live run: file node `n_mxofstcz_245889`, 32 nodes, backup `stardrive-ship-lab/.nodify-backup/2026-12-15T08-25-54-024Z/c1-cordrazine.md.orig.bak`. File on disk is now pointer stub, 2739 bytes listed by `ls` (stub text with node list).
- Verify: `graphify.js --verify` ok, 32 nodes, no bad hashes. Mosan test-client ALL PASS.
- Bulk conversion still pending user approval. Scope proposed: `skill/references/**/*.md`, exclude `SKILL.md`.

## 2026-12-15 (nodify test: one resource file to nodes — bulk pending approval)

- **Test done on one file only.** `skill/references/mods/stsa/clusters/c1-cordrazine.md` (3571 bytes, LF) converted with new script `mosan/mcp/nodify.js`: 1 file node (`n_mxoesfjj_dbc3a9`, kind `resource-file`) + 6 section nodes (`resource-section`, headings split on `#`/`##`), `contains` edges file->sections, `in_file` edges back, plus a `file:` edge to the path. Section text is exact file text. Model on nodes: `nodify-script`.
- **Stub proven, then reverted.** File replaced by 684-byte pointer stub (project, file node id, sha256, one line per section, rebuild command). Rebuild from nodes matched the original sha256 (`63a47538...`). `--restore` rebuilt the file and hash matched again. On-disk file is the original again; nodes stay in the hub DB. A second nodify run reported `alreadyNodified` and changed nothing.
- **Store patch.** `mosan/mcp/store.js`: removed the 8000-char slice on node text (sections can be long) and added `meta.edges` support in `insertEdges` (used for `contains`). Syntax OK; Mosan test-client ALL PASS after patch and after test.
- **Open before bulk.** (1) Live test on a file with a section over 8000 chars (dry-run `BOMBER-SCENARIOS.md` first) — storage path is now unbounded but only proven on a 1570-char max section. (2) Check `store_json.js` fallback for the same slice. (3) Add `.nodify-backup/` to shiplab `.gitignore` (backups now at `stardrive-ship-lab/.nodify-backup/2026-12-15T07-57-36-545Z/`). (4) Re-stub fix: after `--restore`, nodify does not re-stub; bulk prep must leave test file as stub if approved. (5) Scope decision: proposed `skill/references/**/*.md` only; `SKILL.md` route file stays a real file; `*.json` data files stay files. Pure no-file form (delete file, nodes only) is a later step — needs SKILL.md/index links changed to node ids.
- **Git state.** Hub: `store.js` patch + new `nodify.js` uncommitted. Shiplab: c1 restored (no net content change); `.nodify-backup/` untracked. Do not commit without Daimos word. No Mosan closeout possible in-session; proposals: none found.

## 2026-12-14 (Mosan database for shiplab users — deferred, come back to this)

- **Plan.** Shiplab gets its own database file, `mosan.db`, in its own git repo. The hub database stays the live one. Sessions run from the hub and write nodes there, tagged by project. Before a shiplab push, copy the shiplab nodes and their links from the hub database into the shiplab database file, checkpoint it, and push that one file. Other people clone shiplab and can build ships from its nodes at once.
- **Open point: automatic database find.** Today the Mosan server opens `~/Code/.mosan` unless `MOSAN_ROOT` is set (`mosan/mcp/store.js:28`). A shiplab user needs the server to find the shiplab database on its own. Fix: if `MOSAN_ROOT` is not set, walk up from the session folder and use the first `.mosan/mosan.db` found; fall back to `~/Code/.mosan`. Keep `MOSAN_ROOT` as the override. A repo config file is not proven for Freebuff, so do not rely on it alone.
- **Also open.** Mosan code inside shiplab: a referenced sub-repo (one exact version, needs `--recurse-submodules` on clone) or a vendored copy. Pick one when this resumes. Git cannot merge two database files, so the copy step is one-way only: hub (live) -> shiplab (published). Send only `mosan.db`, never `-wal`/`-shm`.
- **Note.** A lot of populating work is still ahead before this matters. Nothing was changed tonight.

## 2026-12-13 (STSA: Species8472's first tech crawl — 6 rungs, 36 flights, one bad rung)

- **Why this race.** Species8472 was the only researchable race with no crawl: the 0014 campaign's 17
  races never included it, and its cluster file carried the race dial as unverified. It had 5 hand designs
  from 2026-12-12 and no measured curve.
- **The crawl.** Rungs where the biggest combat hull grows: `S8472_Raider` 34 cells (r0), `S8472_Frigate`
  123 (r380), `S8472_Cruiser2` 260 (r1280), `S8472_Battleship` 776 (r4780), `S8472_Titan` 1827 (r14781),
  plus the end-of-tree second fit at r28350. Patrol/Cruiser/HeavyCruiser/Carrier/Battlecruiser/Dreadnought
  are branches (smaller than the rung already held). 6 designs, `errors: 0`, fill 99-100 %.
- **Result: 4 of 5 transitions pass.** Exchange 0.03 → 0.51 → 5.47 → 77.93; `taken/hp` 0.57 → 0.66 →
  0.14 → 0.00. The one failure is the frigate r380 (`hp share up`): it buys 5 `auto_turets_mk1` and 2
  shields, 44 of 123 cells as plate, and loses 66 % of its hull for a 0.51 exchange. Both Titan rungs read
  `taken 0` — the bench dies inside the 60 s window, so r14781 vs r28350 is not a step (crystal vs ablative
  plate, unpriceable at this n).
- **Race dial now prints** (`race-brief.py --race Species8472 --all-rungs`): `ShipCostMod -0.20`,
  `ModHpModifier +0.20`, `TargetingModifier +0.20`. The cluster file's "unverified" was the tool, not the
  race.
- **The tooling was broken by migration, not by data.** `scripts/stsa/` moved one level deeper than
  `tools/`: `tech-line.py` looked for era-explorer at `stardrive-ship-lab/era-explorer`, `arena-parallel.sh`
  resolved installs at `scripts/stardrives`, `crawl/tech-crawl.py` loaded `race-fill.py`/`aar.py` from its
  own dir and wrote to a nonexistent `specs/layouts`. All fixed; `race-fill.py` also gained the Species8472
  steel (`S8472_SteelArmorSmall`), folder and name word. 36 flights in 5.9 s (6.11/s) after the fix.
- Records: `skill/references/meta/runs/2026-12-13-species8472-crawl.ledger.md`, attempt-index row,
  `records/crawl-ledger-species8472.md`, cluster `c11` updated. Designs live in `crawl/designs/species8472/`
  and `~/Code/STSA-Ship/designs/s8472/`.
- **Next, one knob:** rebuild r380 with an armour floor in `fit()` (reserve plate before mounts when the
  rung's hull grows >2x), re-fly its 6 flights.

## 2026-12-07 (health margin + comparison: B1r and three defender pools)

- **(a) Health margin bought.** `FB B1r Flagship` = `FB B1q Flagship` + **89 `Crystal Armor Small`** in the
  empty O cells (+676k hp, +445 production, cost 4,524 -> 4,969) and `ShipCategory` set to **Kamikaze** so
  the hull holds the line through damage instead of breaking off at the 0.85 Unclassified health threshold.
  The 570 `Internal Bulkhead` on I/IO are unchanged; the 89 O cells were the only empty cells left. Sort
  unchanged (same guns, range, defence class: 3 screen / 3 centre / 2 left / 2 right) and the pace gate still
  clears (10.94M thrust, same as B1q, over the 10,000 m/s gate). `sustain_fit` + `fill_free` produce it
  reproducibly in `build_human_billet.py`; 40 prior designs rebuild byte-identical.
- **(a) Result: the retreat is gone, the dying is not.** Against the stock billet pool B1r keeps 9-10/10
  (median 10) and 10/10 kills in all 3 seeds (vs B1q's 10/10 in 7 seeds - no regression, slightly better
  hp 9.64 vs 8.8). Against G3 generalists B1r keeps 8-9/10 with 10/10 kills but the flagship still dies in
  2 of 3 seeds (t=307 and t=610, hp 0.54 and 0.37) - Kamikaze stopped the 0.85 retreat but the G3 pool is
  tougher than the bulkheads+armour can absorb. Against G4 generalists the flagship dies in all 3 seeds
  (t=481, 708, 722, hp 0.43-0.58).
- **(b) Comparison: three defender pools, same sustained ten.** Same escort (B2t x2, B3y x3, B4w x4, B1r)
  against three different defenders:
  - **Stock billets (FB B1/B2/B3/B4):** 9-10/10 kept, 10/10 kills, 0-1 hulls lost, median hp 9.64.
  - **G3 generalist (10 x FB G3):** 8-9/10 kept, 10/10 kills, 1-2 hulls lost, median hp 7.66.
  - **G4 generalist (10 x FB G4):** 3-7/10 kept, 4-10 kills, 3-7 hulls lost, median hp 3.66.
  The G4 pool is the hard test: filled internal cells (bulkheads) and 198 armour cells make it far more
  durable, and the sustained line's 24/s production cannot out-trade it. The line is solid against stock and
  G3; G4 is where it breaks.
- **Conclusion: core solid for stock/G3, not for G4.** The sustained line (B2t/B3y/B4w/B1r) clears every
  stock and G3 defender it meets, keeps 8-10/10, and never runs dry (magazines end full, state
  `AwaitingOrders`). Against G4 generalists it loses 3-7 hulls and kills drop to 4-10. The next lever is
  either (i) more production on the batteries/flagship to out-trade G4, or (ii) the E1 pincer code change
  (deferred) so the wings can flank instead of tanking. The 3-seed rows above should be upgraded to 7 seeds
  before quoting them.
- Arms registered: `fb_evolve2`, `fb_evolve2bil`, `fb_evolve2g4` added to `fleet_view.py`; page rebuilt
  at 108 flights (7.86 MB).

## 2026-12-07 (sustained line: the magazine was the missing kills - 70/70 killed, 0 lost)

- **What the flank line left on the table, per hull.** Reading `fb_flankline`'s 7 logs at 900 s: both
  `B2q` batteries sit at **4 of 7,624 rounds in `Resupply` from t~240** (every seed), the flagship is at
  30-10,604 of 13,358 (Resupply in seed 777), the wings 1-3 of 52, the screens 5,000-7,900 of 8,356. So
  660 s of every flight were fought by three screens: the fleet won the exchange and could not finish.
- **The rule, not the geometry.** `InsufficientOrdnanceProduction` is
  `(OrdnanceMax - cur) / OrdAddedPerSecond > 75` s in combat (`ShipResupply.cs:239-256`, reached from
  `ResupplyNeededLowOrdnance` = `OrdnanceLow() && HighKineticToEnergyRatio() && ...`), so a magazine
  larger than 75 s of the hull's own production leaves the line whatever is left in it.
- **Built `FB B2t Battery` and `FB B1q Flagship`** with a new `sustain_fit` in `build_human_billet.py`:
  strip every locker, add `LargeFabricator` (8 rounds/s, 250 capacity, 4x4, 120), one reactor for their
  200 draw, then top the magazine back up to the 75 s limit. B2t = B2q - 66 lockers + 4 fabricators
  (32/s) -> magazine 1,838, 4,280. B1q = B1p - 101 lockers + 3 fabricators (24/s) -> magazine 978, plus
  **570 `Internal Bulkhead`** in the freed cells (4 mass, 900 hp, 0.5): stripping lockers leaves an empty
  cell that is not a slot, and the flagship is the hull that takes the HVTurret fire. No gun changed, so
  every standoff is identical (screen 9,450, wing 10,800, flagship 11,250, battery 13,500) and the sort
  still reads 3 screen / 3 centre / 2 left / 2 right; the 40 prior designs rebuild byte-identical.
- **`fb_evolve1` (7 seeds, 900 s): 70 of 70 killed in every seed, 10 of 10 kept, 0 to replace.** Magazine
  ends **full** on both hull types (1,838/1,838 and 978/978, state `AwaitingOrders`), against
  `fb_flankline`'s 62 kills (median 9, 6-10) and `fb_evo3`'s 66 with 2 hulls lost (10,648). Fleet cost
  32,306 against 30,699.
- **The price is exposure, not losses.** Our module deaths rise **124 -> 459** (screen 84 -> 233,
  flagship 22 -> 195, wings 18 -> 31) and enemy modules lost 5,138 -> 5,641: the fleet now stays in and
  finishes. The flagship ends 0.85-1.00 hull, touches its 0.85 health threshold in seeds 1111 and 9 and
  reads `Resupply` in 1111 - the bulkheads held it, but that margin is the next thing to buy.
- **The wings were left alone deliberately.** Their 52 rounds are 4 x `RocketLauncher` (3 = 12), 2 x
  `VulcanCannon` (2 = 4) and 2 x `FlakAA Cannon` (18 = 36): 36 of them are point defence, and dry PD means
  it intercepted. More rockets there would cost the fleet its only missile screen for a little damage.
- Arms registered in `fleet_view.py`, page rebuilt at 99 flights. Skill row F79.

## 2026-12-07 (flank line: short screen, long centre, support wings - 70/70 kept)

- **Built the line the sort can hold.** `FB B3y Screen` (6 x `DualMassDriver_2x5` 10,500 m in the
  BigCannon 3x8 recess, 532 armour cells, 5,282) and `FB B4w Support` (B4p + 4 x `RocketLauncher`
  12,000 m 1x1 + 2 x `FlakAA Cannon` 4,000 m, 30 armour, 844). `MassDriver` had to join
  `FRONT_KEEP` or `plate_front` carves the new bow guns. The 12,000 m rocket is the only missile
  that stays under the fleet mean; the 13,000 m `MissileLauncher1x3` is what sorted the wings Centre
  in `fb_sortA`.
- **Arm `fb_flankline`** (7 seeds, 900 s): 2 x `B2q` + 3 x `B3y` + 4 x `B4w` + `B1p` **last**.
  Sort reads **3 screen / 3 centre / 2 left / 2 right**; range mean **12,200 m** (wing 12,000 is
  200 m under it). Artillery standoffs: screen 9,450, wing 10,800, flagship 11,250, battery 13,500.
- **Result: kept 10/10 in all 7 seeds, 0 to replace** - the first role fleet with no losses. Kills
  62/70 (median 9, range 6-10); first damage screen 18 s, wing 20-54 s, flagship 19-28 s, every hull
  ends 0.92-1.00 hp. `fb_evo3`: 66 kills, 68 kept, 10,648 to replace. `fb_gen3fleet`: 70 kills, 68
  kept, 6,080. `fb_sortA`: 56 kills, 67 kept, 6,848.
- **The win is damage taken, not damage dealt, and it is not the point defence.** The blackbox log carries
  `MODULEDIED ... weapon=<type>` per hit, so the 7 seeds can be audited per hull: our module deaths fall
  **899 -> 124 (-86 %)** and the fall sits on the hulls that carry **no** `FlakAA` - screen 556 -> 84,
  batteries 211 -> 0, flagship 103 -> 22 - while the four PD wings go 29 -> 18. Enemy module kills only fall
  13,556 -> 11,229 and kills 66 -> 62, so the line did the same damage and took a sixth of it. `FlakAA` is
  `Tag_PD`+`TruePD` (`game/Content/Weapons/Point defence/FlakAA Cannon.xml:6-7`), 4,000 m, 20 damage - a
  `TruePD` gun cannot target a ship at all (`Weapon.cs:555`), so a 4 km bubble on four hulls cannot explain
  a 775-module difference on the other six. Fleet hits by enemy gun class: `HVTurret_3x3` 270 -> 58,
  `LRM3` 629 -> 66.
- **Why the kills stop:** both `B2q` end in `Resupply` with ordnance 0 in every seed and the wings
  reach 0.01-0.04 (32 rocket rounds), so one enemy survives in 5 seeds. This is the known battery
  magazine/retreat rule, not the sort.
- **Command tie:** the command ship is the largest `SurfaceArea` hull that can take orders, ties by
  fleet list order (reverse scan, strict `>`); B1p and B3y are both 1,378 cells, so with B1p first a
  screen commands and reads Centre (2/4/2/2). B1p last is required for 3/3/2/2.
- **Mechanism, and what is not separable:** `fb_evo3` reads 2 screen / 4 centre / 2 / 2 because B1p is first
  in its list, so a 1,378-cell `B3v` commands and takes the centre slot; the line reads 3/3/2/2. In `fb_evo3`
  the fleet collapses onto the planet (t=480: our hulls 1.1-4.5 km, batteries dragged to 5.3-7.8 km where
  `HVTurret_3x3` takes 80 modules off them in seed 3333); in `fb_flankline` it holds 4.7-9.5 km and the
  batteries are never hit in any seed. Three things changed at once (screen gun, wing kit, command order),
  and this data cannot price them apart - the ablation that would is one flight of the same ten with the two
  `FlakAA` off the wing.
- **`fb_flanklineF`** = same ten + `orders=9450` (the screen's 0.9 x 10,500 standoff): medians
  identical, seed 1111 8 kills against 6. The order leash is the only fleet-level range knob in the
  harness and is neutral; it is not a focus-fire point.
- Fleet cost 30,699 (evo3 30,441). Arms registered in `fleet_view.py`; page rebuilt at 92 flights.
  Skill row F78.

## 2026-12-07 (sort pass: moving the wings out of Left/Right costs ten kills)

- **The four `B4p` wings are the fleet's only Left/Right hulls**, and the rule is narrow:
  `Fleet.SortIntoFlanks` (`Fleet.cs:397-437`) tests role -> Rear, command ship -> Centre, carrier ->
  Left/Right, then `ScreenShip` (`ArmorMax + ShieldMax >= fleet mean`) -> Screen and `LongRange`
  (`WeaponsMaxRange >= mean`) -> Centre; only a hull failing **both** falls to Left/Right. The wings
  carry ~228,000 defence against a mean near 1.5M and 7,000 m against a 9,450 m range mean, so every
  flight reads `B4p Flanker=right/Artillery`.
- **The sort is designable**: one 13,000 m `MissileLauncher1x3` (1x3, cost 14, mass 25) per wing lifts
  the max range over the mean, and `FB B4u Flanker` reads `center/Artillery` in all 7 seeds.
- **And it loses**: `fb_sortA` 56/70 kills, 67 kept, 6,848 to replace (fleet 30,497) against `fb_evo3`'s
  66, 68 and 10,648 (30,441). `fb_sortB` (same + 2x2 warp, gate-cleared) is 46 kills, 64 kept, 14,217.
- **Cause: the sort key is the standoff.** `LongRange` tests `WeaponsMaxRange` and `Artillery` holds at
  `WeaponsMaxRange * 0.9` (`Ship.cs:1166`), so the wing that sorts Centre also stops at 11,700 m and its
  7,000 m photons never fire; in 777 two wings die (1,524) where the baseline loses none. The mean is
  `(12,500 + 2x15,000 + 3x8,000 + 4x7,000)/10 = 9,450`, so there is no design-only escape: clearing it
  needs a longer gun, and the longer gun is the standoff.
- **G3's no-flank property is not transferable** - ten identical hulls have no mean to fall under. The
  role fleet cannot copy it without becoming the generalist.
- Designs added, reproducible from `build_human_billet.py`: `FB B4u Flanker` (762), `FB B4v Flanker`
  (767); all 33 prior FB designs verified byte-identical after the rebuild. Arms `fb_sortA`, `fb_sortB`.
- Skill row F76 plus a §11 sort subsection.

## 2026-12-06 (second evolution pass: the losses are retreats, and the generalist wins at 7 seeds)

- **The loss is a retreat, not a defeat.** Per-hull read of `fb_evo3`: the only hull lost in seed 777 leaves
  the line at ~87 s and dies at **t=142 s in `state=Resupply`**, 9,017 m out, 0.63 hull, **8,272 of 8,410
  rounds still aboard**. Cause: `ShipResupply.Resupply()` tests health **before** ordnance -
  `InternalSlotsHealthPercent < DamageThreshold(category)` = 0.85 for an Unclassified design
  (`ShipResupply.cs:153-161`) - and with no supply source the hull flies to a planet and never returns.
- **The last enemy is a retreat too.** In seed 12345 the survivor is an `FB B2 Battery` that left at **t=151
  with health 1.0**, sat at 92 km, returned at t≈571 and left again: it ran out of ammo and nothing can
  chase it. Five of our ten are in `Resupply` from t=150 in that seed, three of them screens carrying
  6,248-8,271 rounds.
- **`ShipCategory` is a `.design` header field and the retreat knob** (`ShipDesign_WriterParser.cs:205`,
  `ShipResupply.cs:77-95`): Reckless 0.75, Kamikaze 0.50. At 7 seeds: Unclassified 66 kills / 10,648 to
  replace; Reckless 57 / 9,296; Kamikaze 63 / **16,801**. Both lose. The 3-seed trio read Kamikaze as
  perfect (10/10/10 kept, 0 replace) and the extra four seeds reversed it - the clearest seed-arithmetic
  warning in the file.
- **A self-manufacturing battery is a trap.** `InsufficientOrdnanceProduction` needs
  `(OrdnanceMax-cur)/OrdAddedPerSecond <= 75`, so three `LargeFabricator` (8/s, 4x4, 120) support 1,800
  rounds. `FB B2s` (6,948 -> 1,718 rounds, 24/s) keeps the batteries in the line and reaches 30/30 kills in
  the trio - but the 50 lockers it removes are 105,000 hp of internal slots, and it loses a hull every seed.
  The magazine **is** the battery's structure (F50).
- **At equal production over 7 seeds the one-design generalist wins both columns**: `FB G3` x10 keeps 68/70,
  kills **70/70**, replaces **6,080**; the best role fleet (`fb_evo3`) keeps 68, kills 66, replaces 10,648.
  Own+replace: G3 36,480, evo8 39,737, evo3 41,089, evo9 42,434, evo5 47,242. The previous pass's 3-seed
  "12 % cheaper to replace" was seed selection.
- **Closing G3's empty cells is a loss**: `FB G4` (259 `Internal Bulkhead` + 19 plate, 3,264, +7.4 %) gives
  67/70 kept and 9,794 to replace. `Internal Bulkhead` is the cheapest hp in the game (0.5 for 900) and it
  still lost - at 1,378 cells the Dreadnought's problem is not slot count.
- **The fleet to field is `FB G3` x10** (30,400). Role specialisation at that price is a losing branch, not
  a tuning problem.
- Designs added, all reproducible from `build_human_billet.py` (33 FB designs verified byte-identical after
  a rebuild): `FB B2s Battery`, `FB G4 Generalist`, header-only copies `FB B1pK/B2qK/B3vK/B4pK/B2sK`
  (Kamikaze) and `FB B1pR/B2qR/B3vR/B4pR` (Reckless). Arms `fb_evo5`..`fb_evo9`; page 64 flights / 4.8 MB
  / 13 s.
- Skill rows F71-F75; **F70 closed as answered** (the stock `Supply Shuttle` carries ~200 ordnance on a 60 s
  timer against a 37 rounds/s burn, and external supply cannot repair); F66 superseded by F74.

## 2026-12-06 (evolution pass: the screen's gun is what the fleet lost, and the batteries leave the line at t=150 s)

- **The stored `fb_optfleet` log, read per hull instead of per fleet**, says the fleet lost exactly one
  hull a seed and it was always a screen: first hit at 18 s, dead at 134-167 s, in 2 of 3 seeds. Every
  other hull was barely scratched (next first-damage at 51 s) and the fleet stopped killing after 616 s
  with 3 defenders alive.
- **Cause 1 - the anvil's gun.** `FB B3w` carries 6 x `PlasmaThrower` (1,000 m), so `Artillery` held it
  at 900 m: it walked through the enemy line alone while the centre held 13,500 m. `FB B3v` is the same
  567-cell plate at the same 5,324 with the 8,000 m `HVTurret_3x3` battery, holding 7,200 m - 6.3 km in
  front of the centre, on the fleet's line.
- **Cause 2 - the batteries' state.** Both `B2p` hulls go `Resupply` at **t=150.0 s with 468-618 of
  6,948 rounds left**, are still `Resupply` at t=900, and end at 18 rounds; `FB B2q` (+676 rounds, 7,624,
  `add_magazine()` fills every free internal cell) leaves at 137/173 s and ends at 4. A ~37 rounds/s burn
  makes 6,948 a ~190 s magazine in a 900 s fight. **The +676 is not the fix** - the exit is not keyed to an
  empty magazine, so the next lever is a supply hull (F70), not a locker.
- **Cause 3 - the wall's plate is load-bearing.** Cutting the screen to 458 armour cells (280-cell strip
  budget + the 212-cell bow band, `FB B3x`, 4,329) to buy a third battery is a loss: `fb_evo4` kills
  10/7/5 and costs 12,054 to replace, and loses the **flagship** in seed 12345.
- **Result at equal production** (3 seeds, same ten loose billets, `defendloose=1`, 900 s):

  | arm | ten hulls | cost | kept | killed | end hp | production to replace |
  |---|---|---|---|---|---|---|
  | `fb_optfleet` | B1p, 2 B2p, 3 B3w, 4 B4p | 30,397 | 9/10/9 | 7/10/9 | 8.76 | 10,648 |
  | `fb_gen3fleet` | 10 x G3 | 30,400 | 8/10/10 | 10/10/10 | 8.70 | 6,080 |
  | `fb_evo1` | as opt, B3v | 30,397 | 8/10/10 | 8/10/5 | 8.75 | 1,496 |
  | `fb_evo2` | 3 B2p, 3 B3x, 3 B4p | 30,394 | 9/10/8 | 7/9/6 | 8.55 | 9,406 |
  | `fb_evo3` | 1 B1p, 2 B2q, 3 B3v, 4 B4p | 30,441 | 10/9/10 | 10/10/9 | 9.36 | 5,324 |
  | `fb_evo4` | 3 B2q, 3 B3x, 3 B4p | 30,460 | 10/9/8 | 10/7/5 | 8.56 | 12,054 |

- **Verdict**: `fb_evo3` is the fleet. It clears 29 of 30 enemies (the generalist clears 30 of 30), is
  **12 % cheaper to replace** (5,324 against 6,080) and ends **0.66 hull-health higher** (9.36 against
  8.70). The one open kill is one `FB B2 Battery` in seed 12345 - the seed where both batteries finish at
  4 rounds, i.e. the magazine question. 3 seeds is a signal, not a rule.
- **The brawler screen was the fleet's engagement mechanism by accident**: holding the anvil at 7,200 m
  stops the enemy's 8,000/7,000 m hulls from ever closing, which is why evo1 loses 4 kills in seed 12345
  while saving 9,152 production of screens. Survival bought, engagement sold (F67).
- **Instrument**: `billet_report.py` now prints `lost` and `replace` per seed from the per-hull
  `escorts` stream, priced with `Design.cost()`; `attackFleetSamples` empties when the fleet object
  disbands and **cannot** carry a loss count (this is what made `flank_losses.py` read 100 % losses on
  these arms - don't quote it for fleet arms without checking `escortsEnd`).
- Page arms `fb_evo1`..`fb_evo4`: 29 flights / 11 arms, 2.31 MB, 7.8 s. Skill rows F66-F69, issue E9,
  open F70.

## 2026-12-06 (production cost is a module sum, and at equal price the generalist still wins)

- **`GetCost` is `BaseCost * ProductionPace`, and `BaseCost` is a plain sum of module `Cost`** over
  the design's slots (`ShipDesign_Stats.cs:81-112, 211-224`) - layout, hp and mass never enter, so a
  fleet's price is read straight off the `.design` files with no build and no flight.
- **The F64 pair was not price-matched**: the fleet-optimised ten costs **30,397** (B1p 3,972 +
  2 x B2p 3,730 + 3 x B3w 5,324 + 4 x B4p 748), ten `FB G2 Generalist` **41,610** (4,161 a hull) -
  37 % dearer, and G2 is the arm that was winning every kill column.
- **Priced down to 3,040 a hull** (`build_g1(..., cost_target=3040)`, `trim_cost()` in
  `build_human_billet.py`): the trim drops the worst value first - a `Fighter Shield` is 8 production
  for 200 hp, an armour cell 5 for 7,600 - so all 137 shields (1,096) and 5 armour cells (25) go and
  `FB G3 Generalist` is **30,400 for ten** (+0.01 % on the fleet's 30,397). It keeps 164 armour cells
  and the 9.60M pace warp, and fills 953 of 1,378 cells.
- **Measured** (`fb_gen3fleet`, 3 seeds 3333/777/12345, 900 s, 60 km, `owner=ai`, `defendloose=1`,
  the same ten loose billets as the target): **kept 8/10/10, killed 10/10/10, enemy left 0/0/0**, hp
  7.6/9.1/8.7 (median 8.70). Nothing moved: the fleet-optimised ten still keeps 9/10/9 and kills
  7/10/9 against the same defenders, so price was not what the roles were losing on.
- **Price parity is not strength parity**: G3 carries 12.46M armour against the fleet's 15.15M and
  reads 339,557 strength against 296,480, because the four glass `B4p` drag the fleet's strength down
  (F64) and shields are exactly what a priced generalist gives up. The kill column is the same at
  both ends of that bracket.
- Page arm `fb_gen3fleet` (17 flights / 7 arms, 1.47 MB, ~6 s); skill row F65.

## 2026-12-06 (role-built hulls vs one design, same loose target: the fleet pays, the roles do not)

- **Three arms, 3 seeds, the same ten loose billets (323,090 by ship sum) as the target**: the
  compliant fleet-optimised ten (`fb_optfleet`), ten copies of one generalist (`fb_genfleet`), and
  the optimised ten flying loose (`fb_optloseloose`). `owner=ai`, 60 km, 900 s, `defendloose=1`.
- **The fleet-optimised ten: kept 9/10/9, killed 7/10/9, 0-3 defenders alive at the end, cleared in
  1 of 3 seeds.** The generalist ten: kept 9/9/10, **killed 10/10/10 and cleared in 447/469/659 s**.
  Same hulls kept, so the role split (2 screen / 4 centre / 2 left / 2 right) buys no survival and
  costs kills - the one-design fleet finishes the target every seed and the role fleet does not.
- **The fleet itself is worth more than the roles**: the same optimised hulls with no fleet keep
  7/8/8 and kill 5/7/7, never clear, and lose the flagship in 3 of 3 seeds. F54's 5.0-against-2.7
  keeps holding on the compliant hulls; its one-design win (8.0/8.7) is now a clean sweep.
- **Strength cannot be matched exactly, and the row says so**: `strength` sums module HP, so the
  generalist (169 armour cells, 9.60M pace thrust) reads 345,078 against the fleet's 296,480 while
  carrying 13.50M armour against 15.15M. Equal strength and equal defence cannot both hold on one
  design because four glass `B4p` drag the fleet's strength down.
- **A one-design fleet can be stamped `ShortRange` by `SetAIDefaultTactics`** (`Fleet.cs:591-606`)
  when identical hulls fail the `>=` mean-speed test (the first 2x2-warp build did); this build reads
  `Artillery` in every sample. Always read `combat` back before quoting a one-design arm's range.
- New design on disk: `FB G2 Generalist` (`build_g1(169, name="FB G2 Generalist", pace=True)`);
  `FB G1 Generalist` is left as the heavier 198-cell build. Page arms `fb_optfleet`, `fb_genfleet`,
  `fb_optloseloose` registered; skill row F64.

## 2026-12-06 (the flanks stopped arriving in front of the screen: the capitals failed the fleet's warp gate)

- **The code's rule is the rule: `CanTakeFleetMoveOrders` requires `MaxFTLSpeed >= 10_000`**
  (`Ship.cs:306-312`), and `UpdateSpeedLimit` builds the fleet's FTL cap only from hulls that pass
  it. The billets read 1,500 / 1,650 / 1,500 against the wings' 18,627, so the screens were never in
  the cap and the wings arrived 40 km ahead of them.
- **Live speed is `WarpThrust / mass * 35 * P.FTLModifier`, 0.5 in a system** - ~571 thrust per tonne:
  8.5M on B1's 14,850 t, 10.5M on B3's 18,450 t, against the 56,000 the billets carried.
- **Built to comply** (`build_human_billet.py`, `warp_pace_fit`): `FB B1p Flagship` 24,545,
  `FB B2p Battery` 10,872, `FB B3w Screen` 19,224, `FB B4p` 18,898 - all in the cap, sort unchanged
  2 screen / 4 centre / 2 left / 2 right, `warpRange` unlimited. The originals stay on disk.
- **Measured** (`fb_pace60`, 3 seeds, 60 km, `owner=ai`): all ten cross at 10,809-10,993 m/s, body
  9.0 km wide at t=5, and at t=8 the two screens are the closest hulls (9.4 / 10.1 km against the
  wings' 11.6-12.0). Cost: STL 24.3 against 25.1 on B1p, 18.8 against 19.2 on B2p; 465 power on the
  Dreadnoughts.
- **The gate is untouched; the cap still had to be applied.** A patch that put sub-10 km hulls into
  the cap was reverted - that changed the rule instead of the ships. What remains is a per-step
  `UpdateSpeedLimit` in `Fleet.Update` (`InFormationMove`): the same compliant fleet without it
  (`fb_pace60b`) still splits, B1p 21,701 and B3w 19,284 against the screens' 10,914, because
  `GetFormationSpeedFor` doubles a cap last set in `MoveTo`. With it (`fb_pace60c`) all ten run at
  10,809-10,993. Skill row F63.
- **The visualizer lives in the skill now**: `skills/fleet-design/scripts/fleet_view.py`, reading the
  lab's data by default (`--data`/`FLEET_LAB_DATA` to point elsewhere). It opened on arm 0 and pooled
  57 flights from three eras, so a change could not be read; it now opens on the newest flight and
  shows a live `At this second` block (ours alive, enemies alive, killed so far, hp) and a
  `What each arm did` table per arm with the seed spread.
- **The page builds current-fleet flights only** (`WARP_FIX = "2026-12-06 03:17"`, the first
  compliant-hull flight): five flights, three arms, 0.63 MB, 2.4 s to build, against 57 flights /
  4.42 MB / ~15 s before. The pre-fix logs stay in `data/` and their arms stay in `ARMS` as corpus for
  the neural-net work; the builder skips them on the log's mtime *before* parsing, so they are never
  rendered and the page has no date picker at all. Published (`fleet.html`, site repo `3bc0bcb` +
  the follow-up that dropped the old data).
- **The pace probes are registered, not shown**: `fb_warppace`, `fb_warppace2` (player order, 3 seeds)
  and `fb_warpai` (1 seed), `fb_warpai2` (3 seeds) - all ten old hulls, 60 km, 03:04-03:11. The first
  of each pair splits (B1 flagship ~47,000 m/s at t=8 against 5-9 km/s for the rest); the `…2` runs
  hold the whole body at one pace (4,743 player, 8,840 AI). Neither pace clears the 10 km/s gate.
- **The page carries the pace arms** (`fleet_view.py` ARMS: `fb_pace60`, `fb_pace60b`,
  `fb_pace60c`, labels "Pace: ..."), the only flights it builds. It also settles the
  contact question below: the pace arms do fight to 900 s - 7-8 of 10 kept and 30-36 of 36
  defenders killed at 3 seeds. What vanishes at contact is the AI fleet's *membership*, so
  `attackFleetSamples` stops carrying ships and the flank labels go with it; `escorts`
  (`alive`) and `defenderSamples` still give kept and kills.
- Still open: B1p drops out of warp at t=8 (22.9 km, Sublight) while the screens land, so the
  flagship is the straggler now; a fixed-pace comparison against the stock control is not flown.

## 2026-12-06 (the stance enum has no `Broadside`; `BroadsideLeft` is the flank signal)

- **`DefaultCombatState=Broadside` is not a stance.** The enum is `Artillery`, `BroadsideLeft`,
  `BroadsideRight`, `OrbitLeft`, `OrbitRight`, `AttackRuns`, `HoldPosition`, `Evade`, `AssaultShip`,
  `OrbitalDefense`, `ShortRange`, `GuardMode`, `None` (`Ship_Game/AI/ShipAI/CombatState.cs:10-40`).
  An unknown name flies as `Artillery` with no warning: the first `FB B4b Flanker` came back
  bit-identical to its own baseline (kept 7/6/5, kills 7/5/3, hp 6.3/5.1/4.1 in both) with every
  sample reading `combat=Artillery`.
- **A broadside holds `WeaponsAvgRange x 0.9`, not max range** (`Ship.cs:1157-1172`; the enum's own
  docstring is wrong). On the B4's guns that is 4,590 m - between the plasma screen's 900 m and the
  centre's 11,250-13,500 m, the pincer's middle band.
- **Measured (3 seeds, 900 s, same pool as `fb_wingarty`):** `BroadsideLeft` **kept 7/7/5
  (median 7.0), killed 7/9/2 (median 7), hp 6.22** against the `Artillery` baseline's 7/6/5, 7/5/3,
  5.05; `BroadsideRight` is the baseline (7/6/5, 7/5/2, 5.12). Stance read back 100 %
  (`BroadsideLeft` in 1,090 + 1,071 + 1,354 samples).
- **The flanks' losses did not move:** left is wiped 6 of 6 in all three arms, right loses 3 of 6.
  The stance is not what costs the flank its hulls, and the whole difference is one seed (777).
- New designs `FB B4b Flanker` (`BroadsideLeft`) and `FB B4c Flanker` (`BroadsideRight`) in
  `build_human_billet.py`; arms `fb_broadside` / `fb_broadside_r`. Skill rows F61/F62, F36 closed
  as measured, 82 % unchanged.

## 2026-12-05 (warp: the screen sits on a 3,000 m/s floor, and cutting the wing's plants kills its power)

- **`MaxFTLSpeed = WarpThrust / mass x 35`, floored at `Ship.LightSpeedConstant` = 3,000 m/s.**
  Capitals read exactly 3,000 however much thrust they carry: `FB B3p` (341,600 thrust) and `FB B3q`
  (741,000, a 2x2 warp added) both read 3,000 and both exit at 52 km. The battleship reads 3,300; the
  LightCruiser wing with three 422,400-thrust `Main Engineering` reads **21,496** and covers 49 km to
  the well edge while the screens cover 8 km.
- **Arms flown to attack it (all seed 3333, same enemy as `fb_wingarty`):** `fb_warpfit` B3q 2x2 warp
  on the screen -> no change at all; `fb_warp3` B4r (`HVTurret_3x3` 8,000 m + 145 armour) -> 8 km at
  t=12, FTL 21,496; `fb_warp4` B4s (all 3 plants -> reactors) -> `cmd=False thrust=0 stl=0`, dark hull;
  `fb_warp5` B4t (1 plant kept) -> `cmd=True` but `thrust=0 stl=0`, FTL 6,854. `Main Engineering` is
  both the warp thrust and the power coverage (`PowerRadius` 9 vs a reactor's 1).
- **First-shot timing:** no hull is in `Warp` when the first shot is fired. t=13-15 s, `fb_wingarty`
  2 wings and `fb_warp3` 3 wings fire at 8 km while every other hull is at 44-48 km in
  `FormationMoveTo`; the screens take their first damage at t=62-89 s. The orphaning is spatial, not
  a warp overlap.
- **Weapon ranges in the fleet:** B1 12,500, B2 15,000 x2 (centre), wings 7,000 (`B4q`) or 8,000
  (`B4r`/`B4t`), screen 1,000 (`PlasmaThrower`). The wing stays on Left/Right as long as its range is
  under the non-screen mean (~10,600 at 8,000 m guns), so 8,000 is free and 9,400 is the ceiling.
- Open: a conduit pass (`power_map` + `command_power`'s BFS) to keep the hull lit with reactors, or a
  Battleship-hull wing (3,300 m/s, ~1.5 s spread). Nothing committed.

## 2026-12-05 (no GuardMode on any flanker, and the GuardMode enemy was worth 2 hulls)

- **All 18,278 attacker samples in `fb_flankq`/`fb_wingarty` read `Artillery`.** The `GuardMode` rows
  in the earlier arms were the **enemy** `FB B4 Flanker` that every `defend=` list still carried - a
  parked enemy, which is not a fair enemy. Enemy pool is now `FB B4p` (7,000 m, `Artillery`).
- **On identical fleets** (`fb_wingarty` vs `fb_flankq`, only the four defender `B4` -> `B4p`):
  **kept 6/6/5 (6.0) against 8/7/9 (8.0)**, **killed 7/5/3 (5.0) against 8/7/6 (7.0)**. The parked
  enemy hulls were worth 2.0 kept and 2.0 kills, so F55-F58 are numbers against a handicapped pool;
  `fb_wingarty` is the arm to quote.
- **Damage per hull** in the corrected arm: screen 0.15, left 0.19, right 0.01, centre 0.07 - the
  screen now nearly carries its share instead of 0.12 vs left 0.24.
- `FB B4 Flanker` (GuardMode, 8,000 m) stays on disk only so arms before `fb_wingarty` reproduce;
  no active spec may list it. Flank stances in use: `Artillery` on `B4p`/`B4q`.
- Kill counts still spread 3-9 across 3 seeds, so only `kept` is quotable at this seed count.

## 2026-12-05 (arrival order decides who screens: the wings land first)

- **The wings are the front line because they warp first, not because of the sort.** At t=10 s on a
  60 km approach the four wingers are at **7.9 km** from the planet while the screens are at **49 km**
  and the centre at **52 km**. Both fleet moves (`GatherAtAO` = `MoveOrder.Regular`,
  `CombatMoveToAO` = `MoveOrder.Aggressive`, `Fleet.cs:2274-2279`) go through `ShipGroup.MoveTo`
  (`ShipGroup.cs:424`), which orders ships individually, and warp is `WarpThrust / mass` - so a
  310-cell LightCruiser out-jumps a 7,400 t Dreadnought by ~40 km.
- **A wing that loses its guns stops.** With no active weapons `DesiredCombatRange` becomes
  `UnarmedRange` = 10,000 m (`Ship.cs:1166`) and with no target `Artillery.ExecuteAttack` returns
  `Error`: measured `desired=10,000`, target `-`, hp 0.47 on a `B4p` at t=60 s, then dead in the ring.
- **`FB B4q Flanker`** = `B4p` + 145 armour cells (all the LightCruiser has) + its own 2x2 warp +
  reactor + powered bridge. Result 3 seeds: **kept 8/7/9 (8.0) against 7/7/8 (7.3)**, killed 8/7/6
  against 7/8/8, wing damage **0.26 against 0.37** hp/hull. Opening window (10-120 s) still falls on
  the left wing (0.13-0.15) while the screen takes 0.02 - it arrives last.
- **A wing cannot be a screen through the sort**: the defence test (`Fleet.cs:421`) claims every hull
  above the fleet mean before the range test (`:425`), so a Left/Right hull is capped under the mean
  (~1.9M here) - a quarter of a 4.57M screen. A bigger wing hull (Battleship 780, ~250 armour cells)
  is the next rung.
- The formation slot itself is correct: screen `offY -1000/-1704`, wings `+211/+587`, centre
  `+1324..+2561`; it is arrival timing, not placement.
- **Warp-in check, `fb_wingarty`, all 3 seeds, identical:** at t=5 s (mid-jump) three wings are at
  **45.9-46.3 km** along the approach axis, the screens at 56.6/57.4 and the centre at 59.7-60.8; at
  the **t=8 s exit** the wings are at **11.0/11.0/11.4 km** while the screens are at **52.1/52.8**;
  the fourth winger exits at 20.5 km and stays behind until ~30 s. First damage: **wings t=17-19 s at
  7.9 km**, **screens t=62-89 s at 8.3-9.7 km**. So yes - the wings arrive ~41 km ahead of the
  screeners and take the opening volley for 45-70 s.

## 2026-12-05 (the fleet, not the hull mix, is what walks over the enemy)

- **Mirror arm `fb_mirrorloose`**: the same ten *designs* on both sides (`B1`, 2 `B2`, 3 `B3p`,
  4 `B4p`), defenders loose as always - but not the same stats: `ActualMaxHealth = TemplateMaxHealth *
  Bonuses.HealthMod` (`ShipModule.cs:268`, empire hull bonuses), so the AI defenders carry
  **18,936,420 armour / 202,922 strength** against the fleet's **15,834,100 / 196,722**. The fleet
  won from a 20 % armour deficit, which is true of every arm in this lab (defenders are always AI). The fleet **keeps 4/7/7 (6.0)** and **kills 5/9/9 (7.7)** -
  the loose side is left with one hull in 2 of 3 seeds.
- **Same 7.7 kills as the older-pool arm** (`fb_flankarty`, defenders `B4` on `GuardMode`), so the
  walkover is the fleet and its formation, not the enemy's designs. The old pool was worth only
  damage: attacker hp lost 0.31/0.28/0.34 against it, 0.37/0.66/1.02 against the mirror.
- **Mechanism:** the loose ten are spread round the `defendring=` spiral and met in detail; the fleet
  arrives as one body, the screen eats the fire (screen hp 0.73-0.86) and every survivor is centre
  (0.94-1.00).
- **Consequence for the arm:** it can no longer discriminate by winning - the ceiling is hit. Hulls
  kept is the metric now, and a contested fight needs a defending **fleet** (drop `defendloose=1`),
  not a tougher hull.

## 2026-12-05 (moving flanks: 7,000 m guns, `Artillery`, and tags on the playback)

- **`GuardMode` is what parked the flanks**, not a range problem: its combat-entry range is the
  constant `Ship.GuardModeRange = 5000` (`Ship.cs:1030`, read at `ShipAI.Combat.cs:869`), not sensor
  range, so a flanker flies to its slot and waits while the fight passes it. It shares `max range x
  0.9` and the same tactic with `Artillery` (`CombatAI.cs:64`), which is why it looked like range.
- **`FB B4p Flanker`** = the same LightCruiser with 7,000 m `PhotonTurret3x3` (1,200 / 3 s = 400 dps)
  in the old 3x3 recesses and `DefaultCombatState=Artillery`. 7,000 and not 7,400 because the fleet
  range mean with the plasma screen aboard is **7,350 m** and the centre test is `>=`; above it the
  B4 is promoted to the centre and the pincer disappears.
- **Sort is back in all 3 seeds:** 2 screen / 2 left / 2 right / 1 centre B3 (the flag) / 1 B1 /
  2 B2 centre. Desired ranges 900 (screen), 6,300 (flank), 11,250 (B1), 13,500 (B2) - screen in
  front, flanks behind it, centre behind them.
- **They move:** median flanker speed 8-31 m/s through the fight, target range walking 5.7-9.9 km,
  `combat=Artillery` in every sample.
- **Result against the plasma arm's identical enemy pool:** kept **7/7/8 (7.3)** against 6/7/7,
  killed **7/8/8 (7.7)** against 3/5/6.
- **Not a balanced pincer:** hp lost per hull left 0.33, screen 0.12, right 0.02, centre 0.01 - both
  flanks fly one stance and target priority collapses onto one side (per-side stances are E1).
- **Playback tags:** `fleet.html` now names every attacker on the map, flank letter + billet
  (`sB3`, `cB1`, `LB4p`, `RB4p`, `rB5`), no hover needed, colliding labels drop a line; the roster
  uses the same tag. `node --check` clean, 43 flights / 3.18 MB, not viewed in a browser.

## 2026-12-05 (a short-gunned screen: the stance was never the problem)

- **The screen already flew `Artillery`** - every B3 sample in `fb_sortloose` reads `combat=Artillery` -
  and `Artillery` holds at `WeaponsMaxRange * 0.9` (`Ship.cs:1166`), so an 8,000 m turret is a
  7,200 m standoff. Measured: the anvil sat ~9.7 km from the planet for 900 s and its closest
  approach to any target was 1.9-3.5 km - behind the fight, not in front of it.
- **`FB B3p Plasma Screen`** (`build_b3("FB B3p Plasma Screen", B3_GUN)`) is the same Dreadnought
  with six `PlasmaThrower` (1,000 m, 66 x 2 per 0.05 s = 1,320 dps against the HVTurret's 443) in the
  six old BigCannon recesses. The same stance now reads `desired=900`, closest approach 673-1,001 m,
  and the screen takes the fire: **0.25 hp lost per screen hull against 0.08**, centre+B1 **0.05
  against 0.06** (3 seeds, `fb_plasmoloose` against `fb_sortloose`).
- **Result:** kept **6/7/7 (6.7)** against 5/5/5 (5.0); killed **3/5/6 (4.7)** against 3/9/4 (5.3).
  More hulls saved, fewer enemies killed - the screen survives its own work but the closer fight is
  slower to finish.
- **The sort moved with the guns:** the fleet range mean falls 9,850 -> 7,750 m, so all four 8,000 m
  `B4` pass the centre test (0 left / 0 right) and the pincer is gone; the third B3 still takes the
  flag on the 1,378-cell tie with B1. This arm tests the screen alone.
- **`strength` is not armour:** fleet strength fell 31 % (315,103 -> 216,941) while B3 `armor` rose
  228,000 to 4,567,700 - the drop is the six turret modules' own hp (7,830 -> 2,500 each = 31,980 of
  the 32,720 lost). Read `armor` beside `strength`.
- **`plate_front()` bug:** it plates over any gun missing from `FRONT_KEEP`; the first build kept
  only 2 of 6 plasma modules. `PlasmaThrower` is in `FRONT_KEEP` now.
- **Both hulls kept** so the earlier billet arms stay reproducible (`FB B3 Screen` 8,000 m anvil,
  `FB B3p Plasma Screen` brawler; `bind` the gun name in `build_b3(name, gun)`). Page gained
  `Plasma screen vs loose`; skill row F55.

## 2026-12-05 (what the fleet is worth: sorted billets vs loose billets vs a uniform fleet)

- **New harness knob `defendloose=1`** (`PlanetScenarioTests.cs`): spawns the `defend=` pool in its
  ring but skips the requisition, so the same hulls fly with **no fleet** - no flank sort, no arrange
  stance. Per-ship samples now carry `strength` (`ship.GetStrength()`), so two fleets can be matched on
  the metric the AI itself weighs a fight with instead of on a python model.
- **The experiment, 3 seeds (3333/777/12345), 900 s, same 10 loose billets as defenders in every arm:**

  | attacker | strength | kept of 10 | defenders killed of 10 |
  |---|---|---|---|
  | billets in a fleet (sort 2 screen / 4 centre / 2 left / 2 right) | 315,103 | **5.0** | **5.3** |
  | the same billets, loose | 315,103 | 2.7 | 0.7 |
  | 10 x `FB G1 Generalist`, one design (9 screen / 1 centre) | 318,335 | **8.0** | **8.7** |

- **The fleet is worth +2.3 hulls and +4.6 kills on identical hulls**, and the two designs that die
  are the same either way (2 of 2 `B2`, 3 of 4 `B4` in the fleet arm; all 4 `B4` and the **flagship**
  in the loose one). So the fleet buys flanks, stamped stances and one arrival, not better hulls.
- **`FB G1 Generalist`** (`build_g1()` in `build_human_billet.py`) is the sorting-blind control:
  one design, ten copies, so every hull equals the fleet mean and the sort has nothing to exploit -
  measured 9 screen / 1 centre, zero flankers, exactly F21/F37. Built from `FULL Dreadnought`:
  191 armour cells, 1 HVTurret + 1 BigCannon + 1 LRMmk3 + 1 VulcanCannon, warp 2x2 + reactor, bridge
  beside a plant. Matched to the billets at 318,335 against 315,103 strength (+1.0 %) and 15.18M
  against 15.15M defence (+0.2 %); the first build was 12 % hot and had to be trimmed (one HVT off).
- **The one-design fleet wins, and it is a hull-coverage result, not a sorting one.** G1 fills 1,058
  of 1,378 cells with a stock plating of 191 armour cells; `B2` fills 46 % of its outer cells and
  `B4` 39 % (F50/F51). This arm cannot tell "no flank roles" from "not a hollow shell" - said so in
  F54 rather than claiming sorting is worthless.
- **Page:** `fleet_view.py` gained the three arms (`Sorted billets vs loose`, `Loose billets vs
  loose`, `Uniform fleet vs loose`) and now labels a fleet-less arm `loose ship: no fleet sort`
  instead of inventing a flank test it never ran. `fleet.html` is 37 flights / 2.75 MB.

## 2026-12-05 (billet warp fixed, and the fleet fights in formation)

- **The billet warp failure had two causes, neither of them thrust.** (1) A **dark bridge**:
  `HasCommand` needs an `Active && Powered` command module (`ShipStats.cs:87`), power is reachability
  (`Ship_PowerCalc.Recalculate`) and the `FULL Dreadnought` prototype puts the cockpit at (14,49) four
  cells off the network, so `engines=Disabled` with 190-864 kN of thrust on board (`ShipEngines.cs:65`
  includes `!HasCommand`). Fixed by moving the cockpit beside a reactor
  (`move_command_to_plant()`): B1 -> (15,4), B3 -> (15,3), cost 0 and 1 armour cell. (2) A **9 km jump
  budget**: the gate asks 10 km (`ShipEngines.cs:83`) and the budget is
  `PowerDuration(Warp) * MaxFTLSpeed`, with `MaxFTLSpeed` carrying `WarpPercent` in flight - B1's
  12 km on paper read 5.9 km in the air. Fixed with one more `AntiMatterReactor` per centre hull
  (flow > draw -> `float.MaxValue` duration); B2 needed a `WarpEngine_2x2` on top, and the reactor
  cost it one `LRMmk3` cell. All ten billets now clear the gate, `cmd=True engines=Active`.
- **`fb_billetform60`** (new arm, seed 3333, 60 km, 900 s): ten spool at t=2, ten in warp at t=4, body
  6.9 -> 37 -> 45 km wide as the Flankers (18.6 km/s) outrun the Dreadnoughts (1.5 km/s); first hull on
  the well edge (7.9 km) at t=10, slow half at 33.5 s, contact leg fires then. **7 of 10 kept, 36 of 36
  defenders destroyed.** This is the first approach arm that both holds formation and finishes a fight.
- **The contact leg is the harness's, mirroring an assault:** staging `Fleet.MoveTo` outside the well
  (kept), then once the clear-area task ends itself at the ring, a second `Fleet.MoveTo` to
  `planet.Radius + 6000` in `MoveOrder.Aggressive`. The well clips that jump; the last 6 km is flown
  STL in the slots. New sample fields `engines`, `hasCommand`, `ftl`, `warpRange`; `warpRange` is
  clamped at 1e9 m because `float.MaxValue` broke the JSON writer (`ArgumentException`), which had
  silently turned every new flight into `FAIL planet`.
- **Page:** `fleet_view.py` gained the `fb_billetform60` arm (label "Billets, warp + fight") and its
  `kills` column now reads the spawned-defender samples instead of `defenderShipsEnd` (the F47 bug), so
  an arm that killed nothing no longer reads 36. `fleet.html` is 28 flights / 2.12 MB.

## 2026-12-05 (approach rebuilt: formation spawn, one fleet move, and the two reasons it still splits)

- **The old approach arm measured nothing about movement.** Two causes, both found and fixed:
  (1) `GravityWellRadius` is only set by `InitializePlanetMesh` (`SolarSystemBody.cs:356-362`), which
  only the universe screen calls (`UniverseScreen.cs:462`) - so every earlier flight had **no gravity
  wells at all** (`well=0` in the log), nothing to clip a warp step and nothing to inhibit;
  (2) the escorts were spawned in a loose column and flown by `Fleet.EscortingToPlanet`, which clears
  orders and puts each hull in `AIState.Pursue` (`Fleet.cs:2661-2699`) - so every ship warped on its
  own and the body arrived in pieces. `spawnat` now places each hull on its own `FleetOffset` slot at
  the spawn point, facing the planet (what `HelperFunctions.DebugCreateFleetFromData:68` does), sets
  `AssembleFleet(spawn, toPlanet, forceAssembly: true)` and gives one `Fleet.MoveTo` to a staging ring
  at `well + formation + 2000`. The task waits there (clear step 2, assault step 3). Samples now carry
  `warp` (Sublight/Spooling/Warp), `inhibited`, `inhibition`, `well` (planet@range/radius),
  `fleetWarp`, `formationWarp`, `slotX/slotY`, and the fleet's `finalX/finalY`.
- **The billet fleet cannot warp, by class.** `fb_warpgate`: B1 Flagship ftl 1500 / 9.0 km jump /
  `cmd=False`; B2 Battery 3000 / 9.0 km; B3 Screen 1500 / unlimited / `cmd=False`; B4 Flanker 37253 /
  unlimited. (Corrected 2026-12-05 late: this bullet first read "thrust 0" - the two Dreadnoughts had
  190 kN and 864 kN of thrust and were refused for a **dark bridge**, not dead engines; see the entry
  at the top.) Six of ten hulls ineligible, so `Fleet.ReadyForWarp` was false for all 900 s of
  `fb_form60`, the fleet crawled at `MaxSTLSpeed`, and only the four 310-cell Flankers (15 % of
  surface) could ever be ready. A design that fails `GetWarpReadyStatus` (`ShipEngines.cs:71-87`) is
  dead weight in an approach.
- **The stock fleet warps as a body, then hops.** `fb_stockform60` (60 km spawn, staging 14.1 km): all
  ten spooling at t=1, all in warp at t=3 at 8 088 m/s. Then the six hulls with a finite warp budget
  (Hades 2 s = 41.4 km, Blockade 1 s = 42.3 km) drop out at t=5, 2-3 km short of the 44.5 km leg, and
  the four unlimited hulls (Dreadnought, Apollo) reach the ring at t=10. Body 20.8-53.6 km wide at
  t=7. `fb_stockform25` (11 km leg) keeps the power, but 15.7-42.3 km/s FTL speeds still spread it
  11.4-25.9 km. Both end with the clear-area task `EndInvalidTask`-ing (step 0, task `none`) at the
  ring with no contact, so 36/36 defenders survive and the fleet sits still.
- **Wells behave as M2 says.** `fb_wellprobe`: Dreadnought/Apollo held at 7 558-7 818 m
  (`well=@7819/8000`, source `GravityWell`); Hades at 23.9-31.1 km not inhibited. The well edge is
  where a jump ends and the last 8 km is sublight.
- **On the page:** arms **Formation warp, 60 km** (`fb_stockform60`) and **Formation warp, 25 km**
  (`fb_stockform25`), 27 flights, 2.00 MB. Movement register now `m1`/`m2`/`m3`, mirrored into
  `~/Code/stardrive-ship-lab/skill/references/movement/`; fleet skill §12 carries the approach gate.

## 2026-12-05 (fleet approach: the task flies the fleet in, and ends its own task at contact)

- **Why change it.** Both fleets were spawned on the same 9.5 km ring around the planet
  (`PlanetScenarioTests.cs:296` escorts every 36°, `:354` defenders every 10° at `ring + 700·d`), so the
  nearest pair starts **19 m** apart and the sort's screen lead has nothing to do before contact.
- **Harness change (in place).** `spawnat=<m>` now spawns the whole escort group that far from the
  planet in a loose column and skips `OrderToOrbit`; the fleet's `FleetTask` (clear/glass/assault)
  is what brings it in, started at the attack step. New `defendring=<m>` sets the defender spiral
  spacing (default 700; 36 hulls at 700 puts the last one 34 km out, farther than any gun).
- **Measured, and the approach does not survive contact.** `spawnat=60000`: task holds at step 2 for
  all 900 s, fleet closes 60 → 37 km at **25.7 m/s** (`escorts[].velocityMax`), 0 hulls in combat -
  the game's own assembly point is 30 km from the AO (`Fleet.cs:2020`), so it never arrives in 900 s.
  `spawnat=15000/30000/35000` (+`defendring=250`): `attackFleetTask` ends as **none** and `TaskStep`
  reads 0 for 900 samples - `EndInvalidTask` (`Fleet.cs:2947`) fires at contact - and the fleet
  **splits**: 5 hulls jump 28 km to 7 km inside 15 s (formation warp) while the rest stay 30-41 km.
  Result for the 35 km arm: 6/10 kept, 13 of 36 killed, hp 5.35 - all fought individually, not as a fleet.
- **In the lab:** `specs/fb_approach35-3333.txt`, data in `data/fb_approach35/3333/`, on the page as the
  **Fleet-task approach** arm (`fleet_view.py` ARMS), 25 flights, 1.76 MB.

## 2026-12-05 (fleet view: a page that scrubs the fight, and the flank roster read off the sort)

- **`combat-data/fleet-lab/fleet_view.py`** builds one self-contained page from the planet JSONs:
  `python3 fleet_view.py --out ~/Code/stardrive-ship-lab/fleet.html`. 24 flights (the four `fb_hum*`
  arms, 7 seeds for the 180 s arms and 5 for the endgame), 1.64 MB, no fetch and no server. Tracks are
  int16 + base64: our hulls from `escorts` (absolute x/y, 2 s), the enemy from `defenderSamples`
  (hp/alive/range, 4 s).
- **The planet is not in the JSON, but it is recoverable.** Every hull carries `distance`, which is
  range to the planet, so a least-squares trilateration over `escorts` x/y/distance puts the centre
  at (295627, 296602) for seed 3333 with an **8 m median residual**, 27 m max. Everything on the map
  is then planet-relative, so the approach, the orbit and the standoff are real geometry.
- **The enemy's bearing is not sampled at all** - only its range. The page draws each defender on a
  ring at its true range with a fixed arbitrary angle and says so; head count, deaths and hp are
  exact. Do not read an enemy angle off it.
- **Flanks are read back, not recomputed:** `attackFleetSamples[i].ships[].flank`. The page prints
  the four numbers behind each placement (armour, range, speed, cells) against the fleet means, the
  same reading `sortcheck.py` does, so a hull on the wrong flank names the test that put it there.
- **The two endgame arms did not fly the same anvil** (found while building this): the 180 s arms
  carry `FB B3 Screen` on the Battleship (780 cells, 1.78M armour) and the 900 s billet arm on the
  Dreadnought (1,378 cells, 4.35M) - the `.design` was rewritten at 02:28 local, between the stock
  endgame batch (01:51) and the billet one (02:30). The page badges each flight with what it carried.
- **Flanks as flown:** billets 180 s **3 screen / 3 centre / 2 left / 2 right**; billets endgame
  **2 / 4 / 2 / 2** (one Dreadnought anvil takes the centre); stock endgame **2 / 1 / 4 / 3**. Enemy:
  only 9 of 36 defenders are ever sorted (3 screen, 6 centre) - the other 27 have an empty flank and
  still fight. 900 s, 5 seeds: billets keep 0-3 of 10 and kill 3-4 of 36; stock kills 36 of 36.
- **Site wiring:** `build-site.py` `PAGES` gained `("fleet.html", "Fleet")` and the index a card;
  the eight existing pages were given the nav chip by hand (carriers.html has no nav bar at all).
  `build-site.py` does not write `fleet.html` - `fleet_view.py` does.

## 2026-12-05 later (fleet design: the sort works, the fleet keeps 8 of 10)

- **The damage model is slot-count, but armour is real cover (F50, corrected).** A hull dies when
  half its *internal* slots are destroyed (`Ship_Events.cs:39-42`, threshold 0.5 = live internal
  cells / total, `Ship.cs:1187`), so 20 ships died at 33-89 % hull (median 57 %) in seed 777's 900 s
  flight. Damage is spatial - the module at the impact point takes the hit and only leftover damage
  walks deeper (`Projectile.cs:1185-1215`, §7/F31/F32) - so plates on outer cells do protect. **What
  the billets lack is coverage**: B3 fills 248/248 outer cells with 181 armour (73 %), but B2 115/248,
  B1 72/161 and B4 38/98, so over half their outer cells are empty and a shot down one meets nothing
  until an internals slot. `LLM KIN R6 Dual` fills 100 % of O, IO and I cells, armour on 82 % of IO
  and 85 % of inner: our LRMs burned **830 armour cells for 3 KIN kills**. Flank losses 11/15 screen,
  10/15 centre, 7/10 left, 8/10 right - the screen is **first** (57 s against 209/241/282 s) because
  it is the only plated hull and it stands on the line. `FB B4 Flanker` is a broken shell (68 modules
  on 310 cells, `Broken Design` every start) with 48 of 75 internal cells in 3 reactors, so two
  reactor deaths kill it. Engines (1x1, 400 hp) are the first modules lost, 2 s in; 61 % of our alive
  samples have `maxSpeed` 0, which is why hulls stop closing and drop to `AwaitingOrders` (F48).
- **Two plates deep, and the benchmark is not a legal build (F51).** Mean armour modules in front of
  an internal cell (8 directions, surface inwards to the first non-armour): B3 **2.21**, B2 0.34, B1
  0.25, B4 0.39, enemy legal Hellstorm **1.19**, `LLM KIN R6 Dual` **5.39**. The KIN figure is not
  buildable - its design is 374 modules on the whole 20x28 rectangle (`Slots=560 != 310`), 250 of
  them on cells the LightCruiser hull does not have, and 279 of its 919 module deaths in seed 777 are
  at off-hull coordinates. 49 % of the anvil's internal cells can be reached through a hull notch
  with no plate in at least one direction; only 7 % are plated from all 8. `Crystal Armor Small` is
  `Restrictions=O`, 1x1, 7,600 hp, so a second layer means plating the IO layer - which the stock
  prototype has already filled (48 armour there against 140 other modules). 68 of the anvil's 229
  plates are gone when it dies: the plates are not what runs out.
- **7-cell frontal band on the anvil: measured, no gain (F52).** `plate_front()` in
  `build_human_billet.py` (B3 only; B1/B2/B4 untouched) took the anvil from 229 to 296 armour cells,
  7 deep on 13 of 26 bow columns and 3-6 on the rest where a turret/reactor/cockpit stayed. 5 seeds
  at 900 s: kills 6/10/28/4/9 (median **9** vs 10), kept 13/50 (vs 14/50), screen 13/15 lost (vs
  11/15), first screen loss 64 s (vs 57). Plates loaded (`armor` 2,363,600 vs 1,778,900), so the
  band itself works - the trade (9 lockers, 29 conduits) and the fact that fire arrives from all
  round the planet are what it costs. A first build carved 2x2 lockers for one plate each and left
  three holes per cell: 5 of 5 seeds lost at 4-5 kills. That was a bug, fixed by plating the whole
  footprint.
- **Bigger hull for the anvil: regression (F53).** `FB B3 Screen` rebuilt on the Dreadnought (1,378
  cells, 568 armour cells, `armor` 4,347,300, bow 7 deep on 14 of 38 columns, 6 turrets): 5 seeds at
  900 s give kills **4/4/3/4/4** (median 4 vs 10) and **45 of 50 hulls lost** (vs 36). The plates load
  and cover, but the sort now reads `center 20 / screen 10` - **one anvil per seed lands in the
  centre** - so the formation is not 3/3/4 any more. Read `flank=` before quoting a hull change; the
  Battleship anvil at 229 plates is still the best measured build.
- **Played to the end, the built fleet loses (F49).** 900 s arms `fb_hum_billet_end` /
  `fb_hum_stock_end` (identical fleets and 36-hull pool), 5 seeds, new `endgame.py` in
  `combat-data/fleet-lab/` (last second either side had a hull in `Combat`). Stock kills **36 of 36
  in 5 of 5 seeds**, done at 151-184 s, keeping 8-9 of 10. Built: 2 of 5 resolve and **all ten hulls
  die** (777 by 420 s, 3333 by 780 s) with 26 enemies alive; 3 of 5 are still fighting at 900 s,
  9-25 killed (median **10 of 36**). No sampled minute has more than 6 of the 10 built hulls in
  `Combat` (stock: 8-9 of 9); the `B1 Flagship` ends 2 flights in `AwaitingOrders` at 4.6 km and
  22 km. So "one hull behind on kept" was a 180 s artifact - the fleet does not finish the fight it
  picks. Kills per 1,000 production over 900 s: **0.46 billets, 1.17 stock**. §11 and the matrix
  (F48, F49) carry it.

- **The instrument was half the fault.** The harness arranged the player fleet before `Fleet.Update`
  had ever run, so `CommandShip` was null at the sort and test 2 could not fire - hence the stock
  arm's `centre 0` with a dreadnought aboard. `UnitTests/Planets/PlanetScenarioTests.cs` now ticks the
  attack fleet once and arranges again (what the game does on a reinforcement), prints
  `command=[...]`, and its fleet sample carries `armor` / `area` / `maxSpeed` / `maxRange`. Build with
  `/mnt/fire/.dotnet8/dotnet build UnitTests/SDUnitTests.csproj -p:EnableWindowsTargeting=true`
  (there is no SDK under wine and no `dotnet` on PATH; `-p:EnableWindowsTargeting=true` is required).
- **New lab tools** in `combat-data/fleet-lab/`: `sortcheck.py` (3 s flight, prints each hull's flank
  against the four numbers the sort compared and the fleet means) and `billet_report.py` (per-seed
  kept / kills / hp / flank / stance). `build_human_billet.py` now has `BUDGET` (armour cells per
  billet), `FLANK_STANCE` and the anvil's gun swap; it writes `FB B1 Flagship`, `FB B2 Battery`,
  `FB B3 Screen` (Battleship) and `FB B4 Flanker`.
- **Sort fixed by budget, not plating:** 229 armour cells on the anvil against 40/45/30 on the rest
  gives 3 screen / 3 centre / 4 left-right in 7 of 7 seeds, with every billet holding its stance.
- **Knob ladder (7 seeds, same 36-hull pool):** 6.7 kept (plated) -> 4.0 (budget, sort fixed) -> 6.0
  (anvil `LightCarrier` -> `Battleship`) -> 7.0 (anvil guns 12,500 -> 8,000) -> 7.0 at 6.07 hp
  (`GuardMode` on the flank design field) -> **8.0 at 6.45 hp** (flanker armour 15 -> 30). Control on
  the same instrument: **9.0 kept / 34 destroyed / 8.23 hp**. The billets destroy **9 of 36** (5-16 per
  seed) against stock's 34 - see the kills fault below; before it was found every arm in this lab
  read "36 of 36 destroyed".
- **The kills counter was broken (F47).** `fleetShipsEnd` counts `defenceFleet.Ships`, and that list
  empties 2 s into every flight, so 36 - 0 = 36 in every arm, including arms that destroyed three.
  The honest number is the planet sample's own `defenderShips`: the ladder reads 4 / 7 / **15** /
  9 / 9 destroyed and stock 34, so the anvil's 8,000 m guns are the biggest kill lever measured.
  The harness now also writes `defenderSamples` - every spawned defender each second, dead ones
  included, with the flank it was last sorted into - and `flank_losses.py` reads losses per flank
  from it. `billet_report.py` and the §11 table are corrected.
- **What stands where (identical in all 7 seeds, both arms):** built 3 x `FB B3 Screen` / 1 x
  `FB B1 Flagship` + 2 x `FB B2 Battery` / 4 x `FB B4 Flanker` (2 left, 2 right); stock 2 x
  `Hades mk4` / 1 x `Dreadnought mk1-a` / left 2 x `Apollo mk4-e` + 2 x `Blockade buster mk5-c`,
  right 1 x `Apollo` + 2 x `Blockade buster`. The control sorts **2 / 1 / 4 / 3**, not the billets'
  3 / 3 / 4 - §11's table and F40 said "3 screen / 1 centre / 4+3", now corrected (F48).
- **The stock screen was never tested:** its `Hades mk4` are in `Combat` in 96 % of samples and
  lose **0.5 %** health in 180 s (0 of 14 lost); the built screen is in `Combat` in **49 %** (rest
  `AwaitingOrders`) and loses **21 %** (12 of 21 dead). The stock loss book is its `Apollo` /
  `Blockade buster` flanks at 5.4-7.4 km; the `Hades` stands at 7.8-9.6 km. So "0 screen losses"
  is where that fleet puts its cheap hulls, not how tough its anvil is.
- **Right-flank losses are one hull:** stock right is 3 hulls (1 `Apollo` + 2 `BB`), left is 4
  (2 + 2). The single right-hand `Apollo mk4-e` dies **5 of 7** hull-flights against **2 of 14**
  for the same design on the left; right 8 of 21 lost, left 2 of 28. `Apollo` is the frailest hull
  there (548,300 armour vs `BB` 814,000). The built flankers' 2 of 14 is the same fact from the
  other side - `B4` is in `Combat` only 15-24 % of samples at `GuardMode`, so fewer dead flankers
  and fewer kills (9 of 36 vs 34).
- **The control row is not cost-matched:** by module `Cost` (within 1 % of the arena's own numbers on
  Dreadnought, Hades mk1-a and Apollo mk1-a) the stock fleet is **30,770** production against the
  billets' **21,530** - 43 % more fleet. Per 1,000 production the billets keep more (0.37 vs 0.28
  hulls, 0.30 vs 0.26 hp). Raw, stock wins every seed on hp and is ahead by 0.7 of a hull on kept
  (8.57 vs 7.86: lost 3, won 1, tied 3), inside the 3-hull seed spread of both arms. The kills are
  not equal though - 9 against 34 (F47) - so the cost argument covers hulls and hp only: the built
  fleet is still fighting at the 180 s bell where stock has wiped the pool.
- **Two reverts worth keeping:** stripping the anvil's 78 `Fighter Shield` cells for armour cost five
  hulls (8.0 -> 3.0) - shield is regenerating health, the screen test understates it (F45); trading
  two anvil turrets for flak cost two hulls (8.0 -> 6.0, F46).
- `skills/fleet-design/SKILL.md` §11 rewritten as a result, header **82 %**, matrix gains F41-F46.
  Nothing filed (E1-E8 `unfiled`); StarDrive repo and hub both uncommitted.

## 2026-12-05 (fleet design: B3 and B4 built and flown - the plan's sort prediction failed)

- Built two Human billets in `game/Content/ShipDesigns/Prototypes/`: **`FB B3 Screen`** (LightCarrier,
  2 x `BigCannon` 12,500, shields + plating, 394/420 cells, all E cells engined) and **`FB B4 Flanker`**
  (LightCruiser, 2 x `HVTurret_3x3` 8,000 + 2 x `VulcanCannon`, `AttackRuns`, 244/310 cells). Both are
  carved out of existing full prototypes by `combat-data/fleet-lab/build_human_billet.py` (carve a
  rectangle out of the base's occupancy, place the module, refill with armour) - a `.design` is
  placements, not stats, and the two files have 0 overlaps / 0 off-hull cells.
- **Flown: 10 hulls, 36 `LLM` hulls (12 KIN / 12 Hellstorm / 12 Broadside), 180 s, 7 seeds**, tags
  `fb_hum_billet` / `fb_hum_stock`. The fleet flies as a **player** fleet (`fleet=clear`) because the
  AI requisition stops at a strength target and keeps **4 of the 10** - the AI-fleet path cannot fly
  this fleet whole. Result: billets **6.7/10 kept, 8.0/36 killed**; stock control **8.9/10, 34.4/36**.
- **The sort is not what §11 predicted, in all 7 seeds:** B4 x4 + B1 + both B2 land in the **Screen**,
  the three B3 anvils reach the **Centre**, and **nothing reaches Left/Right**. Cause is the plan's own
  rule applied to the fit: the screen test is `ArmorMax + ShieldMax >= mean` and runs before the range
  test (F4/F5/F37), and a plated prototype beats the mean on its own - one `Crystal Armor Small` cell
  is 7,600 hp. **"No shield" is not "below the mean"; the armour cell count is the lever.**
- Second finding (**F40**): the stock arm read `centre 0` with a 2,560-cell dreadnought aboard, so the
  first arrange of a player fleet puts no command ship in the centre (the code half - `AutoArrange`
  before the command pick - is unread). **F39 is falsified**, both rows now MEASURED.
- Method notes: a 12-hull enemy pool is too weak - it disengages (`attackFleetTask none`, enemy
  `fleetShipsEnd 0`) and reads as a win with 10/10 hulls at 0.98 hp. And the flights only run with
  `DISPLAY=:1` (a fresh `Xwayland`): the session's `:0` X server answers `X_GLXCreateNewContext` with
  BadValue because the nvidia kernel module (580.178.04) and the userspace GLX lib (580.196.07) differ.
- No game code touched; nothing filed (E1-E8 still `unfiled`); hub files uncommitted.

## 2026-12-04 (fleet design: the six-billet build plan, and three faults in the file)

- `skills/fleet-design/SKILL.md` gains **§11 "The build plan: six billets, two races"**. Billets:
  **B1** flagship (largest grid, Centre), **B2** centre battery (range above mean), **B3** screen
  anvil (defence above mean, speed >= mean, grid below B2), **B4** flanker (`AttackRuns` design
  stance, range and defence below mean), **B5** flank support (PD-heavy, `Broadside`), **B6** hangar
  escort (one bay **under 10 %** of cells so the role stays a warship, e.g. 12/310 Human, 15/438
  Klingon). Fleet counts 1/2/3/2/2 = 10 hulls.
- **Two new laws:** **F37** the sort is relative - a hull above every other hull in defence is
  always the screen, above every other in range always the centre, and N identical hulls are all
  screen plus one command hull; **F38** an escort's longest gun must sit strictly below the fleet's
  mean max range, so reach is set by the centre, never by the escorts: `mean = (k*Rc + (N-k)*Rf)/N`.
  Probe **F39** = the built fleet against the stock one. Issue **E8** = a billet pin in the `.design`.
- **Human fit** (stock set is an 8,000 m culture: no design mounts `Disintegrator`, `BigCannon`,
  `LRMmk3` or the 18,000 torpedo; the only >10,000 entries are the `IronMaiden` RepairDrone):
  Dreadnought 1378 / Battleship 780 LRM 15,000 / **LightCarrier 420** screen (`Role=cruiser`, takes
  the 3x8 BigCannon) / LightCruiser 310 flankers and PD support. Range mean 11,200 m; screen 11,250
  vs centre 13,500 = a 2.2 km gap (the 8,000-gun screen would be 6.3 km - the comparison arm).
  Grid order = promotion order: 1378 > 780 > 420 > 310, so a dead flagship promotes a centre hull,
  not the anvil.
- **Klingon fit** (XML ranges: cannon 4,000/5,000/7,000, beam 5,400/7,200/9,000, kinetic 10,800,
  trifocused 12,600, tri-torpedo 12,600/13,500, cloaked 15,300): NeghVar 1665 / QehRal 1188 /
  C9 1124 screen / FekLhr 438 flanker / Kron 758 support. Range mean 11,030 m; B4's 4,000 m cannon is
  deliberate, because `AttackRuns` aims at the **average** gun range x 0.9 (4,950 not 6,300). A
  Klingon pincer is late-tree by construction - below 11,280 the would-be screen is the command ship.
  Audit the existing `LLM-D7 Anvil` / `Aegis` / `Intcept PD` before building.
- **Three structural faults found and two fixed:** (1) the progress table's weights sum to **110**,
  not 100 - left visible with the arithmetic written down (76/110 = 69 %, the "70 %"); (2) the issue
  shop had no status, so "filed/merged" was unrepresentable - now `unfiled/filed #n/merged/rejected`
  plus a `last` date, all E1-E8 `unfiled`; (3) a build plan had no legal home under "nothing enters
  §1-§9 except through the matrix" - now §11 plus §10.8 ("a plan is not a claim").
- Nothing flown; no game code touched; nothing committed.

## 2026-12-04 (fleet design: command ship, kill zone, issue shop)

- `skills/fleet-design/SKILL.md` now **70 %**, matrix **F1-F36 = 25 LAW / 7 MEASURED / 4 OPEN**,
  plus an issue shop **E1-E7** (none filed - that is a remote write) and a knob index moved into the
  header. Promoted this pass: F25 OPEN -> LAW, F23 and F26 OPEN -> MEASURED, seven new LAW rows
  (F27-F34) and two new probes (F35 screen speed, F36 broadside on the flanks).
- **Command ship = the largest grid area** (`SurfaceArea`, `ShipDesign.cs:52`) among ships that can
  take fleet orders (`Fleet.cs:3265-3266`), sticky until it leaves or cannot move (`:3242`). Test 2
  of the sort runs before the screen test (`:406`), so **the toughest hull in the fleet can never be
  the screen** - a screen tanked by widening the hull takes the flag instead of the front row.
- **The offensive/defensive tactic is inert.** The flagship is the `GroupLeader` and picks one at
  random per fleet (`GroupLeader.cs:26-27`), but its six target weights have no reader outside
  `CombatPreferences.cs` and the fleet-design sliders, and its `OrdersRadius` write only fires when
  the field is already 0.5 (`CombatPreferences.cs:66-70`) against a field that starts at 500000
  (`FleetDesign.cs:29`). The leash ships actually get is the **fleet's** max sensor (`Fleet.cs:612`).
- **The kill zone is three mechanisms, not toughness**: a beam hits only the closest module on its
  line and stops there (`NarrowPhase.cs:74-133`); an unlocked shell hits the first ship in its path
  while a locked-on shot passes every hull but its target (`Projectile.cs:268-282`); and target
  priority divides by distance/range, so the nearer hull is chosen (`ShipAI.Combat.cs:660-712`).
- **Measured over 138 existing fleet-lab arms** (per-ship `health` at 1 Hz, no new flight): screen
  **33 % of all damage at 33 % of the hulls**, centre **4 % at 33 %**, left 20 %, right 21 %, rear 1 %;
  0.93 hp lost per screen hull against 0.01 per centre hull; screen first to damage in 80/138, centre
  a median 9 s behind; flanks wiped in 35/82 (left) and 29/82 (right) arms against 16/138 screen.
- **Correction to the earlier note:** the screen must be at or **above** the fleet speed mean, not
  below. Below the mean it is stamped `ShortRange` and closes through the line it was meant to hold;
  at or above it keeps `Artillery` and holds at its own gun range. The anvil is fast, short-gunned,
  heavily armoured and small-grid.
- **Harness caveat**: the defending fleet can be player-owned, so `SetAIDefaultTactics` may be
  skipped (`Fleet.cs:593`; the harness says so at `PlanetScenarioTests.cs:421`) - a sampled stance can
  be the design's, not the arrange's. Left/right read `AttackRuns` in every base arm for that reason.
- Nothing flown this session; no game code touched; nothing committed.

## 2026-12-04 (fleet design: the sort, the formation, the flank stance)

- New skill `skills/fleet-design/SKILL.md` (symlinked into `~/.agents/skills/`), the fleet half of
  this lab: 52 % at the time of writing (the entry above supersedes it: 70 %, F1-F36, E1-E7).
- **The sort** (`Fleet.cs:397-437`): non-warship -> Rear, command ship -> Centre, `ArmorMax+ShieldMax
  >= fleet mean` -> Screen, `WeaponsMaxRange >= mean` -> Centre, else Left/Right by list order. The
  averages are the whole fleet, rear included, and skip ships in warp (which are still sorted).
- **The carrier Left/Right branch is dead code** (`:410-420`): `carrier`/`bomber`/`support` are
  `WarSupport` (`ShipDesign.cs:314-341`), so the first test has already sent them to the Rear. The
  Rear is every non-gun hull, not a carrier flank.
- **Formation:** screen at `y=-1000` (ahead, defence-sorted, 9 squads wide), centre at `+1000`,
  sides level with the centre, rear behind it; squads of four. So on Normal the flanks are extra
  centre squads, and the round-the-group movement only exists at Brutal+ (`Fleet.Flank.cs`).
- **Stance:** screen `Artillery` if `MaxSTLSpeed >= fleet mean speed` else `ShortRange`, centre
  `Artillery`, **left/right/rear untouched** -> `DefaultCombatState=` in the `.design`. That design
  field is the only lever that reaches a flank stance without a code change; `ClearOrders` (`:2224`)
  and `InvadeTactics` (`:2661`) revert to it.
- **The screen is shot for geometry, not toughness**: `GetTargetPriority` (`ShipAI.Combat.cs:638-729`)
  is firepower density over distance with a size and focus-clump bias - no defence term, no taunt.
  Worth about the 2 km the formation puts it ahead of the centre (F26, free to read off samples).
- Nothing flown this session; no game code touched. `combat-data/fleet-lab/` unchanged.

## 2026-12-03 (flank target range, 106 flights)

- **The range is the stance.** `DesiredCombatRange` is derived, not set (`Ships/Ship.cs:1153`):
  ShortRange = min x 0.9, AttackRuns = avg x 0.9, Artillery/GuardMode = max x 0.9, HoldPosition = max.
  On the Intcept PD that lands in most flanks that is 0.9 / 3.1 / 4.1 / 4.1 km. New knob
  `flankstance=` sets left+right only, after the arrange, re-applied after cleared orders - the shape
  of a `Fleet.SetAIDefaultTactics` change with no game-code edit.
- **GuardMode on the flanks is the one change that pays**: PD wall fleet 9.0 of 9 kept at 8.20 hp
  against 6.7 / 5.79 (all 4 flankers alive), swarm 4.7 against 1.7, heavy +0.7, flat in the other
  three. `Artillery` on the flanks is the one arm that loses (wiped two pools, -1.7 in the PD wall).
  Over 7 seeds: PD wall kept 79 % shipped vs 95 % guard (worst seed 89 %) at the cost of ~1 attacker
  kill; swarm 14 % vs 43 % (five seed-wipes vs three) and more kills.
- **Composition beats stance**: across 6 fleets on their own stances, kept ranges 0-79 % and attacker
  kills 5.7-11.7 of 12; PD hulls in numbers best, LRM-only wiped in all five arms.
- **The requisition refused every `LLM KIN R6 Dual` in all 75 flights whose pool had one**, taking
  Hellstorm (also a cruiser) in the same pools - role/ratio fit before any stance question.
- **Correction to the stance entry below**: `fw_mix_base` matches `ds_base` exactly, and flank-only
  ShortRange keeps 7, 7, 5 at 5.82 hp where design-ShortRange kept 7, 7, 7 at 6.25 - the difference
  is the rear (carrier + support), which that arm also moved. 7, 7, 7 is its upper edge.
- **No military task chooses a stance**: the only task-side write is `Fleet.InvadeTactics`
  (`Fleet.cs:2666`, reset to design default); `CombatPreferences` changes weights and OrdersRadius
  only. A runtime flank stance needs `SetAIDefaultTactics` or a task.
- Harness facts: 3 parallel flights race on `StarDrive.user.config` (1 in 90 failed, reflew clean);
  samples now carry `range` (DesiredCombatRange) and `targetDist`.

## 2026-12-03 (design stance in an AI fleet)

- **A design's stance only reaches an AI fleet's flankers.** `Fleet.SetAIDefaultTactics`
  (`Ship_Game/Fleets/Fleet.cs:591`) rewrites the screen (Artillery at fleet speed, else ShortRange)
  and the centre (Artillery) at arrange; `SortIntoFlanks` (`:397`) puts non-warships in the rear,
  tanks in the screen, the command ship and long-reach in the centre, everyone else left/right.
  `ClearOrders` (`:2230`) restores `ShipDesign.DefaultCombatState` on every ship, but the fleet never
  clears orders in these fights. Measured with the new `designstance=` knob: 4 of 8 ships fly the
  design stance for all 180 s, the two Broadsides and two Hellstorms never leave Artillery.
- **Where the field survives, ShortRange is the stance to build in.** Flank-ship flights lost (2
  Intcept PD in left/right, 6 flights each): ShortRange **0**, Artillery 2, AttackRuns 2, OrbitLeft
  3, Evade 4, GuardMode 5. AttackRuns orbits the flankers to 24 km and one is caught; ShortRange holds
  them at 9-11 km with the fleet, still firing at 180 s (hp 0.61, 0.79).
- **Whole fleet: one hull at 3 seeds.** Design-ShortRange arm keeps 7,7,7 of 8, kills 6.0 of 12,
  fleet hp 6.25; shipped mix 6,6,7 / 4.7 / 5.60; spread inside an arm is 2 hulls. Forcing the same
  stance on all 8 (`fleetstance=ShortRange`) is *worse* (5,6,7 at 5.64) because it moves the missile
  boats - the AI's own restancing is not a mistake to override.
- **Evade is a duel trick.** Stable across duel seeds because it never fought; worst fleet arm on
  ships kept (5,5,6): one flanker dies at 19-26 s, the other parks at 30.1 km on `AwaitingOrders`.
- **A one-design fleet has no design stance**: all its hulls are the fleet average, so all screen and
  all Artillery, field or no field (0 of 3 kept it; the requisition took 3 of 8).
- Harness: `designstance=` in the untracked `UnitTests/Planets/PlanetScenarioTests.cs` (writes the
  design field before the defenders spawn); `score.py` gained `designStance`, `stanceMix`, `stanceEnd`.
  33 flights (9 arms x 3 seeds at 180 s, plus 2 homogeneous arms at 3 seeds), 0 fail, build 0
  warnings. Nothing
  committed.

## 2026-12-03 (fleet lab follow-ups: carriers vs length, your own fleet, the support curve)

- **A carrier's deck survives and its wing does nothing, at any length.** 7,613 deck (`Light Carrier
  mk1-a` + KIN + Hellstorm + PD) at 120/300/600 s, two seeds, against the same 5,388 gun group: sent
  hulls 2-3/4 -> 1/4 -> 1/4 and ships in the air 10-11, 9, 7-9 of 12 (the bay does refill), but the
  defender fleet is 4/6 at **full hp in all six flights**. Pinning `wing=LLM Wasp Interceptor` gives
  the same. The gun group killed 3, 3-4 and 3-5 defender ships over the same lengths. Read a carrier
  arm in ships in the air; `escortsEnd` alone calls a survivor a loss.
- **Your own fleet fights like your loose ships, and its tactic buttons are inert.** `ref` loose and
  `af_clear` (4 hulls on `ClearAreaOfEnemies`) identical on both seeds; `tactic=offensive`/`defensive`
  identical too even though `OffensiveTactic()` really writes `def=1,dps=0.25,assist=0,...` - because
  `Fleet.SetAIDefaultTactics` returns at once for a player fleet, so the slots *are* writable.
  `stance=` after the fleet arranged is the one live knob: `af_glass_short` 8/8, 8/8 with the defender
  at 1/6 and 3/6, against 4/6 for the same 8 hulls loose. A gun fleet cannot hold a planet task
  (`DoGlassPlanet` ends on `bombOk`); a `LLM Hammer Bomber` fleet holds it and still drops nothing.
- **Support is a 1x purchase, not a curve.** 1x: ref+Kwark (7,927) 5/5 and a defender ship, vs
  cost-matched guns (7,265) 2/4 and no kill. 2x: 10,482 guns 7/8+6/8 against 10,708 support 5/6+5/6,
  same 3 defender ships. 3x: 15,438 guns leave 1/6 at hp 1.00 and lose 1-2 of 12, 16,270 support keep
  8/8 and leave 1-2 defender ships. Above 1x support keeps ships, guns win the fight.
- **Harness**: `seconds=` and `fleet=clear|glass|assault` added to the untracked
  `UnitTests/Planets/PlanetScenarioTests.cs`; a player fleet needs `Player.ShipsReadyForFleet` (only
  the player's turn builds it) and `MilitaryTask.Fleet` handed over by reflection. Nothing committed.
- Docs: fleet-lab README three new sections + rules 3/5/7 rewritten + rule 8 + hazards; FLEET-
  SCENARIOS.md new follow-up section and two new `## Next` items.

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
