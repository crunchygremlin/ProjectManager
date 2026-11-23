---
name: session-history
description: Read and search past Freebuff chats stored on this machine - list a project's chats, reload a session into context, or grep every transcript for where something was installed or decided.
---

# session-history

Every Freebuff chat on this machine is already on disk. Read it instead of asking
the user to remember, and instead of guessing what a past session concluded.

## Load or list sessions

    python3 ~/Code/history.py                    # every project, one row per chat
    python3 ~/Code/history.py darkdelve           # chats for one project
    python3 ~/Code/history.py darkdelve show      # newest chat: first prompt + tail
    python3 ~/Code/history.py darkdelve show 2 --chars 1200 --last 8
    python3 ~/Code/history.py darkdelve show --json

`--chars` caps each message, `--last` sets how many tail messages print, `--json`
emits the flattened records for piping. Unknown project name and out-of-range
index both exit 1.

## Search every session at once

    python3 ~/Code/history.py grep "shadowbrain"
    python3 ~/Code/history.py grep "curl -fsSL" --limit 40

Prints `project  chat-timestamp  #record  role: ...snippet...`, case-insensitive,
one line per matching record, newest chat first. This is the way to answer "where
did I install X", "which session decided Y", "what did we conclude about Z".

## Where it lives

    ~/.config/manicode/projects/<basename of project path>/chats/<ISO time>/
      chat-meta.json      messageCount, firstPrompt, messagesSize
      chat-messages.json  the transcript: [{id, variant, content, blocks, timestamp}]
      log.jsonl           client debug log - not conversation, ignore it
      run-state.json      agent run state, not parsed

- The state directory is chosen by the folder **basename**, not by
  `.freebuff/project-id`. A moved repo keeps its history; a renamed one strands it;
  two checkouts with the same basename share one directory.
- Assistant prose usually lives in `blocks`, not `content`. `history.py` flattens
  both — do not read `content` alone and conclude a session was empty.
- Individual transcripts can be 100M+. Search with `grep`, load with `show`, and
  only parse a whole file when you need all of it.

## Rules

- Transcripts are read-only evidence. Never edit, move or delete them. If a
  transcript is missing or will not parse, say so; do not write anything into the
  history directory to "fix" it.
- A hit is not proof of action. Old sessions quote their own web results and my
  reasoning, so `grep "basic-memory"` can match a discussion that installed
  nothing. Before claiming something is installed, check the transcript for a
  command result, or check the machine (`command -v`, `~/.agents/mcp.json`).
- Quote the session directory name in findings so the user can reopen that chat
  from `/history`.
