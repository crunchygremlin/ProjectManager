#!/usr/bin/env python3
"""fleet_view.py - turn the fleet-lab flights into one page you can scrub.

  python3 fleet_view.py                       # every arm/seed on disk -> ~/Code/stardrive-ship-lab/fleet.html
  python3 fleet_view.py --out /tmp/fleet.html
  python3 fleet_view.py --arms fb_hum_billet_end --seeds 3333 777

What is drawn, and what is inferred:

* our fleet has absolute world x/y per hull per second (`escorts`), so the map is real geometry.
  The planet is not in the JSON, but every hull carries `distance`, which the trilateration below
  turns into the planet centre (~8 m median residual); everything is then placed relative to it.
* the enemy has no x/y at all - only `distance` from the planet. Its bearing is unknown, so each
  defender is put on a ring at its true range with an arbitrary but fixed angle, and the page says
  so. Head counts, deaths and hp are exact; enemy *positions* are not.
* flanks are the sort's own labels (`attackFleetSamples[i].ships[].flank`), so "what went where"
  is read back from the game, not recomputed. The four numbers behind the sort are printed beside
  each hull (the same reading `sortcheck.py` does), which names the test that put it there.

Tracks are int16 and base64 so the page stays a single file with no fetch, no CORS and no server.
Coordinates are in 10 m units relative to the planet; hp is percent; flags are alive|inCombat.

The side panel reports the scrubbed second, not the end of the flight, and the arm table pools one
arm's own flights and nothing else. Every flight carries the date of its log, so a change is read
against the hulls and the scenario that actually flew it.
"""
import argparse
import base64
import glob
import json
import math
import os
import struct
import statistics
import time

HERE = os.path.dirname(os.path.abspath(__file__))
# The script lives in the skill; the flights live in the fleet lab. --data / FLEET_LAB_DATA wins,
# then a data/ dir beside the script (an old checkout of the lab), then the lab's own data dir.
LAB_DATA = "/mnt/fire/StarDrive/combat-data/fleet-lab/data"
DATA = os.environ.get("FLEET_LAB_DATA") or (
    os.path.join(HERE, "data") if os.path.isdir(os.path.join(HERE, "data")) else LAB_DATA)
# Flights logged before this point flew the 1,500 m/s billets (outside the fleet's warp cap) and the
# earlier scenario defects. Their logs stay in data/ and their arms stay registered below, because
# they are a training corpus for the neural-net work, but the page builds none of them: it shows only
# what the compliant fleet and the current code produced (first compliant-hull flight: 03:17).
WARP_FIX = "2026-12-06 03:17"
FLANKS = ["screen", "center", "left", "right", "rear"]
# The register keeps the pre-fix arms so their data dirs stay named; the builder drops their flights.
ARMS = [
    ("fb_hum_billet", "Billets", 180),
    ("fb_hum_stock", "Stock", 180),
    ("fb_hum_billet_end", "Billets, endgame", 900),
    ("fb_hum_stock_end", "Stock, endgame", 900),
    ("fb_approach35", "Fleet-task approach", 900),
    ("fb_stockform60", "Formation warp, 60 km", 900),
    ("fb_stockform25", "Formation warp, 25 km", 900),
    ("fb_billetform60", "Billets, warp + fight", 900),
    ("fb_sortloose", "Sorted billets vs loose", 900),
    ("fb_billetloose", "Loose billets vs loose", 900),
    ("fb_genericloose", "Uniform fleet vs loose", 900),
    ("fb_plasmoloose", "Plasma screen vs loose", 900),
    ("fb_flankarty", "Plasma screen + moving flanks", 900),
    ("fb_mirrorloose", "Mirror: same hulls, loose enemy", 900),
    ("fb_flankq", "Armoured wings (B4q)", 900),
    ("fb_wingarty", "Armoured wings, no GuardMode enemy", 900),
    # Pace probes on the old hulls. Registered so the corpus keeps names for its data dirs; the
    # builder skips them because they are all before WARP_FIX, so they never render on the page.
    ("fb_warppace", "Probe: old hulls, player (split)", 900),
    ("fb_warppace2", "Probe: old hulls, player (single pace)", 900),
    ("fb_warpai", "Probe: old hulls, AI (split)", 900),
    ("fb_warpai2", "Probe: old hulls, AI (single pace)", 900),
    ("fb_pace60", "Pace: original hulls, 60 km", 900),
    ("fb_pace60b", "Pace: compliant hulls, stale cap", 900),
    ("fb_pace60c", "Pace: compliant hulls, live cap", 900),
    # 2026-12-06: is the role-built set worth its roles? The same ten loose billets are the target in
    # all three: the compliant fleet, a one-design generalist fleet of the same hull count, and the
    # compliant ten flown loose.
    ("fb_optfleet", "Fleet-optimised ten vs loose", 900),
    ("fb_genfleet", "Generalist ten (one design) vs loose", 900),
    ("fb_gen3fleet", "Generalist ten, priced to the fleet", 900),
    ("fb_optloseloose", "Fleet-optimised ten flying loose", 900),
    # 2026-12-06: the evolution pass off the fb_optfleet battle log. evo1 changes only the screen's
    # gun, evo2 the makeup too, evo3 adds the B2q magazine, evo4 trades the wall for a third
    # battery. All four fly the same ten loose billets as the target, same seeds.
    ("fb_evo1", "Evolved screen gun (B3v), same makeup", 900),
    ("fb_evo2", "Three batteries + cheap wall (B3x)", 900),
    ("fb_evo3", "Evolved ten: 8 km wall + magazine (B2q)", 900),
    ("fb_evo4", "Three B2q + cheap wall", 900),
    # 2026-12-06, the second pass: the retreat rule. evo5/evo8 are the evo3 hulls with only the
    # `.design` ShipCategory header changed (Kamikaze / Reckless); evo6/evo7 swap the batteries for
    # the self-manufacturing B2s; evo9 is the winning generalist with its empty cells closed.
    ("fb_evo5", "All Kamikaze: hold the line", 900),
    ("fb_evo6", "B2s: 3 fabricators, 1,718 rounds", 900),
    ("fb_evo7", "B2s + Kamikaze", 900),
    ("fb_evo8", "All Reckless: retreat at 0.75", 900),
    ("fb_evo9", "G4: generalist with cells closed", 900),
    # 2026-12-07, the sort pass: the four wings are the fleet's only Left/Right hulls. B4u is B4p
    # plus one 13,000 m launcher, which lifts WeaponsMaxRange over the fleet mean and sorts the
    # wings Centre; B4v adds the 2x2 warp that clears the 10,000 gate.
    ("fb_sortA", "Wings sorted centre (B4u)", 900),
    ("fb_sortB", "Wings centre + gate warp (B4v)", 900),
    # 2026-12-07, the flank line: the screen carries a 10,500 m mass driver so `Artillery` holds it
    # at 9,450 m, the centre keeps 12,500/15,000 m (up to +43 %), and the four wings carry a
    # 12,000 m missile, point defence and 8,000 m artillery - 200 m under the fleet range mean, so
    # the sort leaves them on Left/Right. The F arm is the same ten with the order leash set to the
    # screen's 9,450 m standoff, the fleet-level "focus at the screen's range" knob.
    ("fb_flankline", "Flank line: short screen, support wings", 900),
    ("fb_flanklineF", "Flank line + 9.45 km order leash", 900),
    # 2026-12-07, the evolution of the line: the geometry was already winning the exchange (124 of
    # our modules lost against 899 for evo3) and losing the end of the fight. Both batteries read
    # 4/7624 rounds and `Resupply` from t~240 in every seed, the flagship emptied 13,358 by ~500 s,
    # so the second half of the flight was three screens firing alone. B2t and B1q keep every gun
    # and standoff and trade the burst magazine for production (4 and 3 LargeFabricator, magazines
    # cut to the 75 s resupply limit). Same ten hulls, same sort 3/3/2/2.
    ("fb_evolve1", "Sustained line: fabricator batteries and flagship", 900),
    # 2026-12-07, the health-margin and comparison pass: B1r adds 89 O-cell armour cells and a
    # Kamikaze category to the sustained flagship (no longer retreats at 0.85), tested against
    # three defender pools - the stock billet garrison, the G3 generalist and the G4 generalist.
    ("fb_evolve2", "Sustained line + health margin vs G3 generalist", 900),
    ("fb_evolve2bil", "Sustained line + health margin vs stock billets", 900),
    ("fb_evolve2g4", "Sustained line + health margin vs G4 generalist", 900),
]


