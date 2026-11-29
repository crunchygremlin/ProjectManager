# STSA-Ship

`~/Code/STSA-Ship` — ship work for the Star Trek: Shattered Alliance StarDrive
mod, kept separate from the vanilla tree. Branch `main`, remote
`crunchygremlin/STSA-Ship` (private, pushed).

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
