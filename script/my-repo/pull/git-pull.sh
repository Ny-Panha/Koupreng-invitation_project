#!/usr/bin/env bash
set -Eeuo pipefail

# ─────────────────────────────────────────────────────────────────────────────
# git-pull.sh — Clean, safe team Git pull script for Koupreng
# Stashes local changes ONCE, rebases cleanly on upstream (+ origin/main for
# feature branches), and restores local changes cleanly at the end.
# ─────────────────────────────────────────────────────────────────────────────

RED=$'\033[0;31m'
GREEN=$'\033[0;32m'
YELLOW=$'\033[1;33m'
BLUE=$'\033[0;34m'
CYAN=$'\033[0;36m'
NC=$'\033[0m'

SCRIPT_DIR="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd -P)"
PROJECT_ROOT="$(git rev-parse --show-toplevel 2>/dev/null || (cd "$SCRIPT_DIR/../../.." && pwd -P))"
cd "$PROJECT_ROOT"

DEFAULT_REMOTE="origin"
MY_REPO_URL="https://github.com/Ny-Panha/Koupreng-invitation_project.git"
DEFAULT_BRANCH="main"
STASH_CREATED=0

# ─────────────────────────────────────────────────────────────────────────────
# Helpers
# ─────────────────────────────────────────────────────────────────────────────

