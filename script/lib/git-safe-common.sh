#!/usr/bin/env bash
# ─────────────────────────────────────────────────────────────────────────────
# git-safe-common.sh — Shared safe Git utilities for Koupreng scripts
# Provides:
#   - Auto pre-operation backup refs (refs/backups/...) + rollback log
#   - Safe single-stash push/restore (fixes false STASH_CREATED bugs)
#   - Nha protected-code snapshot & post-merge auto-restore guard
#   - Flyway duplicate migration version (V<N>__*.sql) detector
#   - Secret (.env) & >95MB file staging guard
#   - Interactive clean merge conflict resolver (no stuck REBASE 1/N)
#   - Full interactive rollback / reback engine
# ─────────────────────────────────────────────────────────────────────────────

RED=$'\033[0;31m'
GREEN=$'\033[0;32m'
YELLOW=$'\033[1;33m'
BLUE=$'\033[0;34m'
CYAN=$'\033[0;36m'
MAGENTA=$'\033[0;35m'
BOLD=$'\033[1m'
NC=$'\033[0m'

TEAM_REPO_URL="https://github.com/KoeurngVireakk/Koupreng-invitation_project.git"
MY_REPO_URL="https://github.com/Ny-Panha/Koupreng-invitation_project.git"
DEFAULT_BRANCH="main"
MAX_FILE_BYTES=$((95 * 1024 * 1024)) # 95 MB guard (GitHub hard limit is 100 MB)

STASH_CREATED=0
STAGED_BY_SCRIPT=0
ORIGINAL_BRANCH=""
LAST_BACKUP_REF=""
LAST_BACKUP_SHA=""

# Paths owned/maintained by Nha that a team merge must NEVER silently delete
NHA_PROTECTED_PATHS=(
  "script"
  "render.yaml"
  ".github/workflows/keep-alive.yml"
  "apps/frontend-user/src/features/templates/layouts/KhmerGrandHall3D"
  "apps/frontend-user/public/templates/khmer-grand-hall-3d"
  "apps/frontend-user/src/features/templates/layouts/GoldenResidence"
  "apps/frontend-user/public/templates/golden-residence"
  "apps/frontend-user/src/features/templates/birthday/la-vie"
  "apps/frontend-user/public/templates/maison-doree"
  "apps/backend/src/main/resources/db/migration/V65__register_golden_residence_template.sql"
  "apps/backend/src/main/resources/db/migration/V81__register_khmer_grand_hall_3d_template.sql"
  "apps/backend/src/test/java/com/koupreng/backend/shared/persistence/migration/KhmerGrandHall3DMigrationTests.java"
)

SNAPSHOT_PRESENT_PATHS=()

# ─────────────────────────────────────────────────────────────────────────────
# Basic helpers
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

ensure_remote_url() {
  local remote="$1"
  local expected_url="$2"
  if [ "$(git remote get-url "$remote" 2>/dev/null || true)" != "$expected_url" ]; then
    git remote set-url "$remote" "$expected_url" 2>/dev/null || git remote add "$remote" "$expected_url"
  fi
}

ensure_clean_git_state() {
  git rev-parse --is-inside-work-tree >/dev/null 2>&1 || fail "Not inside a Git repository."

  if git_path_exists rebase-merge || git_path_exists rebase-apply || git_path_exists MERGE_HEAD || git_path_exists CHERRY_PICK_HEAD || git_path_exists REVERT_HEAD; then
    echo -e "${YELLOW}A previous git operation (merge/rebase/revert) was left unfinished.${NC}"
    echo -n -e "${CYAN}Abort it cleanly before continuing? [Y/n]: ${NC}"
    local abort_ans
    read -r abort_ans
    abort_ans="$(strip_input "$abort_ans")"
    if [[ ! "$abort_ans" =~ ^[Nn] ]]; then
      git rebase --abort 2>/dev/null || true
      git merge --abort 2>/dev/null || true
      git cherry-pick --abort 2>/dev/null || true
      git revert --abort 2>/dev/null || true
      echo -e "${GREEN}✓ Cleaned up unfinished git operation${NC}"
    else
      fail "Please finish or abort the current merge/rebase first."
    fi
  fi
}

get_current_branch() {
  local b
  b="$(git symbolic-ref --quiet --short HEAD 2>/dev/null || true)"
  [ -n "$b" ] || fail "You are in detached HEAD mode. Checkout a branch first (e.g. git checkout main)."
  printf '%s' "$b"
}

return_to_original_branch() {
  if [ -n "$ORIGINAL_BRANCH" ]; then
    local now_branch
    now_branch="$(git symbolic-ref --quiet --short HEAD 2>/dev/null || true)"
    if [ "$now_branch" != "$ORIGINAL_BRANCH" ]; then
      echo -e "${BLUE}Returning to branch '${ORIGINAL_BRANCH}'...${NC}"
      git checkout "$ORIGINAL_BRANCH"
      echo -e "${GREEN}✓ Returned to branch '${ORIGINAL_BRANCH}'${NC}"
    fi
  fi
}

