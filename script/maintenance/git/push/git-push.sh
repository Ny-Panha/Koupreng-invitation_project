#!/usr/bin/env bash
set -Eeuo pipefail

# ─────────────────────────────────────────────────────────────────────────────
# git-push.sh — Clean, safe team Git push script for Koupreng
# Commits your local changes first, skips >95MB files that GitHub blocks,
# previews what the team pushed on upstream/main, merges cleanly (no stuck
# REBASE 1/1), pushes to upstream/main, and returns to your original branch.
# ─────────────────────────────────────────────────────────────────────────────

RED=$'\033[0;31m'
GREEN=$'\033[0;32m'
YELLOW=$'\033[1;33m'
BLUE=$'\033[0;34m'
CYAN=$'\033[0;36m'
MAGENTA=$'\033[0;35m'
NC=$'\033[0m'

SCRIPT_DIR="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd -P)"
PROJECT_ROOT="$(git rev-parse --show-toplevel 2>/dev/null || (cd "$SCRIPT_DIR/../../../.." && pwd -P))"
cd "$PROJECT_ROOT"

TARGET_REMOTE="upstream"
TEAM_REPO_URL="https://github.com/KoeurngVireakk/Koupreng-invitation_project.git"
DEFAULT_BRANCH="main"
MAX_FILE_BYTES=$((95 * 1024 * 1024)) # 95 MB guard (GitHub hard limit is 100 MB)
STAGED_BY_SCRIPT=0
ORIGINAL_BRANCH=""

# ─────────────────────────────────────────────────────────────────────────────
# Helpers
# ─────────────────────────────────────────────────────────────────────────────

fail() {
  echo -e "\n${RED}Error: $1${NC}" >&2
  exit 1
}

strip_input() {
  local val="$1"
  val="${val#$'\xef\xbb\xbf'}"
  val="${val%$'\r'}"
  printf '%s' "$val"
}

git_path_exists() {
  local path_name="$1"
  local git_path
  git_path="$(git rev-parse --git-path "$path_name" 2>/dev/null || true)"
  [ -n "$git_path" ] && [ -e "$git_path" ]
}

get_file_size() {
  local f="$1"
  if stat -c%s "$f" >/dev/null 2>&1; then
    stat -c%s "$f"
  elif stat -f%z "$f" >/dev/null 2>&1; then
    stat -f%z "$f"
  else
    wc -c < "$f" | tr -d '[:space:]'
  fi
}

unstage_oversized_files() {
  local skipped=0
  while IFS= read -r f; do
    [ -n "$f" ] && [ -f "$f" ] || continue
    local size
    size="$(get_file_size "$f" 2>/dev/null || echo 0)"
    if [ "$size" -ge "$MAX_FILE_BYTES" ]; then
      local size_mb=$((size / 1024 / 1024))
      echo -e "  ${YELLOW}[Skipped >95MB]${NC} ${f} (${size_mb} MB — GitHub blocks files >100MB)"
      git reset HEAD -- "$f" >/dev/null 2>&1 || true
      skipped=$((skipped + 1))
    fi
  done < <(git diff --cached --name-only --diff-filter=AM)

  if [ "$skipped" -gt 0 ]; then
    echo -e "${YELLOW}Skipped ${skipped} oversized file(s) so GitHub push will succeed.${NC}"
  fi
}

return_to_original_branch() {
  if [ -n "$ORIGINAL_BRANCH" ] && [ "$ORIGINAL_BRANCH" != "$DEFAULT_BRANCH" ]; then
    local now_branch
    now_branch="$(git symbolic-ref --quiet --short HEAD 2>/dev/null || true)"
    if [ "$now_branch" != "$ORIGINAL_BRANCH" ]; then
      echo -e "${BLUE}Returning to branch '${ORIGINAL_BRANCH}'...${NC}"
      git checkout "$ORIGINAL_BRANCH"
      echo -e "${GREEN}✓ Returned to branch '${ORIGINAL_BRANCH}'${NC}"
    fi
  fi
}

