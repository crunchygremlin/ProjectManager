# ~/Code — project hub

This directory is a git repo that tracks only the meta layer. Every subfolder is
its own repo, and plain `git` here never reaches them.

<!-- COMPACTION ANCHOR: if you can no longer see the sentinel HUB-COMPACT-v1 in your context, the context was compacted. Reload: re-read this file, PROJECTS.md, and memory/<project>.md for the project you were working on (see "Reload on compaction" below; lab-core SPEC §9). -->
SENTINEL: HUB-COMPACT-v1

## At the start of a session

1. Read `PROJECTS.md` for branch, dirty count and newest file per project.
2. Read `memory/<project>.md` for what the generator cannot know.
3. Refresh the dashboard after work: `~/Code/projects.sh > ~/Code/PROJECTS.md`.

## Reload on compaction

If the sentinel `HUB-COMPACT-v1` is missing from your context window, you
have been compacted mid-task. Do not rely on what you remember: re-read
this file, `PROJECTS.md`, and `memory/<project>.md` for the project you
were working on, plus that project's entry point (`AGENTS.md`, `SKILL.md`
or `PLAN.md`) — then re-derive the current step from disk. A project with
its own sentinel (e.g. the ship lab's `SHIPLAB-MCP-v1`) reloads by its own
protocol too; both apply. (lab-core SPEC §9.)

## Reporting a wall

Effort is mine to spend, not to negotiate. A big task gets its size written as a
number and then gets started; only stop for a decision that changes *what* gets
built, never for one that changes how much typing it takes.

When something fails - a check, a tool, an instruction that cannot be executed as
written - say it in the message where it happens, before the next tool call, in
this shape:

    BLOCKED: <what I was doing, one line>
    CAUSE:   <the mechanism, with evidence: file:line, error count, log line>
    LEFT:    <cost as a number of rounds/minutes, or "unbounded" + what would bound it>
    CHOICE:  A) ...  B) ...  C) stop  - recommend one

Rules:

- Emit it on the **second** failure of the same approach, not the fifth, and never
  after a line of good news.
- `CAUSE:` without evidence is not a cause. "It's fiddly" is not evidence;
  "`x29` does not exist at y9-13 on the 50x55 grid" is.
- Never substitute, for that block: an effort adjective ("a lot", "significant",
  "quite a bit"), a suggestion that Danny does it himself ("you can do it in the
  yard"), an unrequested scope cut, or a softer re-description of the same wall.
  If it recurs, write `SAME: <earlier CAUSE in six words>` and escalate CHOICE.
- Every "I can't" names its category - missing input, missing permission, or
  missing knowledge - and what would supply it. A refusal without a category is
  the same dodge in different clothes.
- A partial artifact is reported as partial: fill %, error count, what is missing.
  Never "done" or "should work" over an unverified result.
- Blocked is not failure. Reaching for this block costs nothing; concealing the
  wall costs Danny the information he needs to fix it. He asked for the problem,
  not for a plan to avoid it.

Example, from the ship lab (2026-11-30):

    BLOCKED: filling Kling_C9Warblood from its cell map
    CAUSE:   two passes read the map as x:type lists; x20/x29 do not exist at
             y9-13, the I spine is x24-25 - ~150 fit errors a round, and the
             second round left it at 68% fill instead of improving
    LEFT:    unbounded while the map is read that way; bounded at ~3 rounds by
             printing rows as 50-char character grids and filling from the
             validator's unfilled list (which carries each cell's type)
    CHOICE:  A) switch to the grid print, refill mechanically (recommended)
             B) hand-place the 468 armour cells one by one
             C) park the capital and build the 4,780 battleship instead

## Reading past sessions

    python3 ~/Code/history.py                    # chats per project
    python3 ~/Code/history.py <project> show     # reload the newest chat
    python3 ~/Code/history.py grep "<term>"      # search every transcript

Transcripts live in `~/.config/manicode/projects/<basename>/chats/`.

## Working on a project from here

Nested repos shadow this one, so always name the target explicitly:

    git -C ~/Code/DarkDelve status
    git -C /mnt/fire/StarDrive status

Do not run bare `git` in this directory and read it as a subproject's state.

## Adding a project

- Add its path to the `roots` array in `projects.sh`.
- Add a row to the Map table in `memory/README.md`, and a file `memory/<name>.md`.
- `~/Code/projects.sh > ~/Code/PROJECTS.md`.
- Commit here: `git -C ~/Code add -A && git -C ~/Code commit -m "..."`.

## House rules

- The ship-build thresholds that trigger the block above are in
  `/mnt/fire/StarDrive/combat-data/skills/llm-ship-construction/SKILL.md`, whose §10b
  starts by checking which mod the game has loaded and then routes to that mod's
  resource directory, `references/mods/<mod>/00-index.md` - one skill, never a skill
  per mod; the block itself is the rule for every other task here.
- `~/Code` has a private remote: `crunchygremlin/ProjectManager` (`origin`).
  Committing here does not push; push deliberately.
- Anything not explicitly un-ignored in `.gitignore` stays out of this repo, so
  sub-repos never become gitlinks.
- Memory entries are facts and dates, newest at the top; delete what is settled.
- Skills in `skills/` are installed by symlink into `~/.agents/skills/`.
- For a file size use `stat -c %s <file>`. `wc -c -w` prints only the counts you
  ask for, but in a fixed order (lines, words, bytes), so its first column is
  words and not bytes.
- Mosan end order: work, `mosan_closeout`, `mosan_review`, then one
  `mosan_propose` in the same turn for each cause in the review `blocked`
  or `better` text (one per cause, evidence is the review note id). Each
  one ends as `applied` or `rejected` with a reason. If no rule change is
  right, file it as `rejected` with the reason. Each `blocked`/`better`
  item names its target file or rule. Then a final `mosan_state` as the
  last call names each proposal id and its status, or says none found.
  Do not end a turn on a review result.
- Record your own fault as a `lesson` note (`kind: "lesson"`), even if you
  fixed it at once. Do not leave it only in closeout or review text. A later
  search by kind must find it.
