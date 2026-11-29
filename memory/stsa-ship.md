# STSA-Ship

`~/Code/STSA-Ship` — ship work for the Star Trek: Shattered Alliance StarDrive
mod, kept separate from the vanilla tree. Branch `main`, remote
`crunchygremlin/STSA-Ship` (private, pushed).

## 2026-11-29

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
