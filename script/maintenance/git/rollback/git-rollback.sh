#!/usr/bin/env bash
set -Eeuo pipefail

# ─────────────────────────────────────────────────────────────────────────────
# git-rollback.sh — Safe Rollback / Reback for Team Repo Sync (KoeurngVireakk)
# Lets you undo a bad team pull/merge via auto-backup, safely revert a commit,
# or restore Nha's protected files. NEVER force-pushes to team repo (upstream).
# ─────────────────────────────────────────────────────────────────────────────

SCRIPT_DIR="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd -P)"
PROJECT_ROOT="$(git rev-parse --show-toplevel 2>/dev/null || (cd "$SCRIPT_DIR/../../../.." && pwd -P))"
cd "$PROJECT_ROOT"

# shellcheck source=../../../lib/git-safe-common.sh
source "${PROJECT_ROOT}/script/lib/git-safe-common.sh"

run_rollback_menu "upstream" "$TEAM_REPO_URL" "Team Repo — KoeurngVireakk (No Force Push)" 0