# ---------------------------------------------------------------- flight reading
def newest(rung, seed):
    paths = glob.glob(os.path.join(DATA, rung, str(seed), "planet-*.json"))
    return max(paths, key=os.path.getmtime) if paths else None


def trilat(pts):
    """Least-squares planet centre from (x, y, range-to-planet) triples."""
    A, b = [], []
    for x, y, r in pts:
        A.append((2 * x, 2 * y, 1.0))
        b.append(x * x + y * y - r * r)
    M = [[sum(row[i] * row[j] for row in A) for j in range(3)] for i in range(3)]
    v = [sum(row[i] * bi for row, bi in zip(A, b)) for i in range(3)]
    for i in range(3):
        p = max(range(i, 3), key=lambda r: abs(M[r][i]))
        M[i], M[p] = M[p], M[i]
        v[i], v[p] = v[p], v[i]
        for r in range(i + 1, 3):
            f = M[r][i] / M[i][i]
            for c in range(i, 3):
                M[r][c] -= f * M[i][c]
            v[r] -= f * v[i]
    sol = [0.0, 0.0, 0.0]
    for i in (2, 1, 0):
        sol[i] = (v[i] - sum(M[i][j] * sol[j] for j in range(i + 1, 3))) / M[i][i]
    return sol[0], sol[1]


def b64(vals):
    vals = [max(-32768, min(32767, int(round(v)))) for v in vals]
    return base64.b64encode(struct.pack("<%dh" % len(vals), *vals)).decode("ascii")


def last_combat(samples):
    for smp in reversed(samples):
        if any(s.get("alive") and s.get("inCombat") for s in smp.get("ships") or []):
            return smp.get("at")
    return None


def build(rung, seed, step=2, enemy_step=4):
    path = newest(rung, seed)
    if not path:
        return None
    d = json.load(open(path))
    designs = [x.strip() for x in (d.get("escortDesigns") or "").split(",") if x.strip()]
    N = len(designs) or 1
    E = d.get("escorts") or []
    if not E:
        return None
    frames = len(E) // N
    if frames < 2:
        return None
    at = [E[i * N]["at"] for i in range(frames)]

    pts = [(E[i * N + h]["x"], E[i * N + h]["y"], E[i * N + h]["distance"])
           for i in range(0, frames, 5) for h in range(N) if E[i * N + h]["alive"]]
    px, py = trilat(pts) if len(pts) >= 3 else (0.0, 0.0)

    first = (d.get("attackFleetSamples") or [{}])[0].get("ships") or []
    mean_armor = statistics.mean([s.get("armor", 0) for s in first]) if first else 0
    mean_range = statistics.mean([s.get("maxRange", 0) for s in first]) if first else 0
    mean_speed = statistics.mean([s.get("maxSpeed", 0) for s in first]) if first else 0
    biggest = max(range(len(first)), key=lambda i: first[i].get("area", 0)) if first else -1

    idx = list(range(0, frames, step))
    ours = []
    for h in range(N):
        col = [E[i * N + h] for i in range(frames)]
        info = first[h] if h < len(first) else {}
        fired = []
        if not first:
            # no attack fleet: a loose hull is never sorted, so no flank test ran on it
            fired.append("loose ship: no fleet sort")
        else:
            if h == biggest:
                fired.append("command ship: largest grid")
            if info.get("armor", 0) >= mean_armor:
                fired.append("defence ≥ mean")
            if info.get("maxRange", 0) >= mean_range:
                fired.append("range ≥ mean")
            if not fired:
                fired.append("residual → left/right")
        death = next((c["at"] for c in col if not c["alive"]), None)
        ours.append({
            "design": info.get("design") or col[0].get("design") or "?",
            "flank": info.get("flank") or "",
            "stance": info.get("combat") or "",
            "cells": info.get("area", 0),
            "armor": round(info.get("armor", 0)),
            "maxRange": round(info.get("maxRange", 0)),
            "maxSpeed": round(info.get("maxSpeed", 0), 1),
            "state0": col[0].get("state") or "",
            "death": round(death, 1) if death is not None else None,
            "fired": ", ".join(fired),
            "x": b64([(col[i]["x"] - px) / 10 for i in idx]),
            "y": b64([(col[i]["y"] - py) / 10 for i in idx]),
            "hp": b64([col[i]["health"] * 100 for i in idx]),
            "f": b64([(1 if col[i]["alive"] else 0) | (2 if col[i]["state"] == "Combat" else 0)
                      for i in idx]),
        })

    theirs = []
    D = d.get("defenderSamples") or []
    if D:
        dn = len(D[0].get("ships") or [])
        jdx = list(range(0, frames, enemy_step))
        for j in range(dn):
            col = [D[i]["ships"][j] if j < len(D[i].get("ships") or []) else {}
                   for i in range(frames)]
            if not col[0]:
                continue
            death = next((at[i] for i, c in enumerate(col) if c and not c.get("alive")), None)
            theirs.append({
                "design": col[0].get("design") or "?",
                "flank": col[0].get("flank") or "",
                "cells": col[0].get("area", 0),
                "armor": round(col[0].get("armor", 0)),
                "death": round(death, 1) if death is not None else None,
                "r": b64([(col[i].get("distance") or 0) / 10 for i in jdx]),
                "hp": b64([(col[i].get("health") or 0) * 100 for i in jdx]),
                "f": b64([(1 if col[i].get("alive") else 0)
                          | (2 if col[i].get("state") == "Combat" else 0) for i in jdx]),
            })

    def flank_counts(samples, key="ships"):
        out = {f: 0 for f in FLANKS}
        for s in (samples or [{}])[0].get(key) or []:
            f = s.get("flank") or ""
            if f in out:
                out[f] += 1
        return out

    first_loss = {}
    for h in ours:
        if h["death"] is None:
            continue
        fl = h["flank"] or "?"
        first_loss[fl] = min(first_loss.get(fl, 1e9), h["death"])

    b3 = next((h for h in ours if "B3" in h["design"]), None)
    enemy_alive = sum(1 for t in theirs if t["death"] is None)
    return {
        "arm": rung,
        "seed": str(seed),
        "file": os.path.basename(path),
        "when": time.strftime("%Y-%m-%d %H:%M", time.localtime(os.path.getmtime(path))),
        "seconds": d.get("seconds"),
        "frames": len(idx),
        "step": step,
        "enemyStep": enemy_step,
        "enemyFrames": len(theirs[0]["r"]) if theirs else 0,
        "ours": ours,
        "theirs": theirs,
        "sum": {
            "sent": d.get("escortsSent") or N,
            "kept": d.get("escortsEnd") or 0,
            # enemy killed is read off the spawned-defender samples, not `defenderShipsEnd`:
            # that field counts `defenceFleet.Ships`, which empties two seconds into every
            # flight (F47), so it read 36 of 36 destroyed in arms that destroyed three
            "kills": max(0, (d.get("fleetShipsStart") or 0) - enemy_alive),
            "enemyStart": d.get("fleetShipsStart") or len(theirs),
            "enemyAlive": enemy_alive,
            "hp": round(d.get("escortsHpEnd") or 0, 2),
            "ourCombat": last_combat(d.get("attackFleetSamples") or []),
            "theirCombat": last_combat(D),
            "flanks": flank_counts(d.get("attackFleetSamples")),
            "endFlanks": flank_counts((d.get("attackFleetSamples") or [{}])[-1:]),
            "firstLoss": {k: round(v) for k, v in first_loss.items()},
            "meanArmor": round(mean_armor),
            "meanRange": round(mean_range),
            "meanSpeed": round(mean_speed, 1),
            "b3": {"cells": b3["cells"], "armor": b3["armor"]} if b3 else None,
        },
    }


