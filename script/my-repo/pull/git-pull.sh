#!/usr/bin/env bash
set -Eeuo pipefail

# ─────────────────────────────────────────────────────────────────────────────
# git-pull.sh — Safe Pull from Your Repo (Ny-Panha / origin)
# Features:
#   - Auto pre-pull backup ref (instant rollback via my-repo/rollback/git-rollback.sh)
#   - Safe single-stash (never loses uncommitted files or drops unrelated stashes)
#   - Clean merge (no stuck REBASE 1/N or surprise force-push!)
#   - 1-key conflict resolver + Flyway duplicate check
# ─────────────────────────────────────────────────────────────────────────────

SCRIPT_DIR="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd -P)"
PROJECT_ROOT="$(git rev-parse --show-toplevel 2>/dev/null || (cd "$SCRIPT_DIR/../../.." && pwd -P))"
cd "$PROJECT_ROOT"

# shellcheck source=../../lib/git-safe-common.sh
source "${PROJECT_ROOT}/script/lib/git-safe-common.sh"

TARGET_REMOTE="origin"

ensure_clean_git_state
branch="$(get_current_branch)"
ensure_remote_url "$TARGET_REMOTE" "$MY_REPO_URL"

echo ""
echo -e "${CYAN}═══════════════════════════════════════════════════════════${NC}"
echo -e "${CYAN}  Koupreng Safe Git Pull (My Repo — Ny-Panha)${NC}"
echo -e "${CYAN}═══════════════════════════════════════════════════════════${NC}"
echo -e "${GREEN}My repo:${NC}        ${YELLOW}${MY_REPO_URL}${NC}"
echo ""
echo -e "${BLUE}Fetching latest changes from ${TARGET_REMOTE}...${NC}"
git fetch "$TARGET_REMOTE" --prune --progress

if remote_branch_exists "$TARGET_REMOTE" "$branch"; then
  TARGET_BRANCH="$branch"
else
  echo -e "${YELLOW}[INFO]${NC} Branch '${branch}' not found on ${TARGET_REMOTE}. Syncing against ${TARGET_REMOTE}/${DEFAULT_BRANCH}."
  TARGET_BRANCH="$DEFAULT_BRANCH"
fi
remote_branch_exists "$TARGET_REMOTE" "$TARGET_BRANCH" || fail "${TARGET_REMOTE}/${TARGET_BRANCH} was not found."

echo -e "${GREEN}Current branch:${NC} ${YELLOW}${branch}${NC}"
echo -e "${GREEN}Pull target:${NC}    ${YELLOW}${TARGET_REMOTE}/${TARGET_BRANCH}${NC}"
echo -e "${GREEN}Pull mode:${NC}      ${YELLOW}auto-backup + safe stash + clean merge${NC}"

show_incoming_updates "${TARGET_REMOTE}/${TARGET_BRANCH}" "Incoming Updates from My Repo"

INCOMING_COUNT="$(git rev-list --count "HEAD..${TARGET_REMOTE}/${TARGET_BRANCH}" 2>/dev/null || echo 0)"
MAIN_INCOMING=0
if [ "$TARGET_BRANCH" != "$DEFAULT_BRANCH" ] && remote_branch_exists "$TARGET_REMOTE" "$DEFAULT_BRANCH"; then
  MAIN_INCOMING="$(git rev-list --count "HEAD..${TARGET_REMOTE}/${DEFAULT_BRANCH}" 2>/dev/null || echo 0)"
fi

if [ "$INCOMING_COUNT" -eq 0 ] && [ "$MAIN_INCOMING" -eq 0 ]; then
  echo -e "${GREEN}✓ Branch '${branch}' is already up to date with ${TARGET_REMOTE}.${NC}"
  check_flyway_duplicates || true
  exit 0
fi

# Auto-backup before merging
create_safety_backup "pre-my-pull"
safe_stash_push "safe-my-pull auto-stash ${branch}"

if [ "$INCOMING_COUNT" -gt 0 ]; then
  echo -e "${BLUE}Merging ${TARGET_REMOTE}/${TARGET_BRANCH} into '${branch}'...${NC}"
  if ! git merge --no-edit "${TARGET_REMOTE}/${TARGET_BRANCH}"; then
    resolve_merge_conflicts_safely "${TARGET_REMOTE}/${TARGET_BRANCH}" "pull"
  fi
fi

if [ "$TARGET_BRANCH" != "$DEFAULT_BRANCH" ] && [ "$MAIN_INCOMING" -gt 0 ]; then
  show_incoming_updates "${TARGET_REMOTE}/${DEFAULT_BRANCH}" "Incoming Updates from origin/main"
  echo -e "${BLUE}Merging latest ${TARGET_REMOTE}/${DEFAULT_BRANCH} into '${branch}'...${NC}"
  if ! git merge --no-edit "${TARGET_REMOTE}/${DEFAULT_BRANCH}"; then
    resolve_merge_conflicts_safely "${TARGET_REMOTE}/${DEFAULT_BRANCH}" "pull"
  fi
fi

safe_stash_restore
check_flyway_duplicates || true

echo ""
echo -e "${GREEN}═══════════════════════════════════════════════════════════${NC}"
echo -e "${GREEN}✓ Pull completed cleanly!${NC}"
echo -e "${GREEN}✓ Branch '${branch}' is up to date with ${TARGET_REMOTE}/${TARGET_BRANCH}${NC}"
echo -e "${CYAN}  Undo anytime: ./script/my-repo/rollback/git-rollback.sh${NC}"
echo -e "${CYAN}  Backup ref:   ${LAST_BACKUP_REF}${NC}"
echo -e "${GREEN}═══════════════════════════════════════════════════════════${NC}"
echo ""