show_incoming_team_updates() {
  local target_ref="$1"
  local incoming_count
  incoming_count="$(git rev-list --count "HEAD..${target_ref}" 2>/dev/null || echo 0)"

  echo ""
  echo -e "${CYAN}── Incoming Team Updates (${target_ref}) ─────────────────────────${NC}"
  if [ "$incoming_count" -eq 0 ]; then
    echo -e "  ${GREEN}✓ No new commits from team — ready for direct fast-forward push.${NC}"
    echo ""
    return 0
  fi

  echo -e "  ${YELLOW}${incoming_count} new commit(s) pushed by team (will be merged cleanly):${NC}"
  git log --max-count=15 --pretty=format:"  ${YELLOW}%h${NC} %s ${CYAN}(%an, %ar)${NC}" "HEAD..${target_ref}"
  echo ""
  if [ "$incoming_count" -gt 15 ]; then
    echo -e "  ${YELLOW}... and $((incoming_count - 15)) more commit(s)${NC}"
  fi

  echo ""
  echo -e "  ${CYAN}Files updated by team:${NC}"
  local file_count=0
  while IFS=$'\t' read -r status file1 file2; do
    [ -n "$status" ] || continue
    file_count=$((file_count + 1))
    if [ "$file_count" -le 25 ]; then
      case "$status" in
        A)  echo -e "    ${GREEN}[Added]${NC}    $file1" ;;
        M)  echo -e "    ${YELLOW}[Modified]${NC} $file1" ;;
        D)  echo -e "    ${RED}[Deleted]${NC}  $file1" ;;
        R*) echo -e "    ${CYAN}[Renamed]${NC}  $file1 -> $file2" ;;
        *)  echo -e "    [$status]      $file1" ;;
      esac
    fi
  done < <(git diff --name-status "HEAD..${target_ref}")
  if [ "$file_count" -gt 25 ]; then
    echo -e "    ${YELLOW}... and $((file_count - 25)) more file(s)${NC}"
  fi
  echo ""
}

resolve_merge_conflicts() {
  local target_ref="$1"
  echo ""
  echo -e "${YELLOW}Overlap detected between your code and ${target_ref}:${NC}"
  git diff --name-only --diff-filter=U | while IFS= read -r f; do
    [ -n "$f" ] && echo -e "  ${RED}[Conflict]${NC} $f"
  done
  echo ""
  echo -e "  ${YELLOW}1)${NC} Keep MY code on conflicted files + keep all other team files & push (Recommended)"
  echo -e "  ${YELLOW}2)${NC} Keep TEAM code on conflicted files + keep all my other files & push"
  echo -e "  ${YELLOW}3)${NC} Cancel merge (your commit stays safely saved locally)"
  echo -e "  ${YELLOW}4)${NC} Stop here so I can resolve manually"
  echo -n -e "${CYAN}Choose [1-4] (default 1): ${NC}"
  read -r choice
  choice="$(strip_input "$choice")"
  choice="${choice:-1}"

  case "$choice" in
    1)
      while IFS= read -r f; do
        [ -n "$f" ] || continue
        if ! git checkout --ours -- "$f" 2>/dev/null; then
          git rm -f -- "$f" >/dev/null 2>&1 || true
        else
          git add -- "$f"
        fi
      done < <(git diff --name-only --diff-filter=U)
      git commit --no-edit
      echo -e "${GREEN}✓ Merged cleanly (kept your code on overlapping files + kept all team updates)${NC}"
      ;;
    2)
      while IFS= read -r f; do
        [ -n "$f" ] || continue
        if ! git checkout --theirs -- "$f" 2>/dev/null; then
          git rm -f -- "$f" >/dev/null 2>&1 || true
        else
          git add -- "$f"
        fi
      done < <(git diff --name-only --diff-filter=U)
      git commit --no-edit
      echo -e "${GREEN}✓ Merged cleanly (kept team code on overlapping files + kept all your other files)${NC}"
      ;;
    3)
      git merge --abort
      return_to_original_branch
      echo -e "${YELLOW}Merge cancelled cleanly. Your local commit is safe.${NC}"
      exit 0
      ;;
    *)
      echo -e "${YELLOW}Stopped for manual resolution. After fixing, run:${NC}"
      echo "  git add ."
      echo "  git commit --no-edit"
      echo "  git push ${TARGET_REMOTE} ${DEFAULT_BRANCH}"
      exit 1
      ;;
  esac
}

sync_with_upstream_before_push() {
  local incoming_count
  incoming_count="$(git rev-list --count "HEAD..${TARGET_REMOTE}/${DEFAULT_BRANCH}" 2>/dev/null || echo 0)"
  if [ "$incoming_count" -gt 0 ]; then
    echo -e "${BLUE}Merging team updates from ${TARGET_REMOTE}/${DEFAULT_BRANCH} (your commit is preserved)...${NC}"
    if ! git merge --no-edit "${TARGET_REMOTE}/${DEFAULT_BRANCH}"; then
      resolve_merge_conflicts "${TARGET_REMOTE}/${DEFAULT_BRANCH}"
    fi
  fi
}

