#!/usr/bin/env bash
set -Eeuo pipefail

# ─────────────────────────────────────────────────────────────────────────────
# git-push.sh — Clean, safe team Git push script for Koupreng
# Commits local changes, rebases/merges onto upstream/main (team repo), pushes,
# and returns cleanly to your original branch.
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

show_rebase_conflict_help() {
  cat >&2 <<EOF

${RED}Rebase failed due to conflicts. Resolve them, then continue manually.${NC}

${YELLOW}To continue:${NC}
  git status
  git add .
  git rebase --continue
  git push ${TARGET_REMOTE} ${DEFAULT_BRANCH}

${YELLOW}To cancel:${NC}
  git rebase --abort
EOF
}

show_merge_conflict_help() {
  cat >&2 <<EOF

${RED}Merge into '${DEFAULT_BRANCH}' failed due to conflicts.${NC}

${YELLOW}To continue:${NC}
  git status
  git add .
  git commit
  git push ${TARGET_REMOTE} ${DEFAULT_BRANCH}

${YELLOW}To cancel and return to '${ORIGINAL_BRANCH}':${NC}
  git merge --abort
  git checkout ${ORIGINAL_BRANCH}
EOF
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
  fail "A rebase or merge is already in progress. Run 'git status' to finish or abort it first."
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
# Sync & Push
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

echo ""
echo -e "${BLUE}Checking for local changes...${NC}"
git add -A
STAGED_BY_SCRIPT=1

if git diff --cached --quiet; then
  STAGED_BY_SCRIPT=0
  echo -e "${YELLOW}No uncommitted changes to stage.${NC}"

  if [ "$CURRENT_BRANCH" != "$DEFAULT_BRANCH" ]; then
    echo -e "${BLUE}Switching to ${DEFAULT_BRANCH} and merging '${CURRENT_BRANCH}'...${NC}"
    git checkout "$DEFAULT_BRANCH"
    if ! git rebase "${TARGET_REMOTE}/${DEFAULT_BRANCH}"; then
      show_rebase_conflict_help
      exit 1
    fi
    if ! git merge "$CURRENT_BRANCH" -m "Merge branch '${CURRENT_BRANCH}' into ${DEFAULT_BRANCH}"; then
      show_merge_conflict_help
      exit 1
    fi
  fi

  LOCAL="$(git rev-parse HEAD)"
  REMOTE="$(git rev-parse "${TARGET_REMOTE}/${DEFAULT_BRANCH}" 2>/dev/null || echo "")"

  if [ "$LOCAL" = "$REMOTE" ]; then
    return_to_original_branch
    echo -e "${GREEN}✓ Already up to date with ${TARGET_REMOTE}/${DEFAULT_BRANCH}${NC}"
    exit 0
  fi

  echo -e "${BLUE}Rebasing local commits on ${TARGET_REMOTE}/${DEFAULT_BRANCH}...${NC}"
  if ! git rebase "${TARGET_REMOTE}/${DEFAULT_BRANCH}"; then
    show_rebase_conflict_help
    exit 1
  fi

  echo -e "${BLUE}Pushing local commits to ${TARGET_REMOTE}/${DEFAULT_BRANCH}...${NC}"
  git push "$TARGET_REMOTE" "$DEFAULT_BRANCH"
  return_to_original_branch
  echo -e "${GREEN}✓ Pushed and up to date with ${TARGET_REMOTE}/${DEFAULT_BRANCH}${NC}"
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

echo -n -e "${YELLOW}Proceed with commit and push to ${TARGET_REMOTE}/${DEFAULT_BRANCH} (${TEAM_REPO_URL})? [Y/n]: ${NC}"
read -r CONFIRM
CONFIRM="$(strip_input "$CONFIRM")"

if [[ "$CONFIRM" =~ ^[Nn] ]]; then
  echo -e "${YELLOW}Cancelled by user.${NC}"
  if [ "$STAGED_BY_SCRIPT" -eq 1 ]; then
    git reset --quiet
  fi
  exit 0
fi

echo -e "${BLUE}Committing changes...${NC}"
git commit -m "$MSG"
STAGED_BY_SCRIPT=0

if [ "$CURRENT_BRANCH" != "$DEFAULT_BRANCH" ]; then
  echo -e "${BLUE}Switching to ${DEFAULT_BRANCH} and updating from ${TARGET_REMOTE}/${DEFAULT_BRANCH}...${NC}"
  git checkout "$DEFAULT_BRANCH"
  if ! git rebase "${TARGET_REMOTE}/${DEFAULT_BRANCH}"; then
    show_rebase_conflict_help
    exit 1
  fi
  echo -e "${BLUE}Merging '${CURRENT_BRANCH}' into ${DEFAULT_BRANCH}...${NC}"
  if ! git merge "$CURRENT_BRANCH" -m "Merge branch '${CURRENT_BRANCH}' into ${DEFAULT_BRANCH}"; then
    show_merge_conflict_help
    exit 1
  fi
else
  echo -e "${BLUE}Rebasing ${DEFAULT_BRANCH} on ${TARGET_REMOTE}/${DEFAULT_BRANCH}...${NC}"
  if ! git rebase "${TARGET_REMOTE}/${DEFAULT_BRANCH}"; then
    show_rebase_conflict_help
    exit 1
  fi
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