fail() {
  echo -e "\n${RED}Error: $1${NC}" >&2
  exit 1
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

show_unfinished_help() {
  cat >&2 <<EOF

${RED}A rebase or merge is already in progress.${NC}

${YELLOW}To continue:${NC}
  git status
  git rebase --continue

${YELLOW}To abort:${NC}
  git rebase --abort
  git merge --abort
EOF
}

show_rebase_conflict_help() {
  local target="$1"
  cat >&2 <<EOF

${RED}Pull stopped because collaborator code on '${target}' conflicts with your commits.${NC}

${YELLOW}To fix:${NC}
  git status
  Edit conflicted files (look for <<<<<<< markers)
  git add .
  git rebase --continue

${YELLOW}To cancel:${NC}
  git rebase --abort
EOF
  if [ "$STASH_CREATED" -eq 1 ]; then
    echo -e "\n${CYAN}Your uncommitted changes are safely stored in stash@{0}.${NC}" >&2
    echo -e "${CYAN}After resolving, restore with: git stash pop${NC}" >&2
  fi
}

show_stash_conflict_help() {
  cat >&2 <<EOF

${RED}Your saved local changes conflicted with the latest pulled code.${NC}

${YELLOW}To fix:${NC}
  git status
  Edit conflicted files (look for <<<<<<< markers)
  git add .

${CYAN}Your stash is kept as backup (stash@{0}).${NC}
${YELLOW}To inspect:${NC} git stash list
${YELLOW}To drop after verifying:${NC} git stash drop stash@{0}
EOF
}

# ─────────────────────────────────────────────────────────────────────────────
# Pre-flight checks
# ─────────────────────────────────────────────────────────────────────────────

git rev-parse --is-inside-work-tree >/dev/null 2>&1 || fail "Not inside a Git repository."

if git_path_exists rebase-merge || git_path_exists rebase-apply || git_path_exists MERGE_HEAD; then
  show_unfinished_help
  exit 1
fi

branch="$(git symbolic-ref --quiet --short HEAD 2>/dev/null || true)"
[ -n "$branch" ] || fail "You are in detached HEAD mode. Checkout a branch before pulling."

# Detect actual upstream remote & branch, fallback to origin/main
if upstream_ref="$(git rev-parse --abbrev-ref "${branch}@{upstream}" 2>/dev/null)"; then
  TARGET_REMOTE="${upstream_ref%%/*}"
  TARGET_BRANCH="${upstream_ref#*/}"
else
  echo -e "${YELLOW}[WARN]${NC} No upstream tracking branch for '${branch}'. Using ${DEFAULT_REMOTE}/${DEFAULT_BRANCH}."
  TARGET_REMOTE="$DEFAULT_REMOTE"
  TARGET_BRANCH="$DEFAULT_BRANCH"
fi

echo ""
echo -e "${CYAN}═══════════════════════════════════════════════════${NC}"
echo -e "${CYAN}  Koupreng Safe Git Pull (Ny-Panha Repo)${NC}"
echo -e "${CYAN}═══════════════════════════════════════════════════${NC}"
echo -e "${GREEN}Current branch:${NC} ${YELLOW}${branch}${NC}"
echo -e "${GREEN}Pull target:${NC}    ${YELLOW}${TARGET_REMOTE}/${TARGET_BRANCH}${NC}"
if [ "$TARGET_BRANCH" != "$DEFAULT_BRANCH" ]; then
  echo -e "${GREEN}Base sync:${NC}      ${YELLOW}${TARGET_REMOTE}/${DEFAULT_BRANCH}${NC} (rebase on top)"
fi
echo -e "${GREEN}Pull mode:${NC}      ${YELLOW}single-stash + rebase${NC}"
echo ""

echo -e "${BLUE}Fetching latest changes from ${TARGET_REMOTE}...${NC}"
if [ "$TARGET_REMOTE" = "$DEFAULT_REMOTE" ] && [ "$(git remote get-url "$DEFAULT_REMOTE" 2>/dev/null || true)" != "$MY_REPO_URL" ]; then
  git remote set-url "$DEFAULT_REMOTE" "$MY_REPO_URL" 2>/dev/null || git remote add "$DEFAULT_REMOTE" "$MY_REPO_URL"
fi
git fetch "$TARGET_REMOTE" --prune --progress
remote_branch_exists "$TARGET_REMOTE" "$TARGET_BRANCH" || fail "${TARGET_REMOTE}/${TARGET_BRANCH} was not found."

# ── Step 1: Single clean stash (never double-stash) ──────────────────────────
if has_local_changes; then
  echo -e "${YELLOW}Stashing local changes...${NC}"
  # Exclude untracked local script/ folder so the running script never disappears mid-run
  if git ls-files --others --exclude-standard -- script/ | grep -q .; then
    git stash push --include-untracked -m "safe-pull auto-stash ${branch} $(date -u +%Y-%m-%dT%H:%M:%SZ)" -- . ':(exclude)script'
  else
    git stash push --include-untracked -m "safe-pull auto-stash ${branch} $(date -u +%Y-%m-%dT%H:%M:%SZ)"
  fi
  STASH_CREATED=1
  echo -e "${GREEN}✓ Local changes stashed${NC}"
fi

# ── Step 2: Rebase on upstream target (no redundant second fetch) ────────────
echo -e "${BLUE}Rebasing '${branch}' onto ${TARGET_REMOTE}/${TARGET_BRANCH}...${NC}"
if ! git rebase "${TARGET_REMOTE}/${TARGET_BRANCH}"; then
  show_rebase_conflict_help "${TARGET_REMOTE}/${TARGET_BRANCH}"
  exit 1
fi

# ── Step 3: For feature branches, also rebase on origin/main ─────────────────
FORCE_PUSHED=0
if [ "$TARGET_BRANCH" != "$DEFAULT_BRANCH" ] && remote_branch_exists "$TARGET_REMOTE" "$DEFAULT_BRANCH"; then
  BEFORE_BASE_REBASE="$(git rev-parse HEAD)"
  echo -e "${BLUE}Syncing latest ${TARGET_REMOTE}/${DEFAULT_BRANCH} commits into '${branch}'...${NC}"
  if ! git rebase "${TARGET_REMOTE}/${DEFAULT_BRANCH}"; then
    show_rebase_conflict_help "${TARGET_REMOTE}/${DEFAULT_BRANCH}"
    exit 1
  fi
  AFTER_BASE_REBASE="$(git rev-parse HEAD)"
  echo -e "${GREEN}✓ Branch is up to date with ${TARGET_REMOTE}/${DEFAULT_BRANCH}${NC}"

  # Only force-with-lease push if rebase actually moved commits
  if [ "$BEFORE_BASE_REBASE" != "$AFTER_BASE_REBASE" ]; then
    echo -e "${BLUE}Updating remote branch '${branch}' (--force-with-lease)...${NC}"
    if git push --force-with-lease "$TARGET_REMOTE" "$branch"; then
      echo -e "${GREEN}✓ Remote branch synced${NC}"
      FORCE_PUSHED=1
    else
      echo -e "${YELLOW}[WARN]${NC} Could not update remote branch automatically." >&2
      echo -e "${YELLOW}Run manually:${NC} git push --force-with-lease ${TARGET_REMOTE} ${branch}" >&2
    fi
  fi
fi

# ── Step 4: Restore local changes ONCE cleanly ───────────────────────────────
if [ "$STASH_CREATED" -eq 1 ]; then
  echo -e "${BLUE}Restoring local changes...${NC}"
  if ! git stash apply stash@{0}; then
    show_stash_conflict_help
    exit 1
  fi
  git stash drop stash@{0} >/dev/null
  STASH_CREATED=0
  echo -e "${GREEN}✓ Local changes restored${NC}"
fi

echo ""
echo -e "${GREEN}═══════════════════════════════════════════════════${NC}"
echo -e "${GREEN}✓ Pull completed cleanly!${NC}"
echo -e "${GREEN}✓ Branch '${branch}' is up to date with ${TARGET_REMOTE}/${TARGET_BRANCH}${NC}"
if [ "$TARGET_BRANCH" != "$DEFAULT_BRANCH" ]; then
  echo -e "${GREEN}✓ Latest ${TARGET_REMOTE}/${DEFAULT_BRANCH} commits included${NC}"
fi
if [ "$FORCE_PUSHED" -eq 1 ]; then
  echo -e "${GREEN}✓ Remote branch updated (--force-with-lease)${NC}"
fi
echo -e "${GREEN}═══════════════════════════════════════════════════${NC}"
echo ""