show_menu() {
  echo ""
  echo -e "${CYAN}═══════════════════════════════════════════════════${NC}"
  echo -e "${CYAN}  Koupreng Git Push Menu (Team Repo — KoeurngVireakk)${NC}"
  echo -e "${CYAN}═══════════════════════════════════════════════════${NC}"
  echo ""
  echo -e "${GREEN}Backend (Spring Boot)${NC}"
  echo -e "  ${YELLOW}1)${NC}  Update backend API endpoints"
  echo -e "  ${YELLOW}2)${NC}  Fix backend bug"
  echo -e "  ${YELLOW}3)${NC}  Add backend feature"
  echo -e "  ${YELLOW}4)${NC}  Update backend security/auth"
  echo -e "  ${YELLOW}5)${NC}  Update database schema/migration"
  echo ""
  echo -e "${GREEN}Frontend User${NC}"
  echo -e "  ${YELLOW}6)${NC}  Update user interface/UI"
  echo -e "  ${YELLOW}7)${NC}  Update chat bot"
  echo -e "  ${YELLOW}8)${NC}  Update pages & layouts"
  echo -e "  ${YELLOW}9)${NC}  Fix frontend-user bug"
  echo -e "  ${YELLOW}10)${NC} Add user-facing feature"
  echo -e "  ${YELLOW}11)${NC} Update invitation templates"
  echo ""
  echo -e "${GREEN}Frontend Admin${NC}"
  echo -e "  ${YELLOW}12)${NC} Update admin dashboard"
  echo -e "  ${YELLOW}13)${NC} Fix admin panel bug"
  echo -e "  ${YELLOW}14)${NC} Add admin feature"
  echo ""
  echo -e "${GREEN}Telegram Bot${NC}"
  echo -e "  ${YELLOW}15)${NC} Update telegram bot"
  echo -e "  ${YELLOW}16)${NC} Fix telegram bot webhook"
  echo -e "  ${YELLOW}17)${NC} Add telegram bot feature"
  echo ""
  echo -e "${GREEN}Infrastructure & Configuration${NC}"
  echo -e "  ${YELLOW}18)${NC} Update environment configuration"
  echo -e "  ${YELLOW}19)${NC} Update dependencies"
  echo -e "  ${YELLOW}20)${NC} Update dev scripts"
  echo -e "  ${YELLOW}21)${NC} Update documentation"
  echo ""
  echo -e "${GREEN}Payment Integration${NC}"
  echo -e "  ${YELLOW}22)${NC} Update payment flow"
  echo -e "  ${YELLOW}23)${NC} Fix payment bug"
  echo -e "  ${YELLOW}24)${NC} Add payment feature (ABA PayWay / KHQR)"
  echo ""
  echo -e "${GREEN}General${NC}"
  echo -e "  ${YELLOW}25)${NC} Refactor code"
  echo -e "  ${YELLOW}26)${NC} Update tests"
  echo -e "  ${YELLOW}27)${NC} Performance improvements"
  echo -e "  ${YELLOW}28)${NC} Security updates"
  echo -e "  ${YELLOW}29)${NC} General bug fixes"
  echo -e "  ${YELLOW}30)${NC} WIP: Work in progress"
  echo ""
  echo -e "${GREEN}Quick Actions${NC}"
  echo -e "  ${YELLOW}31)${NC} Quick commit (default message)"
  echo -e "  ${YELLOW}32)${NC} Custom commit message"
  echo ""
  echo -e "${RED}0)${NC}  Cancel and exit"
  echo ""
  echo -e "${CYAN}═══════════════════════════════════════════════════${NC}"
}

# ─────────────────────────────────────────────────────────────────────────────
# Pre-flight checks
# ─────────────────────────────────────────────────────────────────────────────

git rev-parse --is-inside-work-tree >/dev/null 2>&1 || fail "Not inside a Git repository."

