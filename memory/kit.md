# kit

`~/Code/kit` — the community kit, `SDBlackBox/StarDrive-community-kit`, branch `main`.
Until 2026-11-23 it was nested at `/mnt/fire/StarDrive/docs/kit`.

## 2026-11-23

- Moved into the hub so it launches on its own instead of being reached through the game
  checkout. StarDrive never tracked it (zero tracked files, `.git/info/exclude` listed
  `docs/kit/`), so that side saw no change: dirty count stayed 16.
- Copied with `cp -a`, verified identical HEAD `b0a6272`, identical dirty list and file
  count (269 files, 64 tracked), then removed the original. The 11 uncommitted files
  travelled, including the two scripts below.
- It no longer infers the game checkout from its own location. `build-moddable.py` and
  `test-prompt.py` use `star_drive_root()`: `$STARDRIVE_ROOT` first, then the checkout it
  sits inside, and only a candidate containing `game/Content` is accepted — otherwise it
  exits with a message. Without that, `HERE.parent.parent` from `~/Code/kit` is `~/Code`,
  a directory, so it would have resolved to the wrong tree silently.
- Work from the kit with `export STARDRIVE_ROOT=/mnt/fire/StarDrive`.
- StarDrive's local `.claude/skills/playtest-review` dump script was globbing
  `docs/kit/moddable` relative to cwd; it now reads `$STARDRIVE_KIT`, default `~/Code/kit`.
- `build-site.py` needed nothing — it already used `HERE` and GitHub URLs.
- Left alone on purpose: 141 occurrences of `docs/kit/` across 35 kit markdown files, plus
  3 `../AGENTS.md` and 1 `../README.md` link. The docs are team-shared and most readers
  still have the kit nested inside the game checkout.
- No chats are recorded for it: those sessions were launched from StarDrive, so their
  transcripts sit under `projects/StarDrive`. `history.py kit` reports 0 chats.