# ---------------------------------------------------------------- page
CSS = """
:root{--bg:#14171c;--panel:#1b1f26;--ink:#e6e8ea;--dim:#8b949e;--line:#2b313a;
--gold:#ffd479;--link:#8ecbff;--ok:#8ad06a;--bad:#ff7a5c;--warn:#e0b34a;
--screen:#4ea1ff;--center:#ffd479;--left:#8ad06a;--right:#ff7a5c;--rear:#b58cff}
*{box-sizing:border-box}
body{margin:0;background:var(--bg);color:var(--ink);font:15px/1.6 Georgia,serif}
a{color:var(--link);text-decoration:none}a:hover{text-decoration:underline}
code{font:12.5px ui-monospace,monospace;color:#c9d1d9;background:#20252d;padding:0 3px;border-radius:3px}
.bar{position:sticky;top:0;z-index:9;background:rgba(20,23,28,.94);border-bottom:1px solid var(--line)}
.bar .in{max-width:1240px;margin:0 auto;padding:10px 28px;display:flex;gap:8px;flex-wrap:wrap;align-items:center}
.btn{display:inline-block;font:12px ui-monospace,monospace;padding:5px 12px;border:1px solid #3a424e;
border-radius:999px;background:var(--panel);color:var(--ink);cursor:pointer}
.btn:hover{border-color:var(--link);text-decoration:none}
.btn.on{border-color:#6b5a2b;background:#2a261b;color:var(--gold)}
.btn b{font-weight:normal}
.head{max-width:1240px;margin:0 auto;padding:34px 28px 6px}
h1{font-size:27px;margin:0 0 8px;line-height:1.25}
p.lede{color:var(--dim);max-width:82ch;margin:0 0 12px}
p{margin:0 0 10px}
.shell{display:grid;grid-template-columns:minmax(0,1fr) 340px;gap:36px;max-width:1240px;
margin:0 auto;padding:8px 28px 70px;align-items:start}
@media(max-width:980px){.shell{grid-template-columns:1fr;gap:26px}}
main{min-width:0}
h2{font-size:12.5px;margin:30px 0 10px;color:#c9d1d9;text-transform:uppercase;letter-spacing:1.2px;
font-family:ui-monospace,monospace}
table{border-collapse:collapse;width:100%;font:12.5px ui-monospace,monospace;margin:4px 0 12px}
th,td{text-align:left;padding:6px 9px;border-bottom:1px solid var(--line);vertical-align:top}
th{color:var(--dim);font-weight:normal}
td.n,.num{text-align:right;white-space:nowrap;color:var(--gold);font-variant-numeric:tabular-nums}
.note,.sub,.kicker{color:var(--dim);font-size:13px}
.facts{display:flex;gap:20px;flex-wrap:wrap;font:12px ui-monospace,monospace;color:#c9d1d9;
background:var(--panel);border:1px solid var(--line);border-radius:6px;padding:9px 13px;margin:14px 0 0}
.facts b{color:var(--gold);font-weight:normal}
aside{position:sticky;top:56px;background:var(--panel);border:1px solid var(--line);border-radius:8px;
padding:4px 16px 14px;max-height:calc(100vh - 80px);overflow:auto;font-size:13px}
@media(max-width:980px){aside{position:static;max-height:none}}
aside h2{margin:14px 0 6px}
aside a{display:block;padding:3px 0;border-bottom:1px solid #232a33;color:#c9d1d9}
aside a:last-child{border-bottom:0}
.ctl{display:flex;flex-direction:column;gap:8px;margin:6px 0 12px}
.ctl .row{display:flex;gap:6px;align-items:center;flex-wrap:wrap}
.lbl{font:11.5px ui-monospace,monospace;color:var(--dim);width:44px;text-transform:uppercase;letter-spacing:1px}
.mapbox{position:relative;border:1px solid var(--line);border-radius:8px;background:#0f1216;overflow:hidden}
canvas#map{display:block;width:100%;height:520px}
@media(max-width:700px){canvas#map{height:380px}}
.tip{position:absolute;pointer-events:none;background:#0b0e12;border:1px solid #3a424e;border-radius:6px;
padding:6px 9px;font:11.5px/1.5 ui-monospace,monospace;color:#e6e8ea;display:none;max-width:260px;z-index:5}
.legend{display:flex;gap:14px;flex-wrap:wrap;font:11.5px ui-monospace,monospace;color:var(--dim);margin:8px 0 0}
.legend i{display:inline-block;width:9px;height:9px;border-radius:50%;margin-right:5px;vertical-align:middle}
canvas.tl{display:block;width:100%;height:110px;border:1px solid var(--line);border-radius:8px;background:#0f1216}
.slider{flex:1;min-width:160px;accent-color:#ffd479}
input[type=range]{accent-color:#ffd479}
input[type=date]{background:#20252d;border:1px solid #3a424e;color:var(--ink);
font:12px ui-monospace,monospace;padding:3px 7px;border-radius:6px}
.tag{display:inline-block;font:11px ui-monospace,monospace;border:1px solid #3a424e;border-radius:999px;
padding:1px 7px;color:var(--dim);margin-left:6px}
.warnbox{border-left:2px solid var(--warn);padding:2px 0 2px 12px;color:#c9d1d9;font-size:13.5px;margin:10px 0}
.good{color:var(--ok)}.bad{color:var(--bad)}.warn{color:var(--warn)}
"""