if git_path_exists rebase-merge || git_path_exists rebase-apply || git_path_exists MERGE_HEAD; then
  echo -e "${YELLOW}A previous rebase/merge was left unfinished.${NC}"
  echo -n -e "${CYAN}Abort it cleanly before pushing? [Y/n]: ${NC}"
  read -r abort_ans
  abort_ans="$(strip_input "$abort_ans")"
  if [[ ! "$abort_ans" =~ ^[Nn] ]]; then
    git rebase --abort 2>/dev/null || true
    git merge --abort 2>/dev/null || true
    echo -e "${GREEN}✓ Cleaned up unfinished rebase/merge${NC}"
  else
    fail "Please finish or abort the current rebase/merge first."
  fi
fi

CURRENT_BRANCH="$(git symbolic-ref --quiet --short HEAD 2>/dev/null || true)"
[ -n "$CURRENT_BRANCH" ] || fail "You are in detached HEAD mode. Checkout a branch before pushing."
ORIGINAL_BRANCH="$CURRENT_BRANCH"

# ─────────────────────────────────────────────────────────────────────────────
# Resolve commit message
# ─────────────────────────────────────────────────────────────────────────────

if [ $# -ge 1 ]; then
  MSG="$(strip_input "$1")"
  [ -n "$MSG" ] || fail "Commit message cannot be empty."
else
  show_menu
  echo -n -e "${CYAN}Select an option [0-32]: ${NC}"
  read -r CHOICE
  CHOICE="$(strip_input "$CHOICE")"
  CHOICE="${CHOICE//[[:space:]]/}"

  case "$CHOICE" in
    1)  MSG="Update backend API endpoints" ;;
    2)  MSG="Fix backend bug" ;;
    3)  MSG="Add backend feature" ;;
    4)  MSG="Update backend security/auth" ;;
    5)  MSG="Update database schema/migration" ;;
    6)  MSG="Update user interface/UI" ;;
    7)  MSG="Update chat bot" ;;
    8)  MSG="Update pages & layouts" ;;
    9)  MSG="Fix frontend-user bug" ;;
    10) MSG="Add user-facing feature" ;;
    11) MSG="Update invitation templates" ;;
    12) MSG="Update admin dashboard" ;;
    13) MSG="Fix admin panel bug" ;;
    14) MSG="Add admin feature" ;;
    15) MSG="Update telegram bot" ;;
    16) MSG="Fix telegram bot webhook" ;;
    17) MSG="Add telegram bot feature" ;;
    18) MSG="Update environment configuration" ;;
    19) MSG="Update dependencies" ;;
    20) MSG="Update dev scripts" ;;
    21) MSG="Update documentation" ;;
    22) MSG="Update payment flow" ;;
    23) MSG="Fix payment bug" ;;
    24) MSG="Add payment feature (ABA PayWay / KHQR)" ;;
    25) MSG="Refactor code" ;;
    26) MSG="Update tests" ;;
    27) MSG="Performance improvements" ;;
    28) MSG="Security updates" ;;
    29) MSG="General bug fixes" ;;
    30) MSG="WIP: Work in progress" ;;
    31) MSG="Update project" ;;
    32)
      echo -n -e "${CYAN}Enter custom commit message: ${NC}"
      read -r MSG
      MSG="$(strip_input "$MSG")"
      [ -n "$MSG" ] || fail "Commit message cannot be empty."
      ;;
    0)
      echo -e "${YELLOW}Cancelled.${NC}"
      exit 0
      ;;
    *)
      fail "Invalid choice."
      ;;
  esac
fi

# ─────────────────────────────────────────────────────────────────────────────
# Fetch & Preview Team Updates
# ─────────────────────────────────────────────────────────────────────────────

echo ""
echo -e "${GREEN}Current branch:${NC} ${YELLOW}${CURRENT_BRANCH}${NC}"
echo -e "${GREEN}Target branch:${NC}  ${YELLOW}${TARGET_REMOTE}/${DEFAULT_BRANCH}${NC}"
echo -e "${GREEN}Target repo:${NC}    ${YELLOW}${TEAM_REPO_URL}${NC}"

echo ""
echo -e "${BLUE}Fetching latest changes from ${TARGET_REMOTE}/${DEFAULT_BRANCH}...${NC}"
if [ "$(git remote get-url "$TARGET_REMOTE" 2>/dev/null || true)" != "$TEAM_REPO_URL" ]; then
  git remote set-url "$TARGET_REMOTE" "$TEAM_REPO_URL" 2>/dev/null || git remote add "$TARGET_REMOTE" "$TEAM_REPO_URL"
fi
git fetch "$TARGET_REMOTE" "$DEFAULT_BRANCH" --prune

