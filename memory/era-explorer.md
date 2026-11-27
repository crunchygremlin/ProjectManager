# era-explorer

`~/Code/era-explorer` — the ship-era testing engine for StarDrive, local only, branch `main`,
no remote. Python 3, no dependencies, read-only: it reads a content root and prints, and writes
nothing unless `--html`/`--json` names a path.

Written against `StarDrive@f575899` (November 2026). Copied out of
`/mnt/fire/StarDrive/docs/era-explorer` on 2026-11-27 so it can be worked on as its own project
instead of through the game checkout.

## How it runs

The scripts open `game/Content` relative to the current directory, so the working directory is
the checkout, not this folder:

    cd /mnt/fire/StarDrive
    python3 ~/Code/era-explorer/era-scan.py --race Human
    python3 ~/Code/era-explorer/hull-audit.py --race Human
    python3 ~/Code/era-explorer/hull-gates.py
    python3 ~/Code/era-explorer/acquisition.py

`era-scan.py` is the main one: one content root (`--mod`) and one race (`--race`), weapon and
module tech cut into research-cost bands, designs priced by their build gate. The other three are
narrower passes over hulls, hull gates and acquisition-only techs.

## Two copies, on purpose

The game-checkout copy at `/mnt/fire/StarDrive/docs/era-explorer` was **not** removed, unlike the
kit: the kit's `era-explorer-prompt.md` and StarDrive's `docs/milestones.html` both point at that
path, and `docs/milestones.html` links its pages relatively. Edit here, and copy a change back to
the checkout when it is worth shipping to kit readers — or consolidate the two once those
references are repointed. Both copies are untracked in the StarDrive repo, so nothing there
changed.

## Notes worth keeping

- A band is research points, not turns: `points / net research`, with both numbers named.
- Cost is XML `Cost` summed over the cheapest path from a free node — not `ActualCost`, pace or
  galaxy size.
- A design's bill is the union of its hull's tech tree and every unique module's tech tree, so it
  is routinely larger than any weapon in it (Hades 17,410, Dreadnought 44,210).
- Weapon type is one tag family by precedence (PD, bomb/bio, torpedo, missile, plasma, beam,
  kinetic, energy); `Energy+Beam` counts as beam.
