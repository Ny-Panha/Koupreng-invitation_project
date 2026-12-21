#!/usr/bin/env bash
set -Eeuo pipefail

# ─────────────────────────────────────────────────────────────────────────────
# git-push.sh — Safe Push to Your Repo (Ny-Panha / origin)
# Features:
#   - Auto pre-push backup ref for instant rollback
#   - Secret (.env / keys) & >95MB file staging guard
#   - Flyway duplicate migration check BEFORE pushing (prevents Render crash!)
#   - Clean merge (no stuck REBASE 1/N on team merge history)
#   - On feature branches: choose push feature branch OR merge & push main
# ─────────────────────────────────────────────────────────────────────────────

SCRIPT_DIR="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd -P)"
PROJECT_ROOT="$(git rev-parse --show-toplevel 2>/dev/null || (cd "$SCRIPT_DIR/../../.." && pwd -P))"
cd "$PROJECT_ROOT"

# shellcheck source=../../lib/git-safe-common.sh
source "${PROJECT_ROOT}/script/lib/git-safe-common.sh"

TARGET_REMOTE="origin"

ensure_clean_git_state
CURRENT_BRANCH="$(get_current_branch)"
ORIGINAL_BRANCH="$CURRENT_BRANCH"
ensure_remote_url "$TARGET_REMOTE" "$MY_REPO_URL"

# Resolve commit message
COMMIT_MSG=""
if [ $# -ge 1 ]; then
  COMMIT_MSG="$(strip_input "$1")"
  [ -n "$COMMIT_MSG" ] || fail "Commit message cannot be empty."
else
  prompt_commit_message "Koupreng Git Push Menu (My Repo — Ny-Panha)"
fi

# When on a feature branch, let Nha choose feature branch push vs main (Render deploy)
PUSH_MODE="main"
if [ "$CURRENT_BRANCH" != "$DEFAULT_BRANCH" ]; then
  echo ""
  echo -e "${CYAN}You are on feature branch '${YELLOW}${CURRENT_BRANCH}${CYAN}'. Where to push on ${TARGET_REMOTE}?${NC}"
  echo -e "  ${YELLOW}1)${NC} Push '${CURRENT_BRANCH}' to ${TARGET_REMOTE}/${CURRENT_BRANCH} only (safe backup, does NOT deploy Render)"
  echo -e "  ${YELLOW}2)${NC} Merge '${CURRENT_BRANCH}' into '${DEFAULT_BRANCH}' and push ${TARGET_REMOTE}/${DEFAULT_BRANCH} (deploys Render)"
  echo -n -e "${CYAN}Choose [1-2] (default 1): ${NC}"
  read -r pm_choice
  pm_choice="$(strip_input "$pm_choice")"
  pm_choice="${pm_choice:-1}"
  if [ "$pm_choice" = "1" ]; then
    PUSH_MODE="branch"
  else
    PUSH_MODE="main"
  fi
fi

echo ""
echo -e "${GREEN}Current branch:${NC} ${YELLOW}${CURRENT_BRANCH}${NC}"
if [ "$PUSH_MODE" = "branch" ]; then
  echo -e "${GREEN}Target branch:${NC}  ${YELLOW}${TARGET_REMOTE}/${CURRENT_BRANCH}${NC}"
else
  echo -e "${GREEN}Target branch:${NC}  ${YELLOW}${TARGET_REMOTE}/${DEFAULT_BRANCH}${NC}"
fi
echo -e "${GREEN}Target repo:${NC}    ${YELLOW}${MY_REPO_URL}${NC}"

echo ""
echo -e "${BLUE}Fetching latest changes from ${TARGET_REMOTE}...${NC}"
git fetch "$TARGET_REMOTE" --prune

# Stage changes with secret & >95MB guards
echo -e "${BLUE}Checking for local changes...${NC}"
git add -A
STAGED_BY_SCRIPT=1
guard_staged_files

if ! git diff --cached --quiet; then
  echo ""
  echo -e "${CYAN}Files to be committed:${NC}"
  git diff --cached --name-status | while IFS=$'\t' read -r status file1 file2; do
    case "$status" in
      A)  echo -e "  ${GREEN}[Added]${NC}    $file1" ;;
      M)  echo -e "  ${YELLOW}[Modified]${NC} $file1" ;;
      D)  echo -e "  ${RED}[Deleted]${NC}  $file1" ;;
      R*) echo -e "  ${CYAN}[Renamed]${NC}  $file1 -> $file2" ;;
      *)  echo -e "  [$status]      $file1" ;;
    esac
  done
  echo ""
  echo -e "${CYAN}Commit message:${NC} ${MAGENTA}${COMMIT_MSG}${NC}"
  echo ""
  echo -n -e "${YELLOW}Proceed with commit and push to ${TARGET_REMOTE}? [Y/n]: ${NC}"
  read -r CONFIRM
  CONFIRM="$(strip_input "$CONFIRM")"
  if [[ "$CONFIRM" =~ ^[Nn] ]]; then
    echo -e "${YELLOW}Cancelled by user.${NC}"
    git reset --quiet
    exit 0
  fi

  create_safety_backup "pre-my-push"
  echo -e "${BLUE}Committing changes...${NC}"
  git commit -m "$COMMIT_MSG"
  STAGED_BY_SCRIPT=0