show_incoming_team_updates "${TARGET_REMOTE}/${DEFAULT_BRANCH}"

# ─────────────────────────────────────────────────────────────────────────────
# Stage, Size-Guard, Commit, Merge Cleanly, Push
# ─────────────────────────────────────────────────────────────────────────────

echo -e "${BLUE}Checking for local changes...${NC}"
git add -A
STAGED_BY_SCRIPT=1
unstage_oversized_files

if git diff --cached --quiet; then
  STAGED_BY_SCRIPT=0
  echo -e "${YELLOW}No new uncommitted changes to stage.${NC}"

  if [ "$CURRENT_BRANCH" != "$DEFAULT_BRANCH" ]; then
    echo -e "${BLUE}Switching to ${DEFAULT_BRANCH} and merging '${CURRENT_BRANCH}'...${NC}"
    git checkout "$DEFAULT_BRANCH"
    sync_with_upstream_before_push
    if ! git merge --no-edit "$CURRENT_BRANCH" -m "Merge branch '${CURRENT_BRANCH}' into ${DEFAULT_BRANCH}"; then
      resolve_merge_conflicts "$CURRENT_BRANCH"
    fi
  else
    sync_with_upstream_before_push
  fi

  LOCAL="$(git rev-parse HEAD)"
  REMOTE="$(git rev-parse "${TARGET_REMOTE}/${DEFAULT_BRANCH}" 2>/dev/null || echo "")"

  if [ "$LOCAL" = "$REMOTE" ]; then
    return_to_original_branch
    echo -e "${GREEN}✓ Already up to date with ${TARGET_REMOTE}/${DEFAULT_BRANCH}${NC}"
    exit 0
  fi

  echo -e "${BLUE}Pushing commits to ${TARGET_REMOTE}/${DEFAULT_BRANCH}...${NC}"
  git push "$TARGET_REMOTE" "$DEFAULT_BRANCH"
  return_to_original_branch
  echo -e "${GREEN}✓ Pushed and synced with ${TARGET_REMOTE}/${DEFAULT_BRANCH}${NC}"
  exit 0
fi

# Show staged files safely (handles spaces & renames)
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
echo -e "${CYAN}Commit message:${NC} ${MAGENTA}${MSG}${NC}"
echo ""

echo -n -e "${YELLOW}Proceed with commit and push to ${TARGET_REMOTE}/${DEFAULT_BRANCH}? [Y/n]: ${NC}"
read -r CONFIRM
CONFIRM="$(strip_input "$CONFIRM")"

if [[ "$CONFIRM" =~ ^[Nn] ]]; then
  echo -e "${YELLOW}Cancelled by user.${NC}"
  if [ "$STAGED_BY_SCRIPT" -eq 1 ]; then
    git reset --quiet
  fi
  exit 0
fi

echo -e "${BLUE}Committing your changes first...${NC}"
git commit -m "$MSG"
STAGED_BY_SCRIPT=0

if [ "$CURRENT_BRANCH" != "$DEFAULT_BRANCH" ]; then
  echo -e "${BLUE}Switching to ${DEFAULT_BRANCH} and syncing with ${TARGET_REMOTE}/${DEFAULT_BRANCH}...${NC}"
  git checkout "$DEFAULT_BRANCH"
  sync_with_upstream_before_push
  echo -e "${BLUE}Merging '${CURRENT_BRANCH}' into ${DEFAULT_BRANCH}...${NC}"
  if ! git merge --no-edit "$CURRENT_BRANCH" -m "Merge branch '${CURRENT_BRANCH}' into ${DEFAULT_BRANCH}"; then
    resolve_merge_conflicts "$CURRENT_BRANCH"
  fi
else
  sync_with_upstream_before_push
fi

echo -e "${BLUE}Pushing to ${TARGET_REMOTE}/${DEFAULT_BRANCH}...${NC}"
git push "$TARGET_REMOTE" "$DEFAULT_BRANCH"

return_to_original_branch

echo ""
echo -e "${GREEN}═══════════════════════════════════════════════════${NC}"
echo -e "${GREEN}✓ Successfully pushed to ${TARGET_REMOTE}/${DEFAULT_BRANCH}!${NC}"
echo -e "${GREEN}✓ Commit: ${MSG}${NC}"
echo -e "${GREEN}✓ Current branch: $(git symbolic-ref --quiet --short HEAD)${NC}"
echo -e "${GREEN}═══════════════════════════════════════════════════${NC}"
echo ""
