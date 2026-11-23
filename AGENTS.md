# ~/Code — project hub

This directory is a git repo that tracks only the meta layer. Every subfolder is
its own repo, and plain `git` here never reaches them.

## At the start of a session

1. Read `PROJECTS.md` for branch, dirty count and newest file per project.
2. Read `memory/<project>.md` for what the generator cannot know.
3. Refresh the dashboard after work: `~/Code/projects.sh > ~/Code/PROJECTS.md`.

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

- `~/Code` has a private remote: `crunchygremlin/ProjectManager` (`origin`).
  Committing here does not push; push deliberately.
- Anything not explicitly un-ignored in `.gitignore` stays out of this repo, so
  sub-repos never become gitlinks.
- Memory entries are facts and dates, newest at the top; delete what is settled.
- Skills in `skills/` are installed by symlink into `~/.agents/skills/`.
