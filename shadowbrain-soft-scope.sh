#!/usr/bin/env bash
# Reapply the soft-repo-scope change to a shadowbrain install.
#
#   ./shadowbrain-soft-scope.sh                 # patch the global npm install
#   ./shadowbrain-soft-scope.sh /path/to/pkg    # patch a specific copy
#
# Why this exists: `npm i -g shadowbrain` replaces the package directory
# wholesale, silently dropping the change. Re-run this after every upgrade.
#
# The patch is strict — it is checked in full before anything is written, so a
# upstream change to these regions fails here instead of half-applying.
set -euo pipefail

here="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
patch_file="$here/shadowbrain-soft-scope.patch"
target="${1:-$(npm root -g)/shadowbrain}"
expected_version="0.5.0"

die() { printf '%s\n' "error: $*" >&2; exit 1; }

[[ -f "$patch_file" ]] || die "patch not found: $patch_file"
[[ -f "$target/package.json" ]] || die "no shadowbrain at $target (pass the package dir as \$1)"
grep -q '"name": "shadowbrain"' "$target/package.json" || die "$target is not the shadowbrain package"

version="$(sed -n 's/.*"version": "\([^"]*\)".*/\1/p' "$target/package.json" | head -1)"
echo "target:  $target"
echo "version: $version (patch is built against $expected_version)"
[[ "$version" == "$expected_version" ]] || \
  echo "warning: version differs — the patch may not apply cleanly" >&2

if grep -q 'prefer_repo' "$target/src/mcp/server.mjs" 2>/dev/null; then
  echo "already applied — nothing to do."
  exit 0
fi

# Check every hunk before writing any of them.
if ! err="$(cd "$target" && git apply --check -p1 "$patch_file" 2>&1)"; then
  printf '%s\n' "patch does not apply cleanly:" >&2
  printf '%s\n' "$err" >&2
  printf '%s\n' "Nothing was changed. Re-derive the patch against $version before retrying." >&2
  exit 1
fi

(cd "$target" && git apply -p1 "$patch_file")

# Verify the result actually loads and carries the change.
for f in src/mcp/server.mjs src/retrieval/ranker.mjs src/retrieval/reranker.mjs src/retrieval/filters.mjs; do
  node --check "$target/$f" || die "post-patch syntax check failed: $f"
done
grep -q 'prefer_repo' "$target/src/mcp/server.mjs" || die "prefer_repo missing from memory_search after patch"
grep -q 'repoMatch' "$target/src/retrieval/reranker.mjs" || die "repoMatch weight missing from reranker after patch"
grep -q 'excludeRepos' "$target/src/retrieval/filters.mjs" || die "deny-tier exclusion missing from filters after patch"

echo "applied. memory_search now takes prefer_repo (soft scope) and searches all repos when repo is omitted."
