#!/usr/bin/env bash
set -Eeuo pipefail

# ─────────────────────────────────────────────────────────────────────────────
# git-pull.sh — Clean, safe team Git pull script for Koupreng
# Shows incoming team commits before pulling, safely stashes local changes,
# merges upstream cleanly (no stuck REBASE 1/1), and offers 1-key conflict
# resolution if both you and the team edited the same file.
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
STASH_CREATED=0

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

has_local_changes() {
  [ -n "$(git status --porcelain)" ]
}

remote_branch_exists() {
  local remote="$1"
  local branch="$2"
  git rev-parse --verify --quiet "refs/remotes/${remote}/${branch}" >/dev/null 2>&1 || \
  git ls-remote --exit-code --heads "$remote" "$branch" >/dev/null 2>&1
}

show_incoming_team_updates() {
  local target_ref="$1"
  local incoming_count
  incoming_count="$(git rev-list --count "HEAD..${target_ref}" 2>/dev/null || echo 0)"

  echo ""
  echo -e "${CYAN}── Incoming Team Updates (${target_ref}) ─────────────────────────${NC}"
  if [ "$incoming_count" -eq 0 ]; then
    echo -e "  ${GREEN}✓ No new commits from team — already up to date.${NC}"
    echo ""
    return 0
  fi

  echo -e "  ${YELLOW}${incoming_count} new commit(s) pushed by team:${NC}"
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

restore_stash_safely() {
  if [ "$STASH_CREATED" -ne 1 ]; then
    return 0
  fi

  echo -e "${BLUE}Restoring your local uncommitted changes...${NC}"
  if git stash apply stash@{0} >/dev/null 2>&1; then
    git stash drop stash@{0} >/dev/null
    STASH_CREATED=0
    echo -e "${GREEN}✓ Your local changes were restored cleanly${NC}"
    return 0
  fi

  echo ""
  echo -e "${YELLOW}Some of your uncommitted local files overlap with the team's updates:${NC}"
  git diff --name-only --diff-filter=U | while IFS= read -r f; do
    [ -n "$f" ] && echo -e "  ${RED}[Conflict]${NC} $f"
  done
  echo ""
  echo -e "  ${YELLOW}1)${NC} Keep MY local changes on conflicted files (Recommended)"
  echo -e "  ${YELLOW}2)${NC} Keep TEAM version on conflicted files"
  echo -e "  ${YELLOW}3)${NC} Stop and resolve manually (backup kept in stash@{0})"
  echo -n -e "${CYAN}Choose [1-3] (default 1): ${NC}"
  read -r choice
  choice="$(strip_input "$choice")"
  choice="${choice:-1}"

  case "$choice" in
    1)
      while IFS= read -r f; do
        [ -n "$f" ] || continue
        git checkout --theirs -- "$f" 2>/dev/null || true
        git reset HEAD -- "$f" >/dev/null 2>&1 || true
      done < <(git diff --name-only --diff-filter=U)
      git stash drop stash@{0} >/dev/null
      STASH_CREATED=0
      echo -e "${GREEN}✓ Kept your local changes on conflicted files & kept all other team updates${NC}"
      ;;
    2)
      while IFS= read -r f; do
        [ -n "$f" ] || continue
        git checkout --ours -- "$f" 2>/dev/null || true
        git reset HEAD -- "$f" >/dev/null 2>&1 || true
      done < <(git diff --name-only --diff-filter=U)
      git stash drop stash@{0} >/dev/null
      STASH_CREATED=0
      echo -e "${GREEN}✓ Kept team's version on conflicted files${NC}"
      ;;
    *)
      echo -e "${YELLOW}Left conflict markers for manual resolution. Backup kept in stash@{0}.${NC}"
      exit 1
      ;;
  esac
}

resolve_merge_conflicts() {
  local target_ref="$1"
  echo ""
  echo -e "${YELLOW}Overlap detected between your commits and ${target_ref}:${NC}"
  git diff --name-only --diff-filter=U | while IFS= read -r f; do
    [ -n "$f" ] && echo -e "  ${RED}[Conflict]${NC} $f"
  done
  echo ""
  echo -e "  ${YELLOW}1)${NC} Keep MY code on conflicted files + pull all other team files (Recommended)"
  echo -e "  ${YELLOW}2)${NC} Keep TEAM code on conflicted files + keep all my other files"
  echo -e "  ${YELLOW}3)${NC} Cancel pull cleanly (abort merge, no data lost)"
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
      echo -e "${GREEN}✓ Merged cleanly (kept your code on overlapping files + pulled all team updates)${NC}"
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
      restore_stash_safely
      echo -e "${YELLOW}Pull cancelled cleanly. Your repo is back to its previous state.${NC}"
      exit 0
      ;;
    *)
      echo -e "${YELLOW}Stopped for manual resolution. After fixing, run:${NC}"
      echo "  git add ."
      echo "  git commit --no-edit"
      if [ "$STASH_CREATED" -eq 1 ]; then
        echo "  git stash pop"
      fi
      exit 1
      ;;
  esac
}