BODY = """
<div class="head">
<h1>Fleet flights</h1>
<p class="lede">Two fleets, one planet, 900 seconds: scrub the fight and read where the sort put each
hull. Our fleet is drawn from its own world coordinates; the enemy is drawn on a ring at its true
range because the flight log records no bearing for it. The page opens on the newest flight and
shows only flights the current fleet flew &mdash; the logs from before the warp fix stay on disk for
the training corpus and are not built into this page.</p>
<div class="facts" id="facts"></div>
</div>
<div class="shell"><main>

<div class="ctl">
  <div class="row"><span class="lbl">arm</span><span id="arms"></span></div>
  <div class="row"><span class="lbl">seed</span><span id="seeds"></span></div>
  <div class="row"><span class="lbl">time</span>
    <button class="btn" id="play">&#9654; play</button>
    <input class="slider" id="scrub" type="range" min="0" max="100" value="0">
    <span id="tlabel" class="note">0 s</span></div>
  <div class="row"><span class="lbl">zoom</span>
    <input class="slider" id="zoom" type="range" min="4" max="40" value="40">
    <span id="zlabel" class="note">fit</span></div>
</div>

<div class="mapbox"><canvas id="map"></canvas><div class="tip" id="tip"></div></div>
<div class="legend" id="legend"></div>

<h2>Head count, second by second</h2>
<canvas class="tl" id="tl"></canvas>
<p class="note">Solid lines are our hulls alive on each flank; the grey area is enemy hulls alive
(0&ndash;36, right axis). The vertical line is the scrubbed second; click the strip to seek.</p>

<h2>What each arm did</h2>
<p class="note">One row per arm, that arm's own flights only &mdash; nothing is pooled across arms.
Kept is hulls alive at the end over hulls sent, with the spread across seeds in brackets.</p>
<div id="armsum"></div>

<h2>Who went where</h2>
<div id="roster"></div>

<h2>Every flight</h2>
<div id="flights"></div>

<h2>What this page can and cannot show</h2>
<ul>
<li><b>Exact:</b> every hull's design, flank, stance, cell count and armour; our hulls' positions to
the metre; who was alive at each second; the planet's position (solved from the range field, ~8 m
median residual).</li>
<li><b>Inferred:</b> the sort's reason, printed per hull as the four numbers it compares
(<code>ArmorMax+ShieldMax</code>, <code>WeaponsMaxRange</code>, <code>MaxSTLSpeed</code>,
<code>SurfaceArea</code>) against the fleet means &mdash; the same reading <code>sortcheck.py</code>
does.</li>
<li><b>Not sampled:</b> enemy bearing (drawn on a ring at true range), shots in flight, damage
attribution, and anything the flight log does not carry. Enemy <i>deaths and hp</i> are exact.</li>
<li><b>Build provenance:</b> the 180 s arms flew the Battleship anvil; the 900 s billet arm flew the
Dreadnought anvil. The badge under the arm selector names which hull each flight actually carried,
read from the sample's own <code>area</code> and <code>armor</code>, so the two are never compared
by accident.</li>
</ul>

</main><aside>
<h2>Selected flight</h2>
<div id="side"></div>
<h2>At this second</h2>
<div id="now"></div>
<h2>Read this first</h2>
<p class="note">Map tags read <b>flank, then billet</b>: <b>s</b>creen, <b>c</b>entre,
<b>L</b>eft, <b>R</b>ight, <b>r</b>ear - so <b>sB3</b> is a screen B3, <b>RB4p</b> a right-flank
B4p. No hover needed.</p>
<p class="note">A flank is a placement, not a job: the centre gets the command hull and every hull
that reaches the range mean, the screen is the one above the defence mean, and everything else falls
to left/right by list order. The screen is shot first because the formation puts it 1 km forward
&mdash; not because it is the toughest.</p>
<h2>Pages</h2>
<a href="index.html">Index</a>
<a href="ships.html">Ships</a>
<a href="skill.html">The skill</a>
<a href="data.html">Data</a>
</aside></div>
"""

