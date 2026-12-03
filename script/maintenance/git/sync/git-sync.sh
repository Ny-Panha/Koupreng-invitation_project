#!/usr/bin/env bash
set -Eeuo pipefail

# ─────────────────────────────────────────────────────────────────────────────
# git-sync.sh — Quick commit + rebase + push wrapper for Koupreng
# ─────────────────────────────────────────────────────────────────────────────

SCRIPT_DIR="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd -P)"
PROJECT_ROOT="$(git rev-parse --show-toplevel 2>/dev/null || (cd "$SCRIPT_DIR/../../../.." && pwd -P))"
cd "$PROJECT_ROOT"

MESSAGE="${1:-}"
MESSAGE="${MESSAGE#$'\xef\xbb\xbf'}"
MESSAGE="${MESSAGE%$'\r'}"

if [ -z "$MESSAGE" ]; then
  printf 'Commit message: '
  IFS= read -r MESSAGE
  MESSAGE="${MESSAGE#$'\xef\xbb\xbf'}"
  MESSAGE="${MESSAGE%$'\r'}"
fi

if [ -z "$MESSAGE" ]; then
  printf '\nCommit message cannot be empty. Usage: ./script/maintenance/git/sync/git-sync.sh "update invitation flow"\n' >&2
  exit 1
fi

printf 'Safe Team Git Sync (KoeurngVireakk Repo)\n'
printf 'Commit local work, rebase on latest upstream/main, push to team repo, and return cleanly.\n'
bash "$SCRIPT_DIR/../push/git-push.sh" "$MESSAGE"
