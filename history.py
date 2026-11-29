#!/usr/bin/env python3
"""Read the Freebuff transcripts kept for each project on this machine.

    history.py                          # every project, one row per chat
    history.py darkdelve                # just that project
    history.py darkdelve show           # newest chat: first prompt + last exchanges
    history.py darkdelve show 2         # second-newest chat
    history.py darkdelve show --chars 1200 --last 8
    history.py grep "shadowbrain"      # search every chat on this machine

Where this lives:
    ~/.config/manicode/projects/<basename of the project path>/chats/<ISO time>/
        chat-meta.json      messageCount, firstPrompt, messagesSize
        chat-messages.json  the transcript: [{id, variant, content, blocks, timestamp}]
        log.jsonl           client debug log - not conversation, ignore it
        run-state.json      agent run state

Assistant turns usually carry their text inside `blocks` rather than `content`,
so both are flattened here. The client resolves the state directory by the
project folder's basename, not by .freebuff/project-id, so a project can move
anywhere as long as it keeps its name.
"""

import json
import pathlib
import re
import sys

STATE = pathlib.Path.home() / ".config/manicode/projects"

# name -> path. Mirrors the Map table in memory/README.md.
MAP = {
    "stardrive-ship-lab": "~/Code/stardrive-ship-lab",
    "era-explorer": "~/Code/era-explorer",
    "stardrive": "/mnt/fire/StarDrive",
    "darkdelve": "~/Code/DarkDelve",
    "kit": "~/Code/kit",
    "pixel-dungeon": "~/Code/pixel-dungeon",
    "scratch": "~/Code/scratch",
}


def resolve(name):
    key = name.strip().lower()
    raw = MAP.get(key)
    if raw is None:
        candidate = pathlib.Path(name).expanduser()
        if candidate.is_dir():
            return candidate.resolve()
        sys.exit(f"unknown project '{name}'. known: {', '.join(sorted(MAP))}")
    return pathlib.Path(raw).expanduser()


def state_dir(path):
    return STATE / path.name


def project_id(path):
    f = path / ".freebuff" / "project-id"
    try:
        return f.read_text().strip()
    except OSError:
        return "-"


def chats(path):
    d = state_dir(path) / "chats"
    if not d.is_dir():
        return []
    return sorted((p for p in d.iterdir() if p.is_dir()), key=lambda p: p.name, reverse=True)


def meta(chat):
    try:
        return json.loads((chat / "chat-meta.json").read_text())
    except Exception:
        return {}


def size_of(chat):
    m = meta(chat).get("messagesSize")
    if m:
        return f"{m / 1e6:.1f}M"
    f = chat / "chat-messages.json"
    return f"{f.stat().st_size / 1e6:.1f}M" if f.exists() else "-"


def text_of(rec):
    """Flatten a record's text: `content` when it holds prose, else its blocks."""
    content = rec.get("content")
    if isinstance(content, str) and content.strip():
        return content
    parts = []

    def walk(node):
        if isinstance(node, dict):
            for key in ("text", "content", "value"):
                v = node.get(key)
                if isinstance(v, str) and v.strip():
                    parts.append(v)
                    return
            for v in node.values():
                walk(v)
        elif isinstance(node, list):
            for v in node:
                walk(v)

    walk(rec.get("blocks"))
    seen, out = set(), []
    for p in parts:
        k = p.strip()
        if k and k not in seen:
            seen.add(k)
            out.append(k)
    return "\n".join(out)


def listing(names):
    for name in names:
        path = resolve(name)
        pid = project_id(path)
        pid = "(none)" if pid == "-" else pid[:8] + "..."
        cs = chats(path)
        print(f"\n{name}  ->  {path}")
        print(f"  state dir: {state_dir(path)}   project-id: {pid}   chats: {len(cs)}")
        for c in cs:
            m = meta(c)
            first = " ".join((m.get("firstPrompt") or "").split())
            count = m.get("messageCount", "?")
            print(f"   {c.name[:24]}  {str(count):>4} msgs  {size_of(c):>6}  {first[:66]}")