# ─────────────────────────────────────────────────────────────────────────────
# Automatic Safety Backup System (powers 1-click rollback / reback)
# ─────────────────────────────────────────────────────────────────────────────

backup_log_file() {
  git rev-parse --git-path "koupreng-backups.log"
}

create_safety_backup() {
  local reason="$1"
  local branch
  branch="$(git symbolic-ref --quiet --short HEAD 2>/dev/null || echo detached)"
  local safe_branch="${branch//\//-}"
  local stamp
  stamp="$(date -u +%Y%m%d-%H%M%S)"
  local sha
  sha="$(git rev-parse HEAD 2>/dev/null || true)"
  [ -n "$sha" ] || return 0

  local short_sha
  short_sha="$(git rev-parse --short HEAD)"
  local subj
  subj="$(git log -1 --pretty=format:'%s' HEAD 2>/dev/null | tr '\t\r\n' '   ')"
  local ref="refs/backups/${reason}-${safe_branch}-${stamp}"

  git update-ref "$ref" "$sha"
  LAST_BACKUP_REF="$ref"
  LAST_BACKUP_SHA="$sha"

  local log_file
  log_file="$(backup_log_file)"
  printf '%s\t%s\t%s\t%s\t%s\t%s\n' "$stamp" "$ref" "$short_sha" "$branch" "$reason" "$subj" >> "$log_file"
  echo -e "${GREEN}✓ Auto-backup saved:${NC} ${CYAN}${ref}${NC} (${YELLOW}${short_sha}${NC})"
}

# ─────────────────────────────────────────────────────────────────────────────
# Safe Single-Stash System (never falsely drops unrelated stashes)
# ─────────────────────────────────────────────────────────────────────────────

safe_stash_push() {
  local label="$1"
  STASH_CREATED=0
  if ! has_local_changes; then
    return 0
  fi

  local before_stash after_stash
  before_stash="$(git rev-parse --verify --quiet refs/stash 2>/dev/null || true)"

  echo -e "${YELLOW}Saving your uncommitted local changes safely...${NC}"
  # If script/ has untracked files, exclude script/ from stash so the running script never disappears mid-run
  if git ls-files --others --exclude-standard -- script/ | grep -q .; then
    git stash push --include-untracked -m "${label} $(date -u +%Y-%m-%dT%H:%M:%SZ)" -- . ':(exclude)script' >/dev/null 2>&1 || true
  else
    git stash push --include-untracked -m "${label} $(date -u +%Y-%m-%dT%H:%M:%SZ)" >/dev/null 2>&1 || true
  fi

  after_stash="$(git rev-parse --verify --quiet refs/stash 2>/dev/null || true)"
  if [ -n "$after_stash" ] && [ "$after_stash" != "$before_stash" ]; then
    STASH_CREATED=1
    echo -e "${GREEN}✓ Local uncommitted changes safely stashed (stash@{0})${NC}"
  else
    STASH_CREATED=0
    echo -e "${CYAN}[INFO] Only excluded script/ files were untracked — no stash needed.${NC}"
  fi
}

safe_stash_restore() {
  if [ "$STASH_CREATED" -ne 1 ]; then
    return 0
  fi

  echo -e "${BLUE}Restoring your uncommitted local changes...${NC}"
  if git stash apply stash@{0} >/dev/null 2>&1; then
    git stash drop stash@{0} >/dev/null
    STASH_CREATED=0
    echo -e "${GREEN}✓ Your local changes were restored cleanly${NC}"
    return 0
  fi

  echo ""
  echo -e "${YELLOW}Some uncommitted local files overlap with the pulled updates:${NC}"
  git diff --name-only --diff-filter=U | while IFS= read -r f; do
    [ -n "$f" ] && echo -e "  ${RED}[Conflict]${NC} $f"
  done
  echo ""
  echo -e "  ${YELLOW}1)${NC} Keep MY local changes on conflicted files (Recommended)"
  echo -e "  ${YELLOW}2)${NC} Keep PULLED version on conflicted files"
  echo -e "  ${YELLOW}3)${NC} Stop and resolve manually (backup kept in stash@{0})"
  echo -n -e "${CYAN}Choose [1-3] (default 1): ${NC}"
  local choice
  read -r choice
  choice="$(strip_input "$choice")"
  choice="${choice:-1}"

  case "$choice" in
    1)
      # During git stash apply, --theirs is the stash (user's local work), --ours is HEAD
      while IFS= read -r f; do
        [ -n "$f" ] || continue
        if git show "stash@{0}:$f" >/dev/null 2>&1; then
          git checkout --theirs -- "$f" 2>/dev/null || git show "stash@{0}:$f" > "$f"
        fi
        git reset HEAD -- "$f" >/dev/null 2>&1 || true
      done < <(git diff --name-only --diff-filter=U)
      if [ -z "$(git diff --name-only --diff-filter=U)" ]; then
        git stash drop stash@{0} >/dev/null
        STASH_CREATED=0
        echo -e "${GREEN}✓ Kept your local changes on conflicted files & kept all pulled updates${NC}"
      else
        echo -e "${YELLOW}[WARN] Some conflicts remain — backup kept safely in stash@{0}.${NC}"
        exit 1
      fi
      ;;
    2)
      while IFS= read -r f; do
        [ -n "$f" ] || continue
        git checkout --ours -- "$f" 2>/dev/null || git rm -f -- "$f" >/dev/null 2>&1 || true
        git reset HEAD -- "$f" >/dev/null 2>&1 || true
      done < <(git diff --name-only --diff-filter=U)
      if [ -z "$(git diff --name-only --diff-filter=U)" ]; then
        git stash drop stash@{0} >/dev/null
        STASH_CREATED=0
        echo -e "${GREEN}✓ Kept pulled version on conflicted files${NC}"
      else
        echo -e "${YELLOW}[WARN] Some conflicts remain — backup kept safely in stash@{0}.${NC}"
        exit 1
      fi
      ;;
    *)
      echo -e "${YELLOW}Left conflict markers for manual resolution. Backup kept safely in stash@{0}.${NC}"
      exit 1
      ;;
  esac
}