JS = r"""
const DATA = /*__DATA__*/;
const COLOUR = {screen:'#4ea1ff', center:'#ffd479', left:'#8ad06a', right:'#ff7a5c', rear:'#b58cff'};
const ORDER = ['screen','center','left','right','rear'];
const LETTER = { 'FB B1 Flagship':'B1', 'FB B2 Battery':'B2', 'FB B3 Screen':'B3', 'FB B3p Plasma Screen':'B3p', 'FB B4 Flanker':'B4', 'FB B4p Flanker':'B4p', 'FB B4q Flanker':'B4q', 'FB G1 Generalist':'G1' };
// playback tag: flank first, then billet - sB3, cB1, LB4, RB4, rB5
const FLANK_TAG = { screen:'s', center:'c', left:'L', right:'R', rear:'r' };
const tag = h => (FLANK_TAG[h.flank] || '-') + (LETTER[h.design] || h.design.replace('FB ', '').replace(/ .*/, ''));
const $ = s => document.querySelector(s);
let flights = DATA.flights, sel = 0, frame = 0, playing = false, zoomKm = 0, last = 0;
// Every flight in DATA is current-fleet: the builder drops logs older than the warp fix, so there is
// no date filter here and nothing is pooled or hidden. The page opens on the newest flight.
sel = flights.reduce((a, f, i) => ((f.when || '') > (flights[a].when || '') ? i : a), 0);
const pool = () => flights.map((f, i) => ({ f, i }));

function dec(b64) {
  const s = atob(b64), a = new Int16Array(s.length >> 1);
  for (let i = 0; i < a.length; i++) a[i] = (s.charCodeAt(2*i) | (s.charCodeAt(2*i+1) << 8)) << 16 >> 16;
  return a;
}
function fmt(n, d) { return n == null ? '&ndash;' : Number(n).toFixed(d == null ? 0 : d); }

function flight() { return flights[sel]; }
function ours(f) { return f.ours.map(h => ({ ...h, X: dec(h.x), Y: dec(h.y), HP: dec(h.hp), F: dec(h.f) })); }
function theirs(f) { return f.theirs.map(h => ({ ...h, R: dec(h.r), HP: dec(h.hp), F: dec(h.f) })); }
const CACHE = {};

function load(i) { if (!CACHE[i]) CACHE[i] = { ours: ours(flights[i]), theirs: theirs(flights[i]) }; return CACHE[i]; }

// ------------------------------------------------------------------ controls
function chips(host, items, active, pick) {
  host.innerHTML = '';
  items.forEach((it, i) => {
    const b = document.createElement('button');
    b.className = 'btn' + (i === active ? ' on' : '');
    b.innerHTML = it;
    b.onclick = () => pick(i);
    host.appendChild(b);
  });
}

function renderControls() {
  const f = flight(), arms = DATA.arms, here = pool().filter(o => o.f.arm === f.arm);
  const seeds = here.map(o => o.f.seed);
  chips($('#arms'), arms.map(a => a.label + ' <b>' + a.seconds + 's</b>'),
        arms.findIndex(a => a.tag === f.arm), i => {
    const o = pool().find(o => o.f.arm === arms[i].tag);
    if (o) { sel = o.i; frame = Math.min(frame, flight().frames - 1); draw(); }
  });
  chips($('#seeds'), seeds, Math.max(0, seeds.indexOf(f.seed)), i => {
    const o = here.find(o => o.f.seed === seeds[i]);
    if (o) { sel = o.i; frame = Math.min(frame, flight().frames - 1); draw(); }
  });
}

// ------------------------------------------------------------------ map
function extent(f) {
  if (zoomKm) return zoomKm * 1000 / 10;   // 10 m units
  let m = 4000;
  for (const h of load(flights.indexOf(f)).ours)
    for (let i = 0; i < h.F.length; i++) m = Math.max(m, Math.hypot(h.X[i], h.Y[i]));
  return Math.max(m * 1.08, 6000);
}

function drawMap() {
  const cv = $('#map'), f = flight(), L = load(flights.indexOf(f));
  const dpr = window.devicePixelRatio || 1, W = cv.clientWidth, H = cv.clientHeight;
  if (cv.width !== Math.round(W*dpr) || cv.height !== Math.round(H*dpr)) { cv.width = Math.round(W*dpr); cv.height = Math.round(H*dpr); }
  const g = cv.getContext('2d');
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  g.clearRect(0, 0, W, H);
  const cx = W/2, cy = H/2, R = extent(f), k = Math.min(W, H)/2 / R * 0.94;
  const toPx = (x, y) => [cx + x*k, cy + y*k];

  // range rings
  g.strokeStyle = '#232c3a'; g.fillStyle = '#8b949e'; g.font = '10px ui-monospace,monospace';
  for (let km = 5; km <= R/100; km += 5) {
    g.beginPath(); g.arc(cx, cy, km*100*k, 0, 7); g.stroke();
    g.fillText(km + ' km', cx + km*100*k + 3, cy - 3);
  }
  // planet (size is not in the flight log: fixed marker, not to scale)
  g.beginPath(); g.arc(cx, cy, 7, 0, 7); g.fillStyle = '#2d3d52'; g.fill();
  g.strokeStyle = '#4a5e78'; g.stroke();
  g.fillStyle = '#8b949e'; g.fillText('planet', cx - 16, cy + 20);

  // enemy: true range, bearing not sampled
  const eF = Math.min(L.theirs[0] ? L.theirs[0].R.length - 1 : 0, Math.round(frame * f.step / f.enemyStep));
  L.theirs.forEach((h, j) => {
    const alive = h.F[eF] & 1, combat = h.F[eF] & 2;
    const a = j * 2.399963 + 0.6;
    const r = h.R[eF] * 10;                       // metres
    const [x, y] = toPx(r*Math.cos(a)/10, r*Math.sin(a)/10);
    g.beginPath(); g.arc(x, y, 2.4, 0, 7);
    if (!alive) { g.strokeStyle = '#3a424e'; g.stroke(); }
    else { g.fillStyle = combat ? (COLOUR[h.flank] || '#8b949e') : '#5b6470'; g.fill(); }
    if (combat && alive) { g.strokeStyle = 'rgba(255,255,255,.25)'; g.beginPath(); g.arc(x, y, 4.2, 0, 7); g.stroke(); }
  });

  // ours: trails then markers
  const H_ = L.ours, trail = 18;
  H_.forEach((h, i) => {
    if (f === null) return;
    const alive = h.F[frame] & 1;
    let started = false;
    g.beginPath();
    for (let t = Math.max(0, frame - trail); t <= frame; t++) {
      if (!(h.F[t] & 1)) break;
      const [x, y] = toPx(h.X[t], h.Y[t]);
      if (!started) { g.moveTo(x, y); started = true; } else g.lineTo(x, y);
    }
    if (started) { g.strokeStyle = (COLOUR[h.flank] || '#8b949e') + '55'; g.lineWidth = 2; g.stroke(); }
  });
  const tags = [];
  L.ours.forEach((h, i) => {
    const alive = h.F[frame] & 1, combat = h.F[frame] & 2;
    let t = frame;
    if (!alive) t = Math.max(0, Math.min(frame, Math.round((h.death || 0) / f.step)));
    const [x, y] = toPx(h.X[t], h.Y[t]);
    const rad = Math.max(3.2, Math.sqrt(h.cells) * 0.22);
    g.beginPath(); g.arc(x, y, rad, 0, 7);
    if (!alive) { g.strokeStyle = '#5b6470'; g.lineWidth = 1.4; g.stroke(); }
    else {
      g.fillStyle = COLOUR[h.flank] || '#8b949e'; g.fill();
      if (!combat) { g.strokeStyle = 'rgba(20,23,28,.85)'; g.lineWidth = 1.6; g.stroke(); }
      else if (combat) { g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 1.2; g.stroke(); }
    }
    tags.push({ x, y, rad, text: tag(h), alive, flank: h.flank });
  });
  // every hull is named on the map itself - flank letter then billet - so a frame can be read
  // without hovering; labels that would collide drop a line
  const boxes = [];
  g.textAlign = 'left'; g.font = 'bold 9px ui-monospace,monospace';
  for (const t of tags) {
    let lx = t.x + t.rad + 2, ly = t.y + 3;
    for (let pass = 0; pass < 8; pass++) {
      if (!boxes.some(b => Math.abs(b.x - lx) < 24 && Math.abs(b.y - ly) < 9)) break;
      ly += 9;
    }
    boxes.push({ x: lx, y: ly });
    g.lineWidth = 3; g.strokeStyle = 'rgba(10,12,16,.9)';
    g.strokeText(t.text, lx, ly);
    g.fillStyle = t.alive ? (COLOUR[t.flank] || '#dfe6ee') : '#5b6470';
    g.fillText(t.text, lx, ly);
  }
  g.lineWidth = 1;
  drawTL();
}

function drawTL() {
  const cv = $('#tl'), f = flight(), L = load(flights.indexOf(f));
  const dpr = window.devicePixelRatio || 1, W = cv.clientWidth, H = cv.clientHeight;
  if (cv.width !== Math.round(W*dpr) || cv.height !== Math.round(H*dpr)) { cv.width = Math.round(W*dpr); cv.height = Math.round(H*dpr); }
  const g = cv.getContext('2d'); g.setTransform(dpr,0,0,dpr,0,0); g.clearRect(0,0,W,H);
  const n = f.frames, pad = 6, x = i => pad + (W - 2*pad) * i/(n-1), y = v => H - 18 - (H - 30) * v/4;
  const yE = v => H - 18 - (H - 30) * v/36;
  g.strokeStyle = '#232c3a'; g.beginPath();
  for (let v = 0; v <= 4; v++) { g.moveTo(pad, y(v)); g.lineTo(W-pad, y(v)); } g.stroke();
  // enemy area
  g.beginPath(); g.moveTo(x(0), H-18);
  for (let i = 0; i < n; i++) {
    let a = 0; for (const h of L.theirs) { const j = Math.min(h.F.length-1, Math.round(i*f.step/f.enemyStep)); if (h.F[j] & 1) a++; }
    g.lineTo(x(i), yE(a));
  }
  g.lineTo(x(n-1), H-18); g.closePath(); g.fillStyle = 'rgba(139,148,158,.18)'; g.fill();
  ORDER.forEach(fl => {
    g.beginPath(); let pen = false;
    for (let i = 0; i < n; i++) {
      let c = 0; for (const h of L.ours) if (h.flank === fl && (h.F[i] & 1)) c++;
      const yy = y(c);
      if (!pen) { g.moveTo(x(i), yy); pen = true; } else g.lineTo(x(i), yy);
    }
    g.strokeStyle = COLOUR[fl]; g.lineWidth = 1.8; g.stroke();
  });
  g.strokeStyle = '#ffd479'; g.beginPath(); g.moveTo(x(frame), 4); g.lineTo(x(frame), H-18); g.stroke();
  g.fillStyle = '#8b949e'; g.font = '10px ui-monospace,monospace';
  g.fillText('0', pad, H-4); g.fillText((n-1)*f.step + ' s', W-pad-34, H-4);
  g.fillText('4 ours', W-pad-52, 14); g.fillText('36 enemy', W-pad-64, H-24);
}

// ------------------------------------------------------------------ tables
function roster() {
  const f = flight(), L = load(flights.indexOf(f)), s = f.sum;
  let h = '<table><tr><th>hull</th><th>flank</th><th>stance</th><th class="num">cells</th>' +
          '<th class="num">armour</th><th class="num">range</th><th class="num">speed</th>' +
          '<th class="num">died</th><th>why it landed there</th></tr>';
  const sorted = [...L.ours].sort((a, b) => ORDER.indexOf(a.flank) - ORDER.indexOf(b.flank) || b.cells - a.cells);
  for (const o of sorted) {
    const c = COLOUR[o.flank] || '#8b949e';
    h += `<tr><td>${tag(o)} <span class="note">${o.design}</span></td>` +
         `<td style="color:${c}">${o.flank || '&ndash;'}</td><td>${o.stance || '&ndash;'}</td>` +
         `<td class="num">${o.cells}</td><td class="num">${(o.armor/1000).toFixed(0)}k</td>` +
         `<td class="num">${(o.maxRange/1000).toFixed(1)}k</td><td class="num">${o.maxSpeed}</td>` +
         `<td class="num">${o.death == null ? 'alive' : o.death + ' s'}</td>` +
         `<td class="note">${o.fired}</td></tr>`;
  }
  h += '</table>';
  h += `<p class="note">Fleet means: defence ${(s.meanArmor/1000).toFixed(0)}k, range ` +
       `${(s.meanRange/1000).toFixed(1)}k m, speed ${s.meanSpeed}. The command hull is the largest ` +
       `grid that can take fleet orders; it is sent to the centre before any other test.</p>`;

  const byFlank = {};
  for (const t of L.theirs) (byFlank[t.flank || 'no flank'] = byFlank[t.flank || 'no flank'] || []).push(t);
  h += '<h3>Enemy, by flank</h3><table><tr><th>flank</th><th class="num">hulls</th>' +
       '<th class="num">lost</th><th>designs</th></tr>';
  for (const k of ['screen','center','left','right','rear','no flank']) {
    const g = byFlank[k]; if (!g) continue;
    const ds = {}; g.forEach(t => ds[t.design] = (ds[t.design] || 0) + 1);
    h += `<tr><td style="color:${COLOUR[k] || '#8b949e'}">${k}</td><td class="num">${g.length}</td>` +
         `<td class="num">${g.filter(t => t.death != null).length}</td>` +
         `<td class="note">${Object.entries(ds).map(([d,n]) => n + '× ' + d).join(', ')}</td></tr>`;
  }
  h += '</table><p class="note">A defender with an empty flank label was never requisitioned into ' +
       'the defence fleet, so the sort never placed it. It still fights.</p>';
  $('#roster').innerHTML = h;
}

function flightsTable() {
  const shown = pool();
  let h = `<p class="note">${shown.length} flights, all flown by the current fleet. The pre-fix logs ` +
          `stay in <code>data/</code> as training data and are not built into this page.</p>` +
          '<table><tr><th>arm</th><th>flown</th><th class="num">seed</th><th class="num">kept</th>' +
          '<th class="num">kills</th><th class="num">hp</th><th class="num">last combat</th>' +
          '<th>flanks sent</th><th>B3 carried</th></tr>';
  for (const o of shown) {
    const f = o.f, s = f.sum, fl = ORDER.map(k => s.flanks[k]).join('/');
    const b3 = s.b3 ? (s.b3.cells + ' cells, ' + (s.b3.armor/1e6).toFixed(2) + 'M') : '&ndash;';
    h += `<tr><td><a href="#" data-i="${o.i}">${f.arm}</a></td>` +
         `<td class="note">${(f.when || '').slice(0, 16)}</td><td class="num">${f.seed}</td>` +
         `<td class="num">${s.kept}/${s.sent}</td><td class="num">${s.kills}</td>` +
         `<td class="num">${s.hp}</td><td class="num">${s.ourCombat == null ? 'still fighting' : Math.round(s.ourCombat) + ' s'}</td>` +
         `<td class="note">${fl}</td><td class="note">${b3}</td></tr>`;
  }
  h += '</table>';
  $('#flights').innerHTML = h;
  $('#flights').querySelectorAll('a[data-i]').forEach(a => a.onclick = e => {
    e.preventDefault(); sel = +a.dataset.i; frame = Math.min(frame, flight().frames-1); draw();
  });
}

// ------------------------------------------------------------------ side + facts
function side() {
  const f = flight(), s = f.sum;
  const first = ORDER.filter(k => s.firstLoss[k] != null).map(k => `${k} ${s.firstLoss[k]}s`).join(', ');
  $('#side').innerHTML =
    `<p><b>${f.arm}</b> seed <b>${f.seed}</b><br><span class="note">${f.file}</span></p>` +
    `<p>kept <b>${s.kept}/${s.sent}</b> &middot; killed <b>${s.kills}</b> of ${s.enemyStart}` +
    `<br>hp ${s.hp} &middot; enemy alive ${s.enemyAlive}</p>` +
    `<p class="note">first loss by flank: ${first || 'none'}</p>` +
    `<p class="note">our last hull in combat: ${s.ourCombat == null ? 'never left' : Math.round(s.ourCombat) + ' s'}` +
    `<br>enemy's: ${s.theirCombat == null ? 'still fighting' : Math.round(s.theirCombat) + ' s'}</p>`;
  $('#facts').innerHTML = `<span>flights <b>${flights.length}</b></span>` +
    `<span>arms <b>${DATA.arms.length}</b></span>` +
    `<span>sample <b>${f.step} s</b></span>` +
    `<span>generated <b>${DATA.generated}</b></span>`;
}

function nowStats() {
  const f = flight(), L = load(flights.indexOf(f)), s = f.sum;
  const living = L.ours.filter(h => h.F[frame] & 1);
  const eF = Math.min(L.theirs[0] ? L.theirs[0].F.length - 1 : 0, Math.round(frame * f.step / f.enemyStep));
  const eAlive = L.theirs.filter(h => h.F[eF] & 1).length;
  const hp = living.length ? living.reduce((a, h) => a + h.HP[frame], 0) / living.length : null;
  $('#now').innerHTML =
    `<p>t <b>${Math.round(frame * f.step)} s</b> &middot; ours alive <b>${living.length}</b>/${s.sent}` +
    ` &middot; enemy alive <b>${eAlive}</b>/${s.enemyStart}</p>` +
    `<p>killed so far <b>${s.enemyStart - eAlive}</b> &middot; in Combat <b>${L.ours.filter(h => h.F[frame] & 2).length}</b></p>` +
    `<p class="note">our hp at this second: ${hp == null ? '&ndash;' : hp.toFixed(0) + ' % mean of survivors'}` +
    ` (${living.reduce((a, h) => a + h.HP[frame], 0).toFixed(0)} % of a full ten)</p>` +
    `<p class="note">end of flight: kept ${s.kept}/${s.sent}, killed ${s.kills} of ${s.enemyStart}</p>`;
}

function armSummary() {
  const by = {};
  for (const o of pool()) (by[o.f.arm] = by[o.f.arm] || []).push(o.f);
  if (!Object.keys(by).length) { $('#armsum').innerHTML = '<p class="note">No flight.</p>'; return; }
  const mean = a => a.reduce((x, y) => x + y, 0) / a.length;
  const rng = a => a.length > 1
    ? `<span class="note"> (${Math.min(...a).toFixed(0)}&ndash;${Math.max(...a).toFixed(0)})</span>` : '';
  let h = '<table><tr><th>arm</th><th class="num">flights</th><th>flown</th>' +
          '<th class="num">kept</th><th class="num">killed</th><th class="num">hp end</th></tr>';
  const order = DATA.arms.map(a => a.tag).filter(t => by[t]);
  const rest = Object.keys(by).filter(t => order.indexOf(t) < 0);
  for (const arm of order.concat(rest)) {
    const g = by[arm];
    const kept = g.map(f => f.sum.kept / Math.max(1, f.sum.sent) * 100);
    const kills = g.map(f => f.sum.kills);
    const hp = g.map(f => f.sum.hp);
    const when = g.map(f => f.when || '').sort()[0];
    h += `<tr><td><a href="#" data-arm="${arm}">${arm}</a> <span class="note">${g[0].label || ''}</span></td>` +
         `<td class="num">${g.length}</td><td class="note">${when.slice(0, 10)}</td>` +
         `<td class="num">${mean(kept).toFixed(0)} %${rng(kept)}</td>` +
         `<td class="num">${mean(kills).toFixed(1)}${rng(kills)}</td>` +
         `<td class="num">${mean(hp).toFixed(1)}</td></tr>`;
  }
  h += '</table>';
  $('#armsum').innerHTML = h;
  $('#armsum').querySelectorAll('a[data-arm]').forEach(a => a.onclick = e => {
    e.preventDefault();
    const i = flights.findIndex(f => f.arm === a.dataset.arm);
    if (i >= 0) { sel = i; frame = Math.min(frame, flight().frames - 1); draw(); }
  });
}

function legend() {
  $('#legend').innerHTML = ORDER.map(k => `<span><i style="background:${COLOUR[k]}"></i>${k}</span>`).join('') +
    '<span><i style="background:#8b949e"></i>enemy (hollow = dead)</span>' +
    '<span>filled enemy ring = in Combat</span>' +
    '<span>our marker: dim ring = not in Combat</span>';
}

// ------------------------------------------------------------------ time
function drawFrame() {
  const f = flight();
  frame = Math.max(0, Math.min(frame, f.frames - 1));
  $('#scrub').max = f.frames - 1;
  $('#scrub').value = frame;
  $('#tlabel').textContent = Math.round(frame * f.step) + ' s';
  drawMap();
  nowStats();
}

function draw() {           // selection changed: rebuild the panels too
  renderControls(); side(); roster(); armSummary(); flightsTable(); drawFrame();
}

function tick(ts) {
  if (!playing) return;
  if (!last) last = ts;
  if (ts - last > 1000 / 12) {
    last = ts;
    frame += 2;                                  // 2 frames = 4 s at the default 2 s sample
    if (frame >= flight().frames - 1) { frame = flight().frames - 1; playing = false; $('#play').innerHTML = '&#9654; play'; }
    drawFrame();
  }
  requestAnimationFrame(tick);
}

// ------------------------------------------------------------------ boot
$('#play').onclick = () => {
  playing = !playing;
  $('#play').innerHTML = playing ? '&#10074;&#10074; pause' : '&#9654; play';
  if (playing && frame >= flight().frames - 2) frame = 0;
  last = 0; requestAnimationFrame(tick);
};
$('#scrub').oninput = e => { frame = +e.target.value; drawFrame(); };
$('#zoom').oninput = e => {
  const v = +e.target.value;
  zoomKm = v >= 40 ? 0 : v;
  $('#zlabel').textContent = zoomKm ? zoomKm + ' km' : 'fit';
  drawMap();
};
$('#tl').onclick = e => {
  const r = e.target.getBoundingClientRect();
  const t = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width));
  frame = Math.round(t * (flight().frames - 1)); drawFrame();
};
// hover
$('#map').onmousemove = e => {
  const cv = e.target, r = cv.getBoundingClientRect(), f = flight(), L = load(flights.indexOf(f));
  const W = cv.clientWidth, H = cv.clientHeight, R = extent(f), k = Math.min(W, H)/2 / R * 0.94;
  const mx = e.clientX - r.left - W/2, my = e.clientY - r.top - H/2;
  let best = null, bd = 16;
  L.ours.forEach(h => {
    const dx = h.X[frame]*k - mx, dy = h.Y[frame]*k - my, d = Math.hypot(dx, dy);
    if (d < bd) { bd = d; best = { h, kind: 'ours' }; }
  });
  const eF = Math.min(L.theirs[0] ? L.theirs[0].R.length-1 : 0, Math.round(frame*f.step/f.enemyStep));
  L.theirs.forEach((h, j) => {
    const a = j*2.399963 + 0.6, x = h.R[eF]*Math.cos(a)*k, y = h.R[eF]*Math.sin(a)*k;
    const d = Math.hypot(x - mx, y - my);
    if (d < bd) { bd = d; best = { h, kind: 'theirs', j }; }
  });
  const tip = $('#tip');
  if (!best) { tip.style.display = 'none'; return; }
  const h = best.h, alive = best.kind === 'ours' ? (h.F[frame]&1) : (h.F[eF]&1);
  const hp = best.kind === 'ours' ? h.HP[frame] : h.HP[eF];
  tip.innerHTML = `<b>${h.design}</b><br>${best.kind === 'ours' ? 'flank ' + (h.flank||'-') + ' &middot; ' + h.stance : 'enemy &middot; flank ' + (h.flank||'none')}` +
    `<br>hp ${hp}% &middot; ${alive ? 'alive' : 'dead'}` + (h.death != null ? ` &middot; died ${h.death}s` : '');
  tip.style.display = 'block';
  tip.style.left = Math.min(W - 200, e.clientX - r.left + 14) + 'px';
  tip.style.top = Math.max(0, e.clientY - r.top - 34) + 'px';
};
$('#map').onmouseleave = () => { $('#tip').style.display = 'none'; };
window.addEventListener('resize', () => drawFrame());
legend();
zoomKm = 0; $('#zoom').value = 40;
frame = Number(DATA.startFrame || 0);
draw();
"""


