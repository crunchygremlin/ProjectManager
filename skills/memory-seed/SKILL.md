---
name: memory-seed
description: Seed or refresh the shadowbrain memory database from the ~/Code/memory markdown notes - one entry per fact, written through the MCP tools because the CLI is locked out whenever a session server is running.
---

# memory-seed

Two stores claim to hold memory on this machine. Know which one you are writing to.

- `~/Code/memory/*.md` — canonical, hand-written, in the hub repo. `README.md` holds
  the conventions and the project Map table; one file per project.
- shadowbrain — `~/.shadowbrain/db`, queryable from any project through the
  `shadowbrain` MCP server (`memory_put`, `memory_search`, `memory_list`,
  `memory_audit`, `memory_forget`).

Markdown is written by a person. The DB is written by agents. Seeding copies facts
from the first to the second so that `memory_search` returns something real.

## Write through the MCP, not the CLI

`shadowbrain serve` holds `~/.shadowbrain/serve.lock` for as long as a session's
server is alive, and the store is single-writer. Any second process fails:

    ✗ DB_LOCKED: another shadowbrain process holds the database lock (pid NNN)

That covers `shadowbrain import`, `audit`, `export` and even `repo list` — the whole
CLI, whenever a session is open. `shadowbrain status` still works because it reads
the entry count off disk.

So seed with the MCP tools. There is no lock conflict, because the request goes to
the process that already holds the lock.

Use the CLI only when no session is running:

    shadowbrain export /tmp/sb.jsonl          # see the real entry shape
    shadowbrain import seed.jsonl --merge     # --merge, or it REPLACES the whole DB

`import` runs the same secret/PII/adversarial scans as `memory_put`; a failing entry
is refused, the rest still land, and the exit code is 1. `--unsafe` skips the scans
and is only for restoring your own backup.

## One entry per fact

    repo: code          # always pass it; otherwise the namespace follows the session cwd
    topic: <project>    # stardrive | darkdelve | scratch | pixel-dungeon | kit | hub | freebuff
    kind:               # decision | pattern | anti_pattern | gotcha | dead_end |
                        # convention | integration | deployment | glossary | todo
    title:              # <= 200 chars, and a claim, not a subject line
    body:               # <= 60000 chars, prose with dates and paths
    confidence:         # 0..1

Choose the kind deliberately: `gotcha` outranks `pattern` when retrieval ties, and
`todo` marks a live blocker. Retrieval is BM25 plus embeddings over title and body,
so a title like "build notes" is a fact nobody will ever find — write "the build is
stale, not current".

## What belongs in the DB

Only what `PROJECTS.md` cannot compute. The dashboard already reports branch, dirty
count, untracked count and newest file per project; re-seeding those is noise that
goes stale within the hour.

Good: why a decision was made, what is half-finished, which copy of a repo is
canonical, what looks like a bug but is not, which directories to exclude from a
search, what a path or lock actually does.

Never: secrets, tokens or PII (the scans refuse them), and never a statement that is
only true today.

## Keeping the two stores in step

Re-putting identical content is idempotent — the content hash covers
`(repo, scope, topic, kind, title, body)`, so re-seeding does not duplicate.

Rewording creates a **new** entry alongside the old one. Tombstone the stale one
with `memory_forget` and its id, or search will return both and you will quote the
wrong version.

## Check it worked

    memory_search "what is half finished in DarkDelve"    # expect a hit, not empty
    memory_list kind=gotcha                              # the seeded set
    shadowbrain status                                   # entries: grew

If a query misses, the body is probably too terse: retrieval needs the words someone
would actually type, not just the words in the title.

## How this skill is deployed

Skills are **not** inherited from a parent directory. The canonical copy lives at
`~/Code/skills/memory-seed/` and is symlinked to `~/.agents/skills/memory-seed`,
which is what makes it visible from a session started in any sub-project. The
frontmatter `name` must equal the directory name or the skill is dropped.
