#!/usr/bin/env bash
# projects.sh - snapshot of every working copy on this machine.
#
#   ./projects.sh > PROJECTS.md     # refresh the dashboard
#   ./projects.sh                   # same thing, just read it in the terminal
#
# Add or remove paths in `roots` below; nothing else needs editing.
set -uo pipefail

roots=(
  "$HOME/Code/lab-core"
  "$HOME/Code/STSA-Ship"
  "$HOME/Code/stardrive-ship-lab"
  "$HOME/Code/era-explorer"
  "$HOME/Code/DarkDelve"
  "$HOME/Code/pixel-dungeon"
  "$HOME/Code/scratch"
  "/mnt/fire/StarDrive"
  "$HOME/Code/kit"
)

# directories that make "newest file" useless if you count them
prune=(-name .git -o -name build -o -name obj -o -name bin -o -name target
       -o -name node_modules -o -name __pycache__ -o -name .pytest_cache
       -o -name .venv -o -name saves)

is_repo() { git -C "$1" rev-parse --git-dir >/dev/null 2>&1; }

newest_file() {
  find "$1" \( "${prune[@]}" \) -prune -o -type f -printf '%TY-%Tm-%Td %TH:%TM %P\n' 2>/dev/null \
    | sort -r | head -1
}

echo "# Projects"
echo
echo "Generated $(date '+%Y-%m-%d %H:%M') by \`projects.sh\`. Refresh after a session: \`~/Code/projects.sh > ~/Code/PROJECTS.md\`"
echo
echo "| Project | Branch | Last commit | Dirty | Untracked | Newest file |"
echo "|---|---|---|---:|---:|---|"

for r in "${roots[@]}"; do
  [ -d "$r" ] || continue
  label=${r/#$HOME/\~}
  if is_repo "$r"; then
    branch=$(git -C "$r" branch --show-current 2>/dev/null)
    [ -n "$branch" ] || branch='(detached)'
    last=$(git -C "$r" log -1 --date=short --format='%cd' 2>/dev/null)
    [ -n "$last" ] || last='(no commits)'
    out=$(git -C "$r" status --porcelain 2>/dev/null)
    mod=$(grep -c '^ M' <<<"$out")
    unt=$(grep -c '^??' <<<"$out")
    echo "| \`$label\` | $branch | $last | $mod | $unt | $(newest_file "$r") |"
  else
    echo "| \`$label\` | - | no git | - | - | $(ls -A "$r" 2>/dev/null | wc -l) entries |"
  fi
done

echo
echo "## In flight"
echo
echo "Uncommitted work, newest first. Anything older than a couple of weeks is"
echo "probably archaeology - commit it, move it, or delete it."
echo

for r in "${roots[@]}"; do
  [ -d "$r" ] || continue
  is_repo "$r" || continue
  out=$(git -C "$r" status --porcelain 2>/dev/null)
  [ -n "$out" ] || continue
  echo "### ${r/#$HOME/\~}"
  echo
  while IFS= read -r p; do
    p=${p#\"}; p=${p%\"}; p=${p%/}
    if [ -e "$r/$p" ]; then
      ts=$(stat -c '%y' "$r/$p" | cut -c1-16)
    else
      ts='0000-00-00 00:00'
    fi
    printf '%s\t%s\n' "$ts" "$p"
  done <<<"$(sed 's/^...//' <<<"$out")" \
    | sort -r \
    | awk -F'\t' '{ printf "- %s  %s\n", ($1 == "0000-00-00 00:00" ? "(deleted, unstaged)" : $1), $2 }'
  echo
done