# ─────────────────────────────────────────────────────────────────────────────
# Pre-flight checks
# ─────────────────────────────────────────────────────────────────────────────

git rev-parse --is-inside-work-tree >/dev/null 2>&1 || fail "Not inside a Git repository."

if git_path_exists rebase-merge || git_path_exists rebase-apply || git_path_exists MERGE_HEAD; then
  echo -e "${YELLOW}A previous rebase/merge was left unfinished.${NC}"
  echo -n -e "${CYAN}Abort it cleanly before pulling? [Y/n]: ${NC}"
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

branch="$(git symbolic-ref --quiet --short HEAD 2>/dev/null || true)"
[ -n "$branch" ] || fail "You are in detached HEAD mode. Checkout a branch before pulling."

# Always pin team pull to upstream (KoeurngVireakk team repo)
if [ "$(git remote get-url "$TARGET_REMOTE" 2>/dev/null || true)" != "$TEAM_REPO_URL" ]; then
  git remote set-url "$TARGET_REMOTE" "$TEAM_REPO_URL" 2>/dev/null || git remote add "$TARGET_REMOTE" "$TEAM_REPO_URL"
fi

echo ""
echo -e "${CYAN}═══════════════════════════════════════════════════${NC}"
echo -e "${CYAN}  Koupreng Safe Team Git Pull (KoeurngVireakk Repo)${NC}"
echo -e "${CYAN}═══════════════════════════════════════════════════${NC}"
echo -e "${GREEN}Target repo:${NC}    ${YELLOW}${TEAM_REPO_URL}${NC}"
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
echo -e "${GREEN}Pull mode:${NC}      ${YELLOW}preview + safe stash + clean merge${NC}"

# ── Step 1: Show what the team pushed BEFORE pulling ─────────────────────────
show_incoming_team_updates "${TARGET_REMOTE}/${TARGET_BRANCH}"

INCOMING_COUNT="$(git rev-list --count "HEAD..${TARGET_REMOTE}/${TARGET_BRANCH}" 2>/dev/null || echo 0)"
if [ "$INCOMING_COUNT" -eq 0 ] && [ "$TARGET_BRANCH" = "$DEFAULT_BRANCH" ]; then
  echo -e "${GREEN}✓ Branch '${branch}' is already up to date with ${TARGET_REMOTE}/${TARGET_BRANCH}${NC}"
  exit 0
fi

# ── Step 2: Safely stash uncommitted local changes ONCE ──────────────────────
if has_local_changes; then
  echo -e "${YELLOW}Saving your uncommitted local changes safely...${NC}"
  if git ls-files --others --exclude-standard -- script/ | grep -q .; then
    git stash push --include-untracked -m "safe-pull auto-stash ${branch} $(date -u +%Y-%m-%dT%H:%M:%SZ)" -- . ':(exclude)script'
  else
    git stash push --include-untracked -m "safe-pull auto-stash ${branch} $(date -u +%Y-%m-%dT%H:%M:%SZ)"
  fi
  STASH_CREATED=1
  echo -e "${GREEN}✓ Local changes saved${NC}"
fi

# ── Step 3: Clean merge from upstream (no REBASE 1/1 errors) ─────────────────
if [ "$INCOMING_COUNT" -gt 0 ]; then
  echo -e "${BLUE}Pulling & merging ${TARGET_REMOTE}/${TARGET_BRANCH} into '${branch}'...${NC}"
  if ! git merge --no-edit "${TARGET_REMOTE}/${TARGET_BRANCH}"; then
    resolve_merge_conflicts "${TARGET_REMOTE}/${TARGET_BRANCH}"
  fi
fi

# ── Step 4: For feature branches, also merge latest upstream/main ────────────
if [ "$TARGET_BRANCH" != "$DEFAULT_BRANCH" ] && remote_branch_exists "$TARGET_REMOTE" "$DEFAULT_BRANCH"; then
  MAIN_INCOMING="$(git rev-list --count "HEAD..${TARGET_REMOTE}/${DEFAULT_BRANCH}" 2>/dev/null || echo 0)"
  if [ "$MAIN_INCOMING" -gt 0 ]; then
    show_incoming_team_updates "${TARGET_REMOTE}/${DEFAULT_BRANCH}"
    echo -e "${BLUE}Merging latest ${TARGET_REMOTE}/${DEFAULT_BRANCH} into '${branch}'...${NC}"
    if ! git merge --no-edit "${TARGET_REMOTE}/${DEFAULT_BRANCH}"; then
      resolve_merge_conflicts "${TARGET_REMOTE}/${DEFAULT_BRANCH}"
    fi
  fi
fi

# ── Step 5: Restore local uncommitted changes cleanly ────────────────────────
restore_stash_safely

echo ""
echo -e "${GREEN}═══════════════════════════════════════════════════${NC}"
echo -e "${GREEN}✓ Pull completed cleanly!${NC}"
echo -e "${GREEN}✓ Branch '${branch}' now includes team updates + your code${NC}"
echo -e "${GREEN}═══════════════════════════════════════════════════${NC}"
echo ""
