#!/usr/bin/env python3
"""Run one Freebuff session in tmux and wait for it to finish.

Freebuff has no headless prompt mode. This tool starts it in a named tmux
window, types one prompt, then waits for the chat record to show a finished
reply. Exit 0 means the run looked complete. It does not judge the work.
"""
import argparse
import json
import os
import subprocess
import sys
import time

CHAT_ROOT = os.path.expanduser("~/.config/manicode/projects")


def run(cmd, check=True):
    return subprocess.run(cmd, capture_output=True, text=True, check=check)


def chat_dir_for(folder):
    return os.path.join(CHAT_ROOT, os.path.basename(os.path.abspath(folder)), "chats")


def newest_chat(folder, since):
    base = chat_dir_for(folder)
    if not os.path.isdir(base):
        return None
    best = None
    for name in os.listdir(base):
        p = os.path.join(base, name)
        mp = os.path.join(p, "chat-messages.json")
        if not os.path.isfile(mp):
            continue
        if since and os.path.getmtime(mp) < since - 2:
            continue
        m = os.path.getmtime(mp)
        if best is None or m > best[0]:
            best = (m, p)
    return best[1] if best else None


def chat_done(folder, since):
    d = newest_chat(folder, since)
    if not d:
        return None, False
    try:
        rows = json.load(open(os.path.join(d, "chat-messages.json")))
    except Exception:
        return d, False
    for r in rows:
        if r.get("variant") == "ai" and r.get("isComplete") is True:
            return d, True
    return d, False


def pane_stalled(text):
    return "Can't reach Freebuff's servers" in text or "Retrying" in text


def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--dir", required=True, help="working folder for Freebuff")
    ap.add_argument("--prompt", required=True, help="one prompt; use new wording each run")
    ap.add_argument("--name", default=None, help="tmux session name (default: fb + time)")
    ap.add_argument("--timeout", type=int, default=600, help="seconds to wait (default 600)")
    ap.add_argument("--keep", action="store_true", help="leave the tmux session open")
    ap.add_argument("--dry-run", action="store_true", help="print the plan and exit")
    a = ap.parse_args()

    folder = os.path.abspath(os.path.expanduser(a.dir))
    if not os.path.isdir(folder):
        print(f"error: no such folder: {folder}", file=sys.stderr)
        return 2
    name = a.name or ("fb" + time.strftime("%H%M%S"))
    cmd = f'freebuff --cwd {folder} --trust-agents'
    if a.dry_run:
        print(json.dumps({"dry_run": True, "dir": folder, "session": name,
                          "command": cmd, "prompt": a.prompt}, indent=2))
        return 0

    start = time.time()
    run(["tmux", "kill-session", "-t", name], check=False)
    r = run(["tmux", "new-session", "-d", "-s", name, "-x", "140", "-y", "40",
             "-c", folder, cmd], check=False)
    if r.returncode != 0:
        print(f"error: tmux start failed: {r.stderr.strip()}", file=sys.stderr)
        return 2
    time.sleep(9)
    run(["tmux", "send-keys", "-t", name, a.prompt, "Enter"])

    deadline = start + a.timeout
    stalled_since = None
    status = "timeout"
    chat = None
    while time.time() < deadline:
        time.sleep(5)
        chat, done = chat_done(folder, start)
        if done:
            status = "complete"
            break
        pane = run(["tmux", "capture-pane", "-t", name, "-p"], check=False).stdout
        if pane_stalled(pane):
            if stalled_since is None:
                stalled_since = time.time()
            elif time.time() - stalled_since > 90:
                status = "stalled (network retry; restart with new prompt wording)"
                break
        else:
            stalled_since = None

    if not a.keep:
        run(["tmux", "kill-session", "-t", name], check=False)

    meta = None
    if chat:
        try:
            meta = json.load(open(os.path.join(chat, "chat-meta.json")))
        except Exception:
            meta = None
    print(json.dumps({
        "status": status,
        "dir": folder,
        "session": name,
        "chat_dir": chat,
        "first_prompt": (meta or {}).get("firstPrompt"),
        "elapsed_s": round(time.time() - start),
        "kept_open": bool(a.keep),
    }, indent=2))
    return 0 if status == "complete" else 1


if __name__ == "__main__":
    sys.exit(main())