def show(name, index, chars, last, as_json):
    path = resolve(name)
    cs = chats(path)
    if not cs:
        sys.exit(f"no chats recorded for {name} in {state_dir(path)}")
    if index >= len(cs):
        sys.exit(f"{name} has {len(cs)} chats, index {index} out of range")
    chat = cs[index]
    f = chat / "chat-messages.json"
    if not f.exists():
        sys.exit(f"{f} missing - this chat has only a log, no transcript")
    if not as_json:
        print(f"{name}  {chat.name}  path={path}  state={state_dir(path).name}")
    recs = [r for r in json.loads(f.read_text()) if isinstance(r, dict)]
    payload = [
        {
            "variant": r.get("variant") or r.get("role"),
            "timestamp": r.get("timestamp"),
            "text": text_of(r),
        }
        for r in recs
    ]
    if as_json:
        print(json.dumps(payload, indent=1))
        return

    def fmt(item):
        text = item["text"].strip()
        if len(text) > chars:
            text = text[:chars] + f"  ... [{len(text) - chars} more chars]"
        body = "\n".join("    " + line for line in text.splitlines()[:12])
        return f"  [{item['variant']}] {item['timestamp'] or ''}\n{body}"

    with_text = [p for p in payload if p["text"].strip()]
    print(f"  {len(payload)} records, {len(with_text)} with text\n")
    print("-- first")
    print(fmt(with_text[0]) if with_text else "    (no text in transcript)")
    if last and len(payload) > 1:
        tail = payload[-last:]
        print(f"\n-- last {min(last, len(payload))}")
        for item in tail:
            print(fmt(item))


def all_chats():
    """Every (project, chat dir, transcript) on disk, newest chat first."""
    if not STATE.is_dir():
        return []
    out = []
    for pdir in sorted(STATE.iterdir()):
        cdir = pdir / "chats"
        if not cdir.is_dir():
            continue
        for chat in sorted((p for p in cdir.iterdir() if p.is_dir()), key=lambda p: p.name, reverse=True):
            f = chat / "chat-messages.json"
            if f.exists():
                out.append((pdir.name, chat, f))
    return out


def grep(pattern, limit):
    """Case-insensitive search across every stored chat, one line per record."""
    rx = re.compile(pattern, re.I)
    hits = 0
    for project, chat, f in all_chats():
        try:
            recs = json.loads(f.read_text())
        except Exception as exc:
            print(f"(skipped {project}/{chat.name}: {exc})", file=sys.stderr)
            continue
        if not isinstance(recs, list):
            continue
        for i, rec in enumerate(recs):
            if not isinstance(rec, dict):
                continue
            text = text_of(rec)
            mt = rx.search(text)
            if not mt:
                continue
            a, b = max(0, mt.start() - 160), min(len(text), mt.end() + 220)
            snip = " ".join(text[a:b].split())
            who = rec.get("variant") or rec.get("role") or "?"
            print(f"{project:12} {chat.name[:19]} #{i:<4} {who}: {snip[:400]}")
            hits += 1
            if limit and hits >= limit:
                print(f"\n({hits} hits, stopped at --limit {limit})")
                return
    print(f"\n{hits} hits")


def main(argv):
    chars, last, as_json, limit = 600, 4, False, 25
    rest = []
    i = 0
    while i < len(argv):
        a = argv[i]
        if a == "--chars" and i + 1 < len(argv):
            chars = int(argv[i + 1]); i += 2; continue
        if a == "--last" and i + 1 < len(argv):
            last = int(argv[i + 1]); i += 2; continue
        if a == "--limit" and i + 1 < len(argv):
            limit = int(argv[i + 1]); i += 2; continue
        if a == "--json":
            as_json = True; i += 1; continue
        rest.append(a); i += 1

    if rest and rest[0] in ("grep", "search"):
        if len(rest) < 2:
            sys.exit("usage: history.py grep PATTERN [--limit N]")
        grep(rest[1], limit)
        return
    if not rest:
        listing(list(MAP))
        return
    if len(rest) == 1:
        listing([rest[0]])
        return
    if rest[1] != "show":
        sys.exit("usage: history.py [project] [show [index]] | grep PATTERN  [--chars N] [--last N] [--limit N] [--json]")
    show(rest[0], int(rest[2]) if len(rest) > 2 else 0, chars, last, as_json)


if __name__ == "__main__":
    main(sys.argv[1:])