def page(data):
    import datetime
    data["generated"] = datetime.date.today().isoformat()
    return ("<!doctype html>\n<html lang=\"en\"><head><meta charset=\"utf-8\">"
            "<meta name=\"viewport\" content=\"width=device-width,initial-scale=1\">"
            "<title>Fleet flights &mdash; StarDrive ship lab</title><style>" + CSS + "</style></head><body>"
            "<nav class=\"bar\"><div class=\"in\">"
            "<a class=\"btn on\" href=\"fleet.html\">Fleet</a>"
            "<a class=\"btn\" href=\"index.html\">Index</a>"
            "<a class=\"btn\" href=\"ships.html\">Ships</a>"
            "<a class=\"btn\" href=\"skill.html\">The skill</a>"
            "<a class=\"btn\" href=\"data.html\">Data</a>"
            "<a class=\"btn\" href=\"https://github.com/crunchygremlin/stardrive-ship-lab\">Repository &nearr;</a>"
            "</div></nav>" + BODY +
            "<script>" + JS.replace("/*__DATA__*/", json.dumps(data, separators=(",", ":"))) + "</script>"
            "</body></html>\n")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--out", default=os.path.expanduser("~/Code/stardrive-ship-lab/fleet.html"))
    ap.add_argument("--arms", nargs="*", default=[a[0] for a in ARMS])
    ap.add_argument("--seeds", nargs="*")
    ap.add_argument("--data", default=None, help="fleet-lab data dir (default: the lab's own)")
    ap.add_argument("--step", type=int, default=2)
    ap.add_argument("--enemy-step", type=int, default=4)
    a = ap.parse_args()
    global DATA
    if a.data:
        DATA = os.path.abspath(a.data)

    seeds = a.seeds or ["12345", "777", "1111", "2222", "3333", "4242", "9"]
    arms, flights = [], []
    for tag, label, seconds in ARMS:
        if tag not in a.arms:
            continue
        built = []
        for seed in seeds:
            # The page shows the current fleet only. A pre-fix log stays on disk (and stays
            # registered in ARMS) as corpus for the neural-net work; it is never rendered, and it is
            # skipped on its timestamp so no pre-fix file is parsed at all.
            path = newest(tag, seed)
            if not path:
                continue
            flown = time.strftime("%Y-%m-%d %H:%M", time.localtime(os.path.getmtime(path)))
            if flown < WARP_FIX:
                print(f"  {tag} {seed}: skipped, flown {flown} (before {WARP_FIX})")
                continue
            f = build(tag, seed, a.step, a.enemy_step)
            if not f:
                continue
            f["label"] = label
            built.append(f)
            print(f"  {tag} {seed}: {f['sum']['kept']}/{f['sum']['sent']} kept, "
                  f"{f['sum']['kills']} killed, {len(f['ours'])} ours, {len(f['theirs'])} enemy")
        if built:
            arms.append({"tag": tag, "label": label, "seconds": seconds})
            flights.extend(built)
    if not flights:
        raise SystemExit("no flights found")
    # start on the newest flight, scrubbed to the first shot-free second
    data = {"arms": arms, "flights": flights, "startFrame": 0}
    html = page(data)
    os.makedirs(os.path.dirname(os.path.abspath(a.out)), exist_ok=True)
    open(a.out, "w", encoding="utf-8").write(html)
    print(f"wrote {a.out} ({len(html)/1e6:.2f} MB, {len(flights)} flights)")


if __name__ == "__main__":
    main()
