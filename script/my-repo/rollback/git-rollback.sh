#!/usr/bin/env bash
set -Eeuo pipefail

# ─────────────────────────────────────────────────────────────────────────────
# git-rollback.sh — Safe Rollback / Reback for Your Repo (Ny-Panha / origin)
# Supports:
#   - 1-click undo from auto-backup snapshots (refs/backups/...)
#   - Safe git revert (works for normal & merge commits, Render-safe)
#   - Local reset (--soft / --mixed / --hard) with optional confirmed force-with-lease
#   - Restore Nha's protected paths or any specific file
# ─────────────────────────────────────────────────────────────────────────────

SCRIPT_DIR="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd -P)"
PROJECT_ROOT="$(git rev-parse --show-toplevel 2>/dev/null || (cd "$SCRIPT_DIR/../../.." && pwd -P))"
cd "$PROJECT_ROOT"

# shellcheck source=../../lib/git-safe-common.sh
source "${PROJECT_ROOT}/script/lib/git-safe-common.sh"

run_rollback_menu "origin" "$MY_REPO_URL" "My Repo — Ny-Panha" 1
