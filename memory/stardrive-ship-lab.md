# ship lab

`~/Code/stardrive-ship-lab` — the public StarDrive ship lab site, remote
`crunchygremlin/stardrive-ship-lab`, branch `main`, published at
https://crunchygremlin.github.io/stardrive-ship-lab/.

Static GitHub Pages, served straight from `main` (`.nojekyll` present). Pages:
`index.html`, `state.html`, `skill.html`, `ships.html`, `data.html`,
`instrumentation.html`, plus generated payloads in `skill/`, `ships/`, `scripts/`
and `instrumentation/`.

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