# ─────────────────────────────────────────────────────────────────────────────
# Nha Protected Code Guard (prevents team merge from deleting Nha's code!)
# ─────────────────────────────────────────────────────────────────────────────

snapshot_protected_paths() {
  local pre_sha="$1"
  SNAPSHOT_PRESENT_PATHS=()
  local p
  for p in "${NHA_PROTECTED_PATHS[@]}"; do
    if git cat-file -e "${pre_sha}:${p}" 2>/dev/null; then
      SNAPSHOT_PRESENT_PATHS+=("$p")
    fi
  done
}

verify_and_restore_protected_paths() {
  local pre_sha="$1"
  if [ "${#SNAPSHOT_PRESENT_PATHS[@]}" -eq 0 ]; then
    return 0
  fi

  local restored=()
  local p
  for p in "${SNAPSHOT_PRESENT_PATHS[@]}"; do
    if ! git cat-file -e "HEAD:${p}" 2>/dev/null; then
      echo -e "  ${YELLOW}[Protected Restore]${NC} Team merge removed '${p}' — restoring your code from ${pre_sha:0:8}..."
      git checkout "$pre_sha" -- "$p"
      restored+=("$p")
    fi
  done

  if [ "${#restored[@]}" -gt 0 ]; then
    git add -- "${restored[@]}"
    git commit -m "chore(sync): preserve my protected files after team merge"
    echo -e "${GREEN}✓ Protected ${#restored[@]} path(s) from being lost during team merge:${NC}"
    for p in "${restored[@]}"; do
      echo -e "    ${GREEN}•${NC} $p"
    done
  else
    echo -e "${GREEN}✓ All ${#SNAPSHOT_PRESENT_PATHS[@]} protected paths (script/, templates, render.yaml, keep-alive) intact${NC}"
  fi
}

# ─────────────────────────────────────────────────────────────────────────────
# Flyway Migration Duplicate Version Detector
# ─────────────────────────────────────────────────────────────────────────────

check_flyway_duplicates() {
  local mig_dir="apps/backend/src/main/resources/db/migration"
  [ -d "$mig_dir" ] || return 0

  local dups=""
  local max_ver=0
  local list
  list="$(find "$mig_dir" -maxdepth 1 -type f -name 'V*__*.sql' -printf '%f\n' 2>/dev/null | sort || ls -1 "$mig_dir"/V*__*.sql 2>/dev/null | xargs -r -n1 basename | sort)"
  [ -n "$list" ] || return 0

  local dup_vers
  dup_vers="$(printf '%s\n' "$list" | sed -n 's/^V\([0-9][0-9]*\)__.*/\1/p' | sort -n | uniq -d || true)"
  max_ver="$(printf '%s\n' "$list" | sed -n 's/^V\([0-9][0-9]*\)__.*/\1/p' | sort -n | tail -n 1 || echo 0)"

  if [ -n "$dup_vers" ]; then
    echo ""
    echo -e "${RED}═══════════════════════════════════════════════════════════${NC}"
    echo -e "${RED}  [WARNING] FLYWAY DUPLICATE MIGRATION VERSION DETECTED!${NC}"
    echo -e "${RED}═══════════════════════════════════════════════════════════${NC}"
    echo -e "${YELLOW}Render/Backend startup WILL FAIL until duplicate version(s) are renumbered:${NC}"
    while IFS= read -r v; do
      [ -n "$v" ] || continue
      echo -e "  ${RED}Duplicate V${v}:${NC}"
      printf '%s\n' "$list" | grep "^V${v}__" | while IFS= read -r f; do
        echo -e "    - ${mig_dir}/${f}"
      done
    done <<< "$dup_vers"
    echo -e "${CYAN}Next free version number: V$((max_ver + 1))${NC}"
    echo -e "${RED}═══════════════════════════════════════════════════════════${NC}"
    echo ""
    return 1
  fi

  echo -e "${GREEN}✓ Flyway migrations clean (no duplicate versions, latest V${max_ver})${NC}"
  return 0
}

# ─────────────────────────────────────────────────────────────────────────────
# Sensitive (.env / key) & Oversized (>95MB) Staging Guard
# ─────────────────────────────────────────────────────────────────────────────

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

