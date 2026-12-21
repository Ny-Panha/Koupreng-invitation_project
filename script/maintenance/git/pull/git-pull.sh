#!/usr/bin/env bash
set -Eeuo pipefail

# ─────────────────────────────────────────────────────────────────────────────
# git-pull.sh — Safe Team Pull (KoeurngVireakk -> Local)
# Guarantees:
#   1. Pulls ALL new team code cleanly via merge (no stuck REBASE 1/N).
#   2. NEVER loses your code (auto pre-pull backup ref + protected path guard).
#   3. Auto-detects Flyway migration version collisions before Render breaks.
#   4. Safely stashes and restores uncommitted local work.
# ─────────────────────────────────────────────────────────────────────────────

SCRIPT_DIR="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd -P)"
PROJECT_ROOT="$(git rev-parse --show-toplevel 2>/dev/null || (cd "$SCRIPT_DIR/../../../.." && pwd -P))"
cd "$PROJECT_ROOT"

# shellcheck source=../../../lib/git-safe-common.sh
source "${PROJECT_ROOT}/script/lib/git-safe-common.sh"

TARGET_REMOTE="upstream"

ensure_clean_git_state
branch="$(get_current_branch)"
ensure_remote_url "$TARGET_REMOTE" "$TEAM_REPO_URL"

echo ""
echo -e "${CYAN}═══════════════════════════════════════════════════════════${NC}"
echo -e "${CYAN}  Koupreng Safe Team Pull (KoeurngVireakk -> Your Branch)${NC}"
echo -e "${CYAN}═══════════════════════════════════════════════════════════${NC}"
echo -e "${GREEN}Team repo:${NC}      ${YELLOW}${TEAM_REPO_URL}${NC}"
echo ""
echo -e "${BLUE}Fetching latest team updates from ${TARGET_REMOTE}...${NC}"
git fetch "$TARGET_REMOTE" --prune --progress

if remote_branch_exists "$TARGET_REMOTE" "$branch"; then
  TARGET_BRANCH="$branch"
else
  echo -e "${YELLOW}[INFO]${NC} Branch '${branch}' is your own branch (not on ${TARGET_REMOTE}). Pulling team updates from ${TARGET_REMOTE}/${DEFAULT_BRANCH}."
  TARGET_BRANCH="$DEFAULT_BRANCH"
fi
remote_branch_exists "$TARGET_REMOTE" "$TARGET_BRANCH" || fail "${TARGET_REMOTE}/${TARGET_BRANCH} was not found."

echo -e "${GREEN}Current branch:${NC} ${YELLOW}${branch}${NC}"
echo -e "${GREEN}Pull source:${NC}    ${YELLOW}${TARGET_REMOTE}/${TARGET_BRANCH}${NC}"
echo -e "${GREEN}Protection:${NC}     ${YELLOW}auto-backup + clean merge + Nha protected-file guard + Flyway check${NC}"

# ── Step 1: Preview incoming team updates BEFORE changing anything ───────────
show_incoming_updates "${TARGET_REMOTE}/${TARGET_BRANCH}" "Incoming Team Updates"

INCOMING_COUNT="$(git rev-list --count "HEAD..${TARGET_REMOTE}/${TARGET_BRANCH}" 2>/dev/null || echo 0)"
MAIN_INCOMING=0
if [ "$TARGET_BRANCH" != "$DEFAULT_BRANCH" ] && remote_branch_exists "$TARGET_REMOTE" "$DEFAULT_BRANCH"; then
  MAIN_INCOMING="$(git rev-list --count "HEAD..${TARGET_REMOTE}/${DEFAULT_BRANCH}" 2>/dev/null || echo 0)"
fi

if [ "$INCOMING_COUNT" -eq 0 ] && [ "$MAIN_INCOMING" -eq 0 ]; then
  echo -e "${GREEN}✓ Branch '${branch}' already has all latest team updates from ${TARGET_REMOTE}.${NC}"
  check_flyway_duplicates || true
  exit 0
fi

# ── Step 2: Create automatic pre-pull rollback backup & snapshot Nha paths ───
PRE_PULL_SHA="$(git rev-parse HEAD)"
create_safety_backup "pre-team-pull"
snapshot_protected_paths "$PRE_PULL_SHA"

# ── Step 3: Safe single-stash of uncommitted local changes ───────────────────
safe_stash_push "safe-team-pull auto-stash ${branch}"

# ── Step 4: Clean merge from upstream (preserves your commits + team commits) ─
if [ "$INCOMING_COUNT" -gt 0 ]; then
  echo -e "${BLUE}Merging ${TARGET_REMOTE}/${TARGET_BRANCH} into '${branch}'...${NC}"
  if ! git merge --no-edit "${TARGET_REMOTE}/${TARGET_BRANCH}"; then
    resolve_merge_conflicts_safely "${TARGET_REMOTE}/${TARGET_BRANCH}" "pull"
  fi
fi

# Also merge upstream/main if pulling a shared feature branch
if [ "$TARGET_BRANCH" != "$DEFAULT_BRANCH" ] && [ "$MAIN_INCOMING" -gt 0 ]; then
  show_incoming_updates "${TARGET_REMOTE}/${DEFAULT_BRANCH}" "Incoming Team Main Updates"
  echo -e "${BLUE}Merging latest ${TARGET_REMOTE}/${DEFAULT_BRANCH} into '${branch}'...${NC}"
  if ! git merge --no-edit "${TARGET_REMOTE}/${DEFAULT_BRANCH}"; then
    resolve_merge_conflicts_safely "${TARGET_REMOTE}/${DEFAULT_BRANCH}" "pull"
  fi
fi

# ── Step 5: Auto-verify Nha's protected files (restore if team merge deleted) ─
verify_and_restore_protected_paths "$PRE_PULL_SHA"

# ── Step 6: Restore uncommitted local changes cleanly ────────────────────────
safe_stash_restore

# ── Step 7: Check Flyway migration collisions (prevents Render startup crash) ─
FLYWAY_OK=1
if ! check_flyway_duplicates; then
  FLYWAY_OK=0
fi

echo ""
echo -e "${GREEN}═══════════════════════════════════════════════════════════${NC}"
echo -e "${GREEN}✓ Team pull completed safely!${NC}"
echo -e "${GREEN}✓ Branch '${branch}' now has BOTH team updates AND your code${NC}"
echo -e "${CYAN}  Undo anytime: ./script/maintenance/git/rollback/git-rollback.sh${NC}"
echo -e "${CYAN}  Backup ref:   ${LAST_BACKUP_REF}${NC}"
if [ "$FLYWAY_OK" -eq 0 ]; then
  echo -e "${RED}  [ACTION NEEDED] Renumber the duplicate Flyway V*.sql file above before pushing!${NC}"
else
  echo -e "${CYAN}  Next (push to your repo): ./script/my-repo/push/git-push.sh${NC}"
fi
echo -e "${GREEN}═══════════════════════════════════════════════════════════${NC}"
echo ""
