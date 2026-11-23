---
name: project-manager
description: Create or adopt a project under ~/Code and wire it into the hub - registers it in projects.sh, the memory Map table, a memory note and history.py, regenerates the dashboard, then commits and pushes. Use when starting a project, cloning one in, or retiring one.
---

# project-manager

`~/Code` is the hub. It is a git repo that tracks **only** the meta layer; every
subfolder is its own repo. "Registering" a project means teaching four separate
lists about it, then regenerating the one file that is derived.

Never invent a new registry. There are exactly these four:

| file | what you add | why |
|---|---|---|
| `projects.sh` | one line in the `roots` array | drives the generated dashboard |
| `memory/README.md` | one row in the Map table | makes saying the name in chat resolve to a path |
| `memory/<name>.md` | a new note file | what the generator cannot know |
| `history.py` | one entry in `MAP` | lets `history.py <name>` find its chats |

And one derived file: `PROJECTS.md` is **generated**, never hand-edited.

## 1. The project itself

New project, or adopt an existing one by cloning into `~/Code/<name>`:

    NAME=myproject
    mkdir -p "$HOME/Code/$NAME" && git -C "$HOME/Code/$NAME" init -b main

The folder name is the identity everywhere: chat-history directories, shadowbrain
repo namespaces and `history.py` all key on the **basename**. It must be unique in
the hub — two `pixel-dungeon` directories silently share one chat history and one
memory namespace, which is why the duplicate was deleted rather than renamed into
place.

Keep projects **one level deep**. `.agents/mcp.json` is inherited from `cwd` and
`cwd/..` only, so a config at `~/Code/.agents/` reaches `~/Code/Foo` but never
`~/Code/pd/Foo`.

## 2. Register it in the two scripted lists

`projects.sh` reads its own `roots` array, and `history.py` keeps its own `MAP`.
Both insert cleanly at the top of their literal:

    python3 - "$NAME" <<'PY'
    import sys, pathlib
    name = sys.argv[1]
    hub = pathlib.Path.home() / "Code"

    p = hub / "projects.sh"; t = p.read_text()
    line = f'  "$HOME/Code/{name}"\n'
    if line not in t:
        p.write_text(t.replace('roots=(\n', 'roots=(\n' + line, 1))
        print("projects.sh: added root")

    p = hub / "history.py"; t = p.read_text()
    line = f'    "{name}": "~/Code/{name}",\n'
    if line not in t:
        p.write_text(t.replace('MAP = {\n', 'MAP = {\n' + line, 1))
        print("history.py: added MAP entry")
    PY

Quote the root as `"$HOME/Code/<name>"` — `projects.sh` rewrites `$HOME` to `~` for
display, and an unquoted path with a space breaks the array.

## 3. Register it in the two human lists

Add a row to the Map table in `memory/README.md`, keeping the column order:

    | <name> | `~/Code/<name>` | `<owner>/<repo>`, branch `<branch>` | `<name>.md` |

Then create `memory/<name>.md` with a `# <name>` heading followed by the path, the
remote and the branch. Start it with what you know now; do not leave it empty and do
not copy in facts `PROJECTS.md` already computes (branch, dirty counts, newest file).

## 4. Regenerate, then verify

    ~/Code/projects.sh > ~/Code/PROJECTS.md
    bash -n ~/Code/projects.sh
    python3 -m py_compile ~/Code/history.py
    ~/Code/projects.sh | grep -F '<name>'          # row present, not "(no git)"
    python3 ~/Code/history.py                      # name listed, no "unknown project"

`projects.sh` prints `(no commits)` for an empty repo and that is correct, not a bug.
A path that does not exist is skipped silently by `[ -d "$r" ] || continue`, so a
typo'd root produces no error and no row — grep for the name to catch it.

## 5. Commit and push

`PROJECTS.md`, the scripts and the notes are all tracked; nothing else in the hub is
un-ignored by `.gitignore`, so sub-repos never become gitlinks:

    git -C ~/Code add -A
    git -C ~/Code commit -m "Register <name> in the hub"
    git -C ~/Code push

The hub has a private remote (`crunchygremlin/ProjectManager`). Committing does **not**
push; push deliberately.

## 6. Optional but usual

- **Memory entry.** Add a shadowbrain entry for the new project if there is a fact
  worth recalling — see the `memory-seed` skill. `repo: code`, `topic: <name>`.
- **Project skill.** If the project needs its own skill, put the canonical copy in
  `~/Code/skills/<name>/SKILL.md` and symlink it to `~/.agents/skills/<name>`.
  Skills are **never** inherited from a parent, so the symlink is the only way a
  session started in that project can see it. Frontmatter `name` must equal the
  directory name, matching `^[a-z0-9]+(-[a-z0-9]+)*$`, or the skill is dropped.

## Retiring a project

The exact reverse, and check for unique work first (`git -C <path> status`,
`stash list`, `rev-list --count origin/<b>..HEAD`). Then: remove the `roots` line,
the Map row, the `memory/<name>.md` file and the `MAP` entry; delete the directory;
regenerate; commit; push. Leave a dated line in the memory note only if the deletion
record matters — the hub is not an archive.

## Traps

- Never run bare `git` in `~/Code` and read it as a subproject's state; nested repos
  shadow it. Always `git -C`.
- `PROJECTS.md` is generated. Hand edits disappear on the next run.
- Delete a settled Map row rather than leaving it to rot; a Map row pointing at a
  missing path is worse than no row, because `history.py` will still resolve it.