else
  STAGED_BY_SCRIPT=0
  echo -e "${YELLOW}No new uncommitted changes — checking unpushed commits...${NC}"
  create_safety_backup "pre-my-push"
fi

if [ "$PUSH_MODE" = "branch" ]; then
  if remote_branch_exists "$TARGET_REMOTE" "$CURRENT_BRANCH"; then
    INCOMING="$(git rev-list --count "HEAD..${TARGET_REMOTE}/${CURRENT_BRANCH}" 2>/dev/null || echo 0)"
    if [ "$INCOMING" -gt 0 ]; then
      echo -e "${BLUE}Merging latest ${TARGET_REMOTE}/${CURRENT_BRANCH}...${NC}"
      if ! git merge --no-edit "${TARGET_REMOTE}/${CURRENT_BRANCH}"; then
        resolve_merge_conflicts_safely "${TARGET_REMOTE}/${CURRENT_BRANCH}" "push"
      fi
    fi
  fi

  if ! check_flyway_duplicates; then
    fail "Push aborted: fix duplicate Flyway migration version(s) above first."
  fi

  echo -e "${BLUE}Pushing '${CURRENT_BRANCH}' to ${TARGET_REMOTE}/${CURRENT_BRANCH}...${NC}"
  git push -u "$TARGET_REMOTE" "$CURRENT_BRANCH"
  echo ""
  echo -e "${GREEN}═══════════════════════════════════════════════════════════${NC}"
  echo -e "${GREEN}✓ Pushed feature branch '${CURRENT_BRANCH}' to ${TARGET_REMOTE}!${NC}"
  echo -e "${GREEN}✓ Commit: ${COMMIT_MSG}${NC}"
  echo -e "${CYAN}  Backup ref: ${LAST_BACKUP_REF}${NC}"
  echo -e "${GREEN}═══════════════════════════════════════════════════════════${NC}"
  exit 0
fi

# PUSH_MODE = main
if [ "$CURRENT_BRANCH" != "$DEFAULT_BRANCH" ]; then
  echo -e "${BLUE}Switching to ${DEFAULT_BRANCH}...${NC}"
  git checkout "$DEFAULT_BRANCH"
fi

if remote_branch_exists "$TARGET_REMOTE" "$DEFAULT_BRANCH"; then
  INCOMING="$(git rev-list --count "HEAD..${TARGET_REMOTE}/${DEFAULT_BRANCH}" 2>/dev/null || echo 0)"
  if [ "$INCOMING" -gt 0 ]; then
    echo -e "${BLUE}Merging latest ${TARGET_REMOTE}/${DEFAULT_BRANCH} into ${DEFAULT_BRANCH}...${NC}"
    if ! git merge --no-edit "${TARGET_REMOTE}/${DEFAULT_BRANCH}"; then
      resolve_merge_conflicts_safely "${TARGET_REMOTE}/${DEFAULT_BRANCH}" "push"
    fi
  fi
fi

if [ "$CURRENT_BRANCH" != "$DEFAULT_BRANCH" ]; then
  echo -e "${BLUE}Merging '${CURRENT_BRANCH}' into ${DEFAULT_BRANCH}...${NC}"
  if ! git merge --no-edit "$CURRENT_BRANCH" -m "Merge branch '${CURRENT_BRANCH}' into ${DEFAULT_BRANCH}"; then
    resolve_merge_conflicts_safely "$CURRENT_BRANCH" "push"
  fi
fi

if ! check_flyway_duplicates; then
  return_to_original_branch
  fail "Push aborted to protect Render from duplicate Flyway migration versions."
fi

LOCAL="$(git rev-parse HEAD)"
REMOTE="$(git rev-parse "${TARGET_REMOTE}/${DEFAULT_BRANCH}" 2>/dev/null || echo "")"
if [ "$LOCAL" = "$REMOTE" ]; then
  return_to_original_branch
  echo -e "${GREEN}✓ Already up to date with ${TARGET_REMOTE}/${DEFAULT_BRANCH}${NC}"
  exit 0
fi

echo -e "${BLUE}Pushing to ${TARGET_REMOTE}/${DEFAULT_BRANCH}...${NC}"
git push "$TARGET_REMOTE" "$DEFAULT_BRANCH"

# Also fast-forward feature branch if we merged it into main
if [ "$CURRENT_BRANCH" != "$DEFAULT_BRANCH" ]; then
  return_to_original_branch
  git merge --ff-only "$DEFAULT_BRANCH" >/dev/null 2>&1 || true
fi

echo ""
echo -e "${GREEN}═══════════════════════════════════════════════════════════${NC}"
echo -e "${GREEN}✓ Successfully pushed to ${TARGET_REMOTE}/${DEFAULT_BRANCH}!${NC}"
echo -e "${GREEN}✓ Commit: ${COMMIT_MSG}${NC}"
echo -e "${GREEN}✓ Current branch: $(git symbolic-ref --quiet --short HEAD)${NC}"
echo -e "${CYAN}  Undo anytime: ./script/my-repo/rollback/git-rollback.sh${NC}"
echo -e "${CYAN}  Backup ref:   ${LAST_BACKUP_REF}${NC}"
echo -e "${GREEN}═══════════════════════════════════════════════════════════${NC}"
echo ""