guard_staged_files() {
  local skipped_size=0
  local skipped_secret=0

  while IFS= read -r f; do
    [ -n "$f" ] || continue
    local base
    base="$(basename "$f")"

    # Block real .env files and private key files from accidental commit
    case "$base" in
      .env|.env.local|.env.prod|.env.production|.env.bak*|*.pem|*.key|*.p12)
        if [ "$base" != ".env.example" ]; then
          echo -e "  ${RED}[Blocked Secret]${NC} ${f} (unstaged automatically so secrets never leak to GitHub)"
          git reset HEAD -- "$f" >/dev/null 2>&1 || true
          skipped_secret=$((skipped_secret + 1))
          continue
        fi
        ;;
    esac

    if [ -f "$f" ]; then
      local size
      size="$(get_file_size "$f" 2>/dev/null || echo 0)"
      if [ "$size" -ge "$MAX_FILE_BYTES" ]; then
        local size_mb=$((size / 1024 / 1024))
        echo -e "  ${YELLOW}[Skipped >95MB]${NC} ${f} (${size_mb} MB — GitHub blocks files >100MB)"
        git reset HEAD -- "$f" >/dev/null 2>&1 || true
        skipped_size=$((skipped_size + 1))
      fi
    fi
  done < <(git diff --cached --name-only --diff-filter=AM)

  if [ "$skipped_secret" -gt 0 ]; then
    echo -e "${RED}Blocked ${skipped_secret} secret/env file(s) from being committed.${NC}"
  fi
  if [ "$skipped_size" -gt 0 ]; then
    echo -e "${YELLOW}Skipped ${skipped_size} oversized file(s) (>95MB).${NC}"
  fi
}

# ─────────────────────────────────────────────────────────────────────────────
# Incoming Updates Preview
# ─────────────────────────────────────────────────────────────────────────────

