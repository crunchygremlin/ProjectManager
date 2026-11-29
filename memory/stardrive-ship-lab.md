# ship lab

`~/Code/stardrive-ship-lab` — the public StarDrive ship lab site, remote
`crunchygremlin/stardrive-ship-lab`, branch `main`, published at
https://crunchygremlin.github.io/stardrive-ship-lab/.

Static GitHub Pages, served straight from `main` (`.nojekyll` present). Pages:
`index.html`, `state.html`, `skill.html`, `ships.html`, `data.html`,
`instrumentation.html`, plus generated payloads in `skill/`, `ships/`, `scripts/`
and `instrumentation/`.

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
