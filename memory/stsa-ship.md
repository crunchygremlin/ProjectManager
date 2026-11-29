# STSA-Ship

`~/Code/STSA-Ship` — ship work for the Star Trek: Shattered Alliance StarDrive
mod, kept separate from the vanilla tree. Local repo, branch `main`; a GitHub
remote is wanted but was not created yet.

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
- `ActiveMod` in `StarDrive.user.config` is still `""` after the install, and
  `ResourceManager.LoadItAll` calls `SaveActiveMod()` only when a mod loads and
  `ClearActiveMod()` when it fails and falls back to vanilla. So an empty `ActiveMod` = vanilla
  was the last load. The log ends at `AutoPatcher: … trying to relaunch`, so the restart is
  unconfirmed; relaunch and look for `Load ModPath:… Mod:Star Trek` (mod) vs
  `Load Vanilla GameVersion:…` (vanilla) in `blackbox.log`.
- Open: `combat-data/tools/arena.sh` hardcodes `cd /mnt/fire/StarDrive`, so the
  arena cannot fly an STSA tree yet; needs `cd "${GAME_ROOT:-/mnt/fire/StarDrive}"`.
- Open: `~/Code/combat-data` is a stray copy holding only `fly-serial.sh`; not in
  `projects.sh` and not tracked. Fold into `tools/` or delete.