show_incoming_updates() {
  local target_ref="$1"
  local label="${2:-Incoming Updates}"
  local incoming_count
  incoming_count="$(git rev-list --count "HEAD..${target_ref}" 2>/dev/null || echo 0)"

  echo ""
  echo -e "${CYAN}── ${label} (${target_ref}) ─────────────────────────${NC}"
  if [ "$incoming_count" -eq 0 ]; then
    echo -e "  ${GREEN}✓ No new commits — already up to date.${NC}"
    echo ""
    return 0
  fi

  echo -e "  ${YELLOW}${incoming_count} new commit(s):${NC}"
  git log --max-count=15 --pretty=format:"  ${YELLOW}%h${NC} %s ${CYAN}(%an, %ar)${NC}" "HEAD..${target_ref}"
  echo ""
  if [ "$incoming_count" -gt 15 ]; then
    echo -e "  ${YELLOW}... and $((incoming_count - 15)) more commit(s)${NC}"
  fi

  echo ""
  echo -e "  ${CYAN}Files changed:${NC}"
  local file_count=0
  local touches_migration=0
  local touches_protected=0
  while IFS=$'\t' read -r status file1 file2; do
    [ -n "$status" ] || continue
    file_count=$((file_count + 1))
    case "$file1" in
      apps/backend/src/main/resources/db/migration/V*.sql) touches_migration=1 ;;
      script/*|render.yaml|.github/workflows/keep-alive.yml|*KhmerGrandHall3D*|*GoldenResidence*|*la-vie*) touches_protected=1 ;;
    esac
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
  if [ "$touches_migration" -eq 1 ]; then
    echo -e "  ${YELLOW}[Note] Incoming commits include Flyway migration(s) — auto duplicate check will run after merge.${NC}"
  fi
  if [ "$touches_protected" -eq 1 ]; then
    echo -e "  ${YELLOW}[Note] Incoming commits touch protected/custom paths — your protected files are guarded.${NC}"
  fi
  echo ""
}

# ─────────────────────────────────────────────────────────────────────────────
# Safe Interactive Merge Conflict Resolver
# ─────────────────────────────────────────────────────────────────────────────

resolve_merge_conflicts_safely() {
  local target_ref="$1"
  local mode="${2:-pull}" # pull or push

  echo ""
  echo -e "${YELLOW}Overlap detected between your code and ${target_ref}:${NC}"
  git diff --name-only --diff-filter=U | while IFS= read -r f; do
    [ -n "$f" ] && echo -e "  ${RED}[Conflict]${NC} $f"
  done
  echo ""
  echo -e "  ${YELLOW}1)${NC} Keep MY code on conflicted files + bring in all other updates (Recommended)"
  echo -e "  ${YELLOW}2)${NC} Keep INCOMING (${target_ref}) code on conflicted files + keep all my other files"
  echo -e "  ${YELLOW}3)${NC} Cancel merge cleanly (abort — zero data lost)"
  echo -e "  ${YELLOW}4)${NC} Stop here so I can resolve manually"
  echo -n -e "${CYAN}Choose [1-4] (default 1): ${NC}"
  local choice
  read -r choice
  choice="$(strip_input "$choice")"
  choice="${choice:-1}"

  case "$choice" in
    1)
      while IFS= read -r f; do
        [ -n "$f" ] || continue
        if git cat-file -e "HEAD:${f}" 2>/dev/null; then
          git checkout --ours -- "$f"
          git add -- "$f"
        else
          # File did not exist on HEAD (added by them vs deleted/renamed by us): keep incoming safely rather than deleting blindly
          git checkout --theirs -- "$f" 2>/dev/null && git add -- "$f" || git rm -f -- "$f" >/dev/null 2>&1 || true
        fi
      done < <(git diff --name-only --diff-filter=U)
      git commit --no-edit
      echo -e "${GREEN}✓ Merged cleanly (kept YOUR code on overlapping files + included all other updates)${NC}"
      ;;
    2)
      while IFS= read -r f; do
        [ -n "$f" ] || continue
        if git cat-file -e "MERGE_HEAD:${f}" 2>/dev/null; then
          git checkout --theirs -- "$f"
          git add -- "$f"
        else
          # Incoming deleted it — if it's one of Nha's protected paths, keep ours anyway!
          local is_protected=0
          local p
          for p in "${NHA_PROTECTED_PATHS[@]}"; do
            if [ "$f" = "$p" ] || [[ "$f" == "${p}/"* ]]; then
              is_protected=1
              break
            fi
          done
          if [ "$is_protected" -eq 1 ] && git cat-file -e "HEAD:${f}" 2>/dev/null; then
            echo -e "  ${GREEN}[Protected]${NC} Keeping your file '$f' even though incoming deleted it"
            git checkout --ours -- "$f"
            git add -- "$f"
          else
            git rm -f -- "$f" >/dev/null 2>&1 || true
          fi
        fi
      done < <(git diff --name-only --diff-filter=U)
      git commit --no-edit
      echo -e "${GREEN}✓ Merged cleanly (kept INCOMING code on overlapping files + protected your files)${NC}"
      ;;
    3)
      git merge --abort
      if [ "$mode" = "pull" ]; then
        safe_stash_restore
      else
        return_to_original_branch
      fi
      echo -e "${YELLOW}Cancelled cleanly. Your repo is back to its previous state.${NC}"
      exit 0
      ;;
    *)
      echo -e "${YELLOW}Stopped for manual resolution. After fixing conflicts, run:${NC}"
      echo "  git add ."
      echo "  git commit --no-edit"
      if [ "$STASH_CREATED" -eq 1 ]; then
        echo "  git stash pop"
      fi
      if [ -n "$LAST_BACKUP_REF" ]; then
        echo -e "${CYAN}Or undo everything via rollback script (backup: ${LAST_BACKUP_REF}).${NC}"
      fi
      exit 1
      ;;
  esac
}

# ─────────────────────────────────────────────────────────────────────────────
# Commit Message Menu (shared by my-repo & team push)
# ─────────────────────────────────────────────────────────────────────────────

prompt_commit_message() {
  local title="$1"
  echo ""
  echo -e "${CYAN}═══════════════════════════════════════════════════${NC}"
  echo -e "${CYAN}  ${title}${NC}"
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
  echo -n -e "${CYAN}Select an option [0-32]: ${NC}"

  local choice
  read -r choice
  choice="$(strip_input "$choice")"
  choice="${choice//[[:space:]]/}"

  case "$choice" in
    1)  COMMIT_MSG="Update backend API endpoints" ;;
    2)  COMMIT_MSG="Fix backend bug" ;;
    3)  COMMIT_MSG="Add backend feature" ;;
    4)  COMMIT_MSG="Update backend security/auth" ;;
    5)  COMMIT_MSG="Update database schema/migration" ;;
    6)  COMMIT_MSG="Update user interface/UI" ;;
    7)  COMMIT_MSG="Update chat bot" ;;
    8)  COMMIT_MSG="Update pages & layouts" ;;
    9)  COMMIT_MSG="Fix frontend-user bug" ;;
    10) COMMIT_MSG="Add user-facing feature" ;;
    11) COMMIT_MSG="Update invitation templates" ;;
    12) COMMIT_MSG="Update admin dashboard" ;;
    13) COMMIT_MSG="Fix admin panel bug" ;;
    14) COMMIT_MSG="Add admin feature" ;;
    15) COMMIT_MSG="Update telegram bot" ;;
    16) COMMIT_MSG="Fix telegram bot webhook" ;;
    17) COMMIT_MSG="Add telegram bot feature" ;;
    18) COMMIT_MSG="Update environment configuration" ;;
    19) COMMIT_MSG="Update dependencies" ;;
    20) COMMIT_MSG="Update dev scripts" ;;
    21) COMMIT_MSG="Update documentation" ;;
    22) COMMIT_MSG="Update payment flow" ;;
    23) COMMIT_MSG="Fix payment bug" ;;
    24) COMMIT_MSG="Add payment feature (ABA PayWay / KHQR)" ;;
    25) COMMIT_MSG="Refactor code" ;;
    26) COMMIT_MSG="Update tests" ;;
    27) COMMIT_MSG="Performance improvements" ;;
    28) COMMIT_MSG="Security updates" ;;
    29) COMMIT_MSG="General bug fixes" ;;
    30) COMMIT_MSG="WIP: Work in progress" ;;
    31) COMMIT_MSG="Update project" ;;
    32)
      echo -n -e "${CYAN}Enter custom commit message: ${NC}"
      read -r COMMIT_MSG
      COMMIT_MSG="$(strip_input "$COMMIT_MSG")"
      [ -n "$COMMIT_MSG" ] || fail "Commit message cannot be empty."
      ;;
    0)
      echo -e "${YELLOW}Cancelled.${NC}"
      exit 0
      ;;
    *)
      fail "Invalid choice."
      ;;
  esac
}

# ─────────────────────────────────────────────────────────────────────────────
# Interactive Safe Rollback / Reback Engine
# ─────────────────────────────────────────────────────────────────────────────

run_rollback_menu() {
  local remote_name="$1"
  local repo_url="$2"
  local repo_label="$3"
  local allow_force_push="${4:-0}" # 1 for my-repo (origin), 0 for team (upstream)

  ensure_clean_git_state
  ensure_remote_url "$remote_name" "$repo_url"

  local branch
  branch="$(get_current_branch)"

  echo ""
  echo -e "${CYAN}═══════════════════════════════════════════════════════════${NC}"
  echo -e "${CYAN}  Koupreng Safe Git Rollback / Reback (${repo_label})${NC}"
  echo -e "${CYAN}═══════════════════════════════════════════════════════════${NC}"
  echo -e "${GREEN}Current branch:${NC} ${YELLOW}${branch}${NC} ($(git rev-parse --short HEAD))"
  echo -e "${GREEN}Target remote:${NC}  ${YELLOW}${remote_name}${NC} (${repo_url})"
  echo ""
  echo -e "  ${YELLOW}1)${NC} Undo last Pull/Push/Merge (restore from auto-backup snapshot — FASTEST & SAFEST)"
  echo -e "  ${YELLOW}2)${NC} Safe Revert a commit (creates new revert commit — SAFE for pushed/Render history)"
  echo -e "  ${YELLOW}3)${NC} Reset local branch back to a previous commit (choose keep or discard changes)"
  echo -e "  ${YELLOW}4)${NC} Restore my protected files / specific file from any backup or commit"
  echo -e "  ${YELLOW}5)${NC} Reset local branch to match ${remote_name}/${branch} (or ${remote_name}/${DEFAULT_BRANCH})"
  echo -e "  ${YELLOW}6)${NC} View recent git history & auto-backups (read-only)"
  echo -e "  ${RED}0)${NC} Cancel and exit"
  echo ""
  echo -n -e "${CYAN}Choose an option [0-6]: ${NC}"
  local choice
  read -r choice
  choice="$(strip_input "$choice")"

  case "$choice" in
    1)
      # Restore from refs/backups/*
      local backups=()
      while IFS= read -r ref; do
        [ -n "$ref" ] && backups+=("$ref")
      done < <(git for-each-ref --sort=-committerdate --count=15 --format='%(refname)' refs/backups/)

      if [ "${#backups[@]}" -eq 0 ]; then
        echo -e "${YELLOW}No auto-backup snapshots found yet. Use Option 2 or 3 to pick from git log.${NC}"
        exit 0
      fi

      echo ""
      echo -e "${CYAN}Available auto-backup snapshots (newest first):${NC}"
      local idx=1
      local ref short_sha subject when
      for ref in "${backups[@]}"; do
        short_sha="$(git rev-parse --short "$ref")"
        subject="$(git log -1 --pretty=format:'%s' "$ref")"
        when="$(git log -1 --pretty=format:'%ar' "$ref")"
        echo -e "  ${YELLOW}${idx})${NC} ${MAGENTA}${ref#refs/backups/}${NC} -> ${YELLOW}${short_sha}${NC} ${subject} ${CYAN}(${when})${NC}"
        idx=$((idx + 1))
      done
      echo ""
      echo -n -e "${CYAN}Pick backup number [1-${#backups[@]}] (default 1, or 0 to cancel): ${NC}"
      local pick
      read -r pick
      pick="$(strip_input "$pick")"
      pick="${pick:-1}"
      [ "$pick" = "0" ] && { echo -e "${YELLOW}Cancelled.${NC}"; exit 0; }
      if ! [[ "$pick" =~ ^[0-9]+$ ]] || [ "$pick" -lt 1 ] || [ "$pick" -gt "${#backups[@]}" ]; then
        fail "Invalid backup number."
      fi

      local chosen_ref="${backups[$((pick - 1))]}"
      local chosen_sha
      chosen_sha="$(git rev-parse "$chosen_ref")"

      echo ""
      echo -e "${YELLOW}Will restore branch '${branch}' back to:${NC} ${chosen_ref#refs/backups/} (${chosen_sha:0:8})"
      echo -n -e "${YELLOW}Confirm restore? (A backup of current HEAD will be saved first) [Y/n]: ${NC}"
      local conf
      read -r conf
      conf="$(strip_input "$conf")"
      [[ "$conf" =~ ^[Nn] ]] && { echo -e "${YELLOW}Cancelled.${NC}"; exit 0; }

      safe_stash_push "pre-rollback auto-stash ${branch}"
      create_safety_backup "pre-rollback"
      git reset --hard "$chosen_sha"
      safe_stash_restore

      echo -e "\n${GREEN}✓ Restored '${branch}' cleanly to ${chosen_sha:0:8} (${chosen_ref#refs/backups/})!${NC}"
      if [ "$allow_force_push" -eq 1 ]; then
        echo -n -e "${YELLOW}Also update remote '${remote_name}/${branch}' with --force-with-lease? [y/N]: ${NC}"
        local push_ans
        read -r push_ans
        push_ans="$(strip_input "$push_ans")"
        if [[ "$push_ans" =~ ^[Yy] ]]; then
          git push --force-with-lease "$remote_name" "$branch"
          echo -e "${GREEN}✓ Remote ${remote_name}/${branch} updated.${NC}"
        fi
      else
        echo -e "${CYAN}[INFO] Local branch restored. Team repo (${remote_name}) is untouched (never force-pushed).${NC}"
      fi
      ;;

    2)
      # Safe git revert (works for normal & merge commits)
      echo ""
      echo -e "${CYAN}Recent commits on '${branch}':${NC}"
      git log -n 15 --pretty=format:"  ${YELLOW}%h${NC} %s ${CYAN}(%an, %ar)${NC}"
      echo ""
      echo ""
      echo -n -e "${CYAN}Enter commit hash to safely revert (e.g. a1b2c3d): ${NC}"
      local target_sha
      read -r target_sha
      target_sha="$(strip_input "$target_sha")"
      [ -n "$target_sha" ] || fail "Commit hash cannot be empty."
      git rev-parse --verify "${target_sha}^{commit}" >/dev/null 2>&1 || fail "Commit '${target_sha}' not found."

      safe_stash_push "pre-revert auto-stash ${branch}"
      create_safety_backup "pre-revert"

      local parent_count
      parent_count="$(git rev-list --parents -n 1 "$target_sha" | awk '{print NF - 1}')"
      if [ "$parent_count" -gt 1 ]; then
        echo -e "${BLUE}Merge commit detected — reverting with -m 1 (preserving mainline)...${NC}"
        if ! git revert -m 1 --no-edit "$target_sha"; then
          echo -e "${RED}Revert had conflicts. Resolve with 'git status', then 'git revert --continue' or 'git revert --abort'.${NC}"
          exit 1
        fi
      else
        if ! git revert --no-edit "$target_sha"; then
          echo -e "${RED}Revert had conflicts. Resolve with 'git status', then 'git revert --continue' or 'git revert --abort'.${NC}"
          exit 1
        fi
      fi
      safe_stash_restore
      echo -e "\n${GREEN}✓ Created clean revert commit for ${target_sha}.${NC}"

      echo -n -e "${YELLOW}Push this revert commit to ${remote_name}/${branch}? [y/N]: ${NC}"
      local push_ans
      read -r push_ans
      push_ans="$(strip_input "$push_ans")"
      if [[ "$push_ans" =~ ^[Yy] ]]; then
        git push "$remote_name" "$branch"
        echo -e "${GREEN}✓ Pushed revert commit to ${remote_name}/${branch}.${NC}"
      fi
      ;;

    3)
      # Reset local branch to chosen commit
      echo ""
      echo -e "${CYAN}Recent commits on '${branch}':${NC}"
      git log -n 15 --pretty=format:"  ${YELLOW}%h${NC} %s ${CYAN}(%an, %ar)${NC}"
      echo ""
      echo ""
      echo -n -e "${CYAN}Enter target commit hash to reset back to: ${NC}"
      local target_sha
      read -r target_sha
      target_sha="$(strip_input "$target_sha")"
      [ -n "$target_sha" ] || fail "Commit hash cannot be empty."
      git rev-parse --verify "${target_sha}^{commit}" >/dev/null 2>&1 || fail "Commit '${target_sha}' not found."

      echo ""
      echo -e "  ${YELLOW}1)${NC} --soft  (keep changes staged — safest)"
      echo -e "  ${YELLOW}2)${NC} --mixed (keep changes unstaged in files)"
      echo -e "  ${YELLOW}3)${NC} --hard  (discard commits & file changes after ${target_sha})"
      echo -n -e "${CYAN}Choose reset mode [1-3] (default 1): ${NC}"
      local mode_pick
      read -r mode_pick
      mode_pick="$(strip_input "$mode_pick")"
      mode_pick="${mode_pick:-1}"

      local reset_flag="--soft"
      case "$mode_pick" in
        1) reset_flag="--soft" ;;
        2) reset_flag="--mixed" ;;
        3) reset_flag="--hard" ;;
        *) fail "Invalid reset mode." ;;
      esac

      create_safety_backup "pre-reset"
      git reset "$reset_flag" "$target_sha"
      echo -e "\n${GREEN}✓ Reset '${branch}' (${reset_flag}) to ${target_sha}. Backup saved at ${LAST_BACKUP_REF}.${NC}"

      if [ "$allow_force_push" -eq 1 ] && [ "$reset_flag" = "--hard" ]; then
        echo -n -e "${YELLOW}Type YES to force-with-lease push this rollback to ${remote_name}/${branch} (or Enter to skip): ${NC}"
        local fp_ans
        read -r fp_ans
        fp_ans="$(strip_input "$fp_ans")"
        if [ "$fp_ans" = "YES" ]; then
          git push --force-with-lease "$remote_name" "$branch"
          echo -e "${GREEN}✓ Remote ${remote_name}/${branch} rolled back.${NC}"
        fi
      fi
      ;;

    4)
      # Restore Nha's protected files or specific file path from any ref/commit
      echo ""
      echo -e "${CYAN}Recent commits & backups:${NC}"
      git for-each-ref --sort=-committerdate --count=5 --format="  ${MAGENTA}%(refname:short)${NC} -> %(objectname:short) %(subject)" refs/backups/
      git log -n 10 --pretty=format:"  ${YELLOW}%h${NC} %s ${CYAN}(%an, %ar)${NC}"
      echo ""
      echo ""
      echo -n -e "${CYAN}Enter source commit/backup ref (e.g. origin/main or commit hash): ${NC}"
      local src_ref
      read -r src_ref
      src_ref="$(strip_input "$src_ref")"
      [ -n "$src_ref" ] || fail "Source ref cannot be empty."
      git rev-parse --verify "${src_ref}^{commit}" >/dev/null 2>&1 || fail "Ref '${src_ref}' not found."

      echo ""
      echo -e "  ${YELLOW}1)${NC} Restore ALL Nha protected paths (script/, KhmerGrandHall3D, GoldenResidence, LaVie, render.yaml, keep-alive)"
      echo -e "  ${YELLOW}2)${NC} Restore a specific file or folder path"
      echo -n -e "${CYAN}Choose [1-2] (default 1): ${NC}"
      local r_choice
      read -r r_choice
      r_choice="$(strip_input "$r_choice")"
      r_choice="${r_choice:-1}"

      create_safety_backup "pre-file-restore"
      if [ "$r_choice" = "1" ]; then
        local count=0
        local p
        for p in "${NHA_PROTECTED_PATHS[@]}"; do
          if git cat-file -e "${src_ref}:${p}" 2>/dev/null; then
            git checkout "$src_ref" -- "$p"
            echo -e "  ${GREEN}[Restored]${NC} $p"
            count=$((count + 1))
          fi
        done
        echo -e "\n${GREEN}✓ Restored ${count} protected path(s) from ${src_ref}. Review with 'git status' and commit when ready.${NC}"
      else
        echo -n -e "${CYAN}Enter file or folder path (e.g. script/ or apps/frontend-user/...): ${NC}"
        local target_path
        read -r target_path
        target_path="$(strip_input "$target_path")"
        [ -n "$target_path" ] || fail "Path cannot be empty."
        git checkout "$src_ref" -- "$target_path"
        echo -e "\n${GREEN}✓ Restored '${target_path}' from ${src_ref}. Review with 'git status'.${NC}"
      fi
      ;;

    5)
      echo -e "${BLUE}Fetching latest ${remote_name}...${NC}"
      git fetch "$remote_name" --prune
      local target_remote_branch="$branch"
      if ! remote_branch_exists "$remote_name" "$target_remote_branch"; then
        target_remote_branch="$DEFAULT_BRANCH"
      fi
      echo -e "${YELLOW}This will reset local '${branch}' to match '${remote_name}/${target_remote_branch}'.${NC}"
      echo -e "${YELLOW}Your current HEAD will be backed up first AND uncommitted changes will be stashed.${NC}"
      echo -n -e "${YELLOW}Proceed? [y/N]: ${NC}"
      local conf
      read -r conf
      conf="$(strip_input "$conf")"
      [[ "$conf" =~ ^[Yy] ]] || { echo -e "${YELLOW}Cancelled.${NC}"; exit 0; }

      safe_stash_push "pre-remote-reset auto-stash ${branch}"
      create_safety_backup "pre-remote-reset"
      git reset --hard "${remote_name}/${target_remote_branch}"
      safe_stash_restore
      echo -e "\n${GREEN}✓ Local '${branch}' now matches ${remote_name}/${target_remote_branch}. Backup: ${LAST_BACKUP_REF}${NC}"
      ;;

    6)
      echo ""
      echo -e "${CYAN}── Auto-Backups (refs/backups/) ─────────────────────────${NC}"
      git for-each-ref --sort=-committerdate --count=15 --format="  ${MAGENTA}%(refname:short)${NC} -> ${YELLOW}%(objectname:short)${NC} %(subject) ${CYAN}(%(committerdate:relative))${NC}" refs/backups/ || true
      echo ""
      echo -e "${CYAN}── Recent Commits on '${branch}' ────────────────────────${NC}"
      git log -n 15 --pretty=format:"  ${YELLOW}%h${NC} %s ${CYAN}(%an, %ar)${NC}"
      echo ""
      echo ""
      ;;

    0)
      echo -e "${YELLOW}Cancelled.${NC}"
      exit 0
      ;;

    *)
      fail "Invalid choice."
      ;;
  esac
}
