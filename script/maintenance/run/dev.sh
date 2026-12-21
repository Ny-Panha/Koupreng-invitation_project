#!/usr/bin/env bash
# ==============================================================================
# Koupreng Project - Full Stack Cross-Platform Dev Orchestrator
# Author: Nha & Antigravity
# Environment: WSL2 (Kali/Ubuntu), Windows (Git Bash), and Linux
# Runs: Backend (:8080) + Frontend User (:5173) + Frontend Admin (:5174)
# ==============================================================================

set -eo pipefail

SCRIPT_DIR="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd -P)"
ROOT_DIR="$(git rev-parse --show-toplevel 2>/dev/null || (cd "$SCRIPT_DIR/../../.." && pwd -P))"

# Detect Windows (Git Bash / MSYS2 / Cygwin) vs WSL2 vs Native Linux
IS_WINDOWS=false
IS_WSL=false
case "$(uname -s 2>/dev/null || echo "")" in
  MINGW*|MSYS*|CYGWIN*) IS_WINDOWS=true ;;
esac

# Prevent MSYS2/Git Bash from rewriting POSIX-style frontend env values (e.g. VITE_API_URL=/api -> C:/Program Files/Git/api)
if [ "$IS_WINDOWS" = true ]; then
  export MSYS2_ENV_CONV_EXCL="${MSYS2_ENV_CONV_EXCL:+${MSYS2_ENV_CONV_EXCL};}VITE_"
fi
if [ "$IS_WINDOWS" = false ] && grep -qiE "microsoft|wsl" /proc/version 2>/dev/null; then
  IS_WSL=true
fi

# Detect whether to invoke Windows npm.cmd when running inside WSL2 without Linux node
USE_WIN_NPM=false
if [ "$IS_WSL" = true ] && ! command -v node >/dev/null 2>&1; then
  if command -v cmd.exe >/dev/null 2>&1; then
    USE_WIN_NPM=true
  fi
fi

run_npm() {
  if [ "$USE_WIN_NPM" = true ]; then
    cmd.exe /c npm.cmd "$@"
  else
    npm "$@"
  fi
}

# Colors & Formatting
GREEN=$'\033[0;32m'
CYAN=$'\033[0;36m'
YELLOW=$'\033[1;33m'
RED=$'\033[0;31m'
BOLD=$'\033[1m'
NC=$'\033[0m'

ENABLE_NGROK=false
ENABLE_BOT=false
RUN_BACKEND=true
RUN_USER=true
RUN_ADMIN=true
SKIP_INSTALL=false

# Parse flags
for arg in "$@"; do
  arg="${arg%$'\r'}"
  case "$arg" in
    --ngrok)
      ENABLE_NGROK=true
      ;;
    --bot)
      ENABLE_BOT=true
      ;;
    --admin|--admin-only)
      RUN_ADMIN=true
      RUN_USER=false
      ;;
    --user|--user-only)
      RUN_USER=true
      RUN_ADMIN=false
      ;;
    --ui|--ui-only|--no-backend)
      RUN_BACKEND=false
      RUN_USER=true
      RUN_ADMIN=true
      ;;
    --backend|--backend-only)
      RUN_BACKEND=true
      RUN_USER=false
      RUN_ADMIN=false
      ;;
    --fast|--no-install|--skip-install)
      SKIP_INSTALL=true
      ;;
    --no-ngrok)
      ENABLE_NGROK=false
      ;;
    --help|-h)
      echo "${BOLD}Usage:${NC} ./script/maintenance/run/dev.sh [OPTIONS]"
      echo ""
      echo "Options:"
      echo "  --ui, --ui-only   Run Frontend User + Frontend Admin only (Fastest)"
      echo "  --admin           Run Backend + Frontend Admin only"
      echo "  --user            Run Backend + Frontend User only"
      echo "  --backend-only    Run Backend only"
      echo "  --ngrok           Launch ngrok tunnel for Frontend (:5173)"
      echo "  --bot             Launch Telegram Bot service (:8000)"
      echo "  --fast            Skip automatic npm ci dependency check"
      echo "  --no-ngrok        Run locally without tunnel (default)"
      echo "  --help, -h        Show this help message"
      exit 0
      ;;
  esac
done

cd "${ROOT_DIR}"

# Safely load .env (handles Windows CRLF line endings cleanly)
if [ -f "${ROOT_DIR}/.env" ]; then
  while IFS= read -r raw_line || [ -n "$raw_line" ]; do
    line="${raw_line%$'\r'}"
    [[ -z "$line" || "$line" =~ ^[[:space:]]*# ]] && continue
    if [[ "$line" =~ ^[[:space:]]*([A-Za-z_][A-Za-z0-9_]*)=(.*)$ ]]; then
      key="${BASH_REMATCH[1]}"
      val="${BASH_REMATCH[2]}"
      if [[ "$val" =~ ^\"(.*)\"$ ]]; then
        val="${BASH_REMATCH[1]}"
      elif [[ "$val" =~ ^\'(.*)\'$ ]]; then
        val="${BASH_REMATCH[1]}"
      fi
      export "${key}=${val}"
    fi
  done < "${ROOT_DIR}/.env"
fi

export SPRING_PROFILES_ACTIVE="${SPRING_PROFILES_ACTIVE:-dev}"
export SPRING_FLYWAY_IGNORE_MIGRATION_PATTERNS="${SPRING_FLYWAY_IGNORE_MIGRATION_PATTERNS:-*:missing}"

# Auto-detect native Java 25 on Windows Git Bash (avoids slow WSL /mnt/e 9P fallback)
if [ "$IS_WINDOWS" = true ]; then
  if [ -n "${JAVA_HOME:-}" ]; then
    java_home_posix="$JAVA_HOME"
    if command -v cygpath >/dev/null 2>&1; then
      java_home_posix="$(cygpath -u "$JAVA_HOME")"
    fi
    if [ -x "$java_home_posix/bin/java.exe" ] || [ -x "$java_home_posix/bin/java" ]; then
      export PATH="$java_home_posix/bin:$PATH"
    fi
  fi
  if ! command -v java >/dev/null 2>&1; then
    for jdk_dir in \
      "/c/Program Files/Eclipse Adoptium"/jdk-25* \
      "/c/Program Files/Java"/jdk-25* \
      "/c/Program Files/Microsoft"/jdk-25* \
      "/c/Program Files/Android/Android Studio/jbr" \
      "${HOME}/.jdks"/*25*; do
      if [ -x "$jdk_dir/bin/java.exe" ] || [ -x "$jdk_dir/bin/java" ]; then
        export JAVA_HOME="$jdk_dir"
        if command -v cygpath >/dev/null 2>&1; then
          export JAVA_HOME="$(cygpath -w "$jdk_dir")"
        fi
        export PATH="$jdk_dir/bin:$PATH"
        break
      fi
    done
  fi
fi

PLATFORM_LABEL="LINUX"
if [ "$IS_WSL" = true ]; then
  PLATFORM_LABEL="WSL2 (KALI / WINDOWS)"
elif [ "$IS_WINDOWS" = true ]; then
  PLATFORM_LABEL="WINDOWS (GIT BASH)"
fi

echo "${BOLD}${CYAN}======================================================${NC}"
echo "${BOLD}${YELLOW}   KOUPRENG FULL STACK DEV RUNNER (${PLATFORM_LABEL})${NC}"
echo "${BOLD}${CYAN}======================================================${NC}"

# Check if a local TCP port is listening
is_port_open() {
  local port="$1"
  if [ "$IS_WINDOWS" = true ]; then
    netstat.exe -ano 2>/dev/null | grep -E ":${port}[[:space:]].*LISTENING" >/dev/null 2>&1
  else
    timeout 2 bash -c "cat </dev/null >/dev/tcp/127.0.0.1/${port}" >/dev/null 2>&1
  fi
}

# Kill stale process listening on a port (handles Linux, WSL2 + Windows host processes)
free_port() {
  local port="$1"
  if [ "$IS_WINDOWS" = false ]; then
    local pids
    pids="$(fuser "${port}/tcp" 2>/dev/null || lsof -ti :"${port}" 2>/dev/null || true)"
    if [ -n "$pids" ]; then
      echo "  ${YELLOW}[*] Freeing busy port :${port} (Linux PID ${pids})...${NC}"
      kill -9 $pids 2>/dev/null || true
      sleep 0.5
    fi
  fi
  if [ "$IS_WINDOWS" = true ] || [ "$IS_WSL" = true ]; then
    if command -v netstat.exe >/dev/null 2>&1 && command -v taskkill.exe >/dev/null 2>&1; then
      local wpids
      wpids="$(netstat.exe -ano 2>/dev/null | grep -E ":${port}[[:space:]].*LISTENING" | awk '{print $NF}' | tr -d '\r' | sort -u || true)"
      if [ -n "$wpids" ]; then
        for pid in $wpids; do
          if [ -n "$pid" ] && [ "$pid" != "0" ] && [ "$pid" != "4" ]; then
            echo "  ${YELLOW}[*] Freeing busy port :${port} (Windows PID ${pid})...${NC}"
            if [ "$IS_WINDOWS" = true ]; then
              taskkill.exe //PID "$pid" //T //F >/dev/null 2>&1 || true
            else
              taskkill.exe /PID "$pid" /T /F >/dev/null 2>&1 || true
            fi
          fi
        done
        sleep 0.5
      fi
    fi
    # Also free stale WSL-hosted listeners (e.g. previous WSL fallback backend on :8080)
    if [ "$IS_WINDOWS" = true ] && [ "$port" = "8080" ] && command -v wsl.exe >/dev/null 2>&1; then
      if curl --noproxy 127.0.0.1 --max-time 1 -sS "http://127.0.0.1:${port}/" >/dev/null 2>&1; then
        echo "  ${YELLOW}[*] Freeing stale WSL process on :${port}...${NC}"
        wsl.exe bash -c "fuser -k ${port}/tcp 2>/dev/null || true" >/dev/null 2>&1 || true
        sleep 0.5
      fi
    fi
  fi
}

# Find mysql client binary on Windows Git Bash, WSL2, or Linux
find_mysql_bin() {
  if command -v mysql >/dev/null 2>&1; then
    command -v mysql
    return 0
  fi
  if command -v mariadb >/dev/null 2>&1; then
    command -v mariadb
    return 0
  fi
  local prefix=""
  if [ "$IS_WINDOWS" = true ]; then
    prefix="/c"
  elif [ "$IS_WSL" = true ]; then
    prefix="/mnt/c"
  fi
  if [ -n "$prefix" ]; then
    for candidate in \
      "${prefix}/Program Files/MySQL/MySQL Server 9.5/bin/mysql.exe" \
      "${prefix}/Program Files/MySQL/MySQL Server 8.4/bin/mysql.exe" \
      "${prefix}/Program Files/MySQL/MySQL Server 8.0/bin/mysql.exe" \
      "${prefix}"/laragon/bin/mysql/*/bin/mysql.exe \
      "${prefix}/xampp/mysql/bin/mysql.exe"; do
      if [ -f "$candidate" ]; then
        echo "$candidate"
        return 0
      fi
    done
  fi
  return 1
}

ensure_database_ready() {
  echo ""
  echo "${BOLD}[1/4] Checking Database Service (port 3306)...${NC}"
  if is_port_open 3306; then
    echo "  ${GREEN}[OK] MySQL/MariaDB is active on port 3306${NC}"
  elif [ "$IS_WINDOWS" = true ] || [ "$IS_WSL" = true ]; then
    local started=false
    local prefix="/c"
    [ "$IS_WSL" = true ] && prefix="/mnt/c"
    for svc in MySQL95 MySQL84 MySQL80 MySQL MariaDB; do
      if sc.exe query "$svc" >/dev/null 2>&1; then
        echo "  ${YELLOW}[*] Starting Windows service ${svc}...${NC}"
        net.exe start "$svc" >/dev/null 2>&1 || true
        sleep 2
        if is_port_open 3306; then
          echo "  ${GREEN}[OK] Database service ${svc} started on port 3306${NC}"
          started=true
          break
        fi
      fi
    done
    if [ "$started" = false ]; then
      for mysqld in "${prefix}"/laragon/bin/mysql/*/bin/mysqld.exe; do
        if [ -f "$mysqld" ]; then
          echo "  ${YELLOW}[*] Auto-starting Laragon MySQL server...${NC}"
          "$mysqld" >/dev/null 2>&1 &
          PIDS+=($!)
          for _ in $(seq 1 15); do
            sleep 1
            if is_port_open 3306; then
              echo "  ${GREEN}[OK] Laragon MySQL started on port 3306${NC}"
              started=true
              break
            fi
          done
          break
        fi
      done
    fi
    if [ "$started" = false ]; then
      echo "  ${YELLOW}[!] Port 3306 is not open. Please start MySQL/Laragon first.${NC}"
    fi
  else
    if systemctl is-active --quiet mariadb 2>/dev/null; then
      echo "  ${GREEN}[OK] MariaDB service is active on port 3306${NC}"
    elif systemctl is-active --quiet mysql 2>/dev/null; then
      echo "  ${GREEN}[OK] MySQL service is active on port 3306${NC}"
    else
      echo "  ${YELLOW}[*] Starting database service...${NC}"
      sudo systemctl start mariadb 2>/dev/null || sudo systemctl start mysql 2>/dev/null || true
      echo "  ${GREEN}[OK] Database started${NC}"
    fi
  fi

  # Ensure koupreng_db exists with configured credentials
  local mysql_bin
  if mysql_bin="$(find_mysql_bin 2>/dev/null)"; then
    local db_user="${DB_USERNAME:-root}"
    local db_pass="${DB_PASSWORD:-123456}"
    if "$mysql_bin" -h 127.0.0.1 -u "$db_user" -p"$db_pass" -e "CREATE DATABASE IF NOT EXISTS koupreng_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;" >/dev/null 2>&1; then
      echo "  ${GREEN}[OK] Database 'koupreng_db' verified (user=${db_user})${NC}"
    else
      echo "  ${YELLOW}[!] Could not verify 'koupreng_db' with DB_USERNAME=${db_user}. Check DB_PASSWORD in .env.${NC}"
    fi
  fi
}

ensure_frontend_deps() {
  local app_dir="$1"
  local app_name="$2"
  if [ "$SKIP_INSTALL" = true ]; then
    return 0
  fi
  local has_vite=false
  if [ -f "${app_dir}/node_modules/.bin/vite" ] || [ -f "${app_dir}/node_modules/.bin/vite.cmd" ]; then
    has_vite=true
  fi
  if [ "$has_vite" = true ]; then
    # Re-sync dependencies automatically if package-lock.json was updated (e.g. after pulling team updates)
    if [ ! -f "${app_dir}/package-lock.json" ] || [ ! -f "${app_dir}/node_modules/.package-lock.json" ] || [ "${app_dir}/node_modules/.package-lock.json" -nt "${app_dir}/package-lock.json" ]; then
      return 0
    fi
    echo "  ${YELLOW}[*] Detected updated package-lock.json in ${app_name} — refreshing packages via npm ci...${NC}"
  fi
  if [ ! -f "${app_dir}/package-lock.json" ]; then
    echo "  ${RED}[ERROR] ${app_name} dependencies missing and package-lock.json not found.${NC}"
    exit 1
  fi
  echo "  ${CYAN}[*] Installing ${app_name} dependencies via npm ci...${NC}"
  (cd "${app_dir}" && run_npm ci --no-audit --no-fund)
}

# Track child PIDs
PIDS=()
CLEANED_UP=false

cleanup() {
  if [ "$CLEANED_UP" = true ]; then
    return 0
  fi
  CLEANED_UP=true
  echo ""
  echo "${YELLOW}[STOP] Shutting down all Koupreng dev services...${NC}"
  for pid in "${PIDS[@]}"; do
    if kill -0 "$pid" 2>/dev/null; then
      kill -TERM "$pid" 2>/dev/null || kill -9 "$pid" 2>/dev/null || true
    fi
  done
  if [ "$IS_WINDOWS" = true ] || [ "$IS_WSL" = true ]; then
    [ "$RUN_BACKEND" = true ] && free_port 8080
    [ "$RUN_USER" = true ] && free_port 5173
    [ "$RUN_ADMIN" = true ] && free_port 5174
    [ "$ENABLE_BOT" = true ] && free_port 8000
  fi
  wait 2>/dev/null || true
  echo "${GREEN}[OK] All services stopped cleanly.${NC}"
  exit 0
}

trap cleanup SIGINT SIGTERM EXIT

# 1. Database Check & Start + Backend (:8080)
if [ "$RUN_BACKEND" = true ]; then
  ensure_database_ready

  free_port 8080
  echo ""
  echo "${BOLD}[2/4] Starting Backend (Spring Boot on :8080, profile=${SPRING_PROFILES_ACTIVE})...${NC}"
  (
    cd "${ROOT_DIR}/apps/backend"
    MVN_OFFLINE_FLAG=""
    if [ "${DEV_MAVEN_ONLINE:-false}" != "true" ] && [ -d "${HOME}/.m2/repository/org/springframework/boot" ]; then
      MVN_OFFLINE_FLAG="-o"
    fi
    if [ "$IS_WINDOWS" = true ]; then
      if command -v java >/dev/null 2>&1; then
        java_ver="$(java -version 2>&1 | sed -n '1p' || true)"
        echo "  ${GREEN}[OK] Using native Windows Java (${java_ver})${NC}"
        cmd.exe //c "mvnw.cmd ${MVN_OFFLINE_FLAG} -nsu -T 1C spring-boot:run -Dmaven.test.skip=true -Djacoco.skip=true -Dspring-boot.run.profiles=${SPRING_PROFILES_ACTIVE}"
      else
        echo "  ${CYAN}[*] Windows Java not found. Falling back to WSL Java runtime...${NC}"
        wsl.exe bash -c "./mvnw -nsu -T 1C spring-boot:run -Dmaven.test.skip=true -Djacoco.skip=true -Dspring-boot.run.profiles=${SPRING_PROFILES_ACTIVE}"
      fi
    else
      ./mvnw ${MVN_OFFLINE_FLAG} -nsu -T 1C spring-boot:run -Dmaven.test.skip=true -Djacoco.skip=true -Dspring-boot.run.profiles="${SPRING_PROFILES_ACTIVE}"
    fi
  ) &
  PIDS+=($!)
else
  echo ""
  echo "${BOLD}[1/2] Skipping Backend & Database (UI-only mode active)...${NC}"
fi

# 3 & 4. Start Frontend User (:5173) and Frontend Admin (:5174) in parallel with Backend
if [ "$RUN_USER" = true ]; then
  free_port 5173
  echo ""
  echo "${BOLD}[3/4] Starting Frontend User (React on :5173)...${NC}"
  ensure_frontend_deps "${ROOT_DIR}/apps/frontend-user" "Frontend User"
  (
    cd "${ROOT_DIR}/apps/frontend-user"
    run_npm run dev -- --host --port 5173
  ) &
  PIDS+=($!)
fi

if [ "$RUN_ADMIN" = true ]; then
  free_port 5174
  echo ""
  echo "${BOLD}[4/4] Starting Frontend Admin (React on :5174)...${NC}"
  ensure_frontend_deps "${ROOT_DIR}/apps/frontend-admin" "Frontend Admin"
  (
    cd "${ROOT_DIR}/apps/frontend-admin"
    run_npm run dev -- --host --port 5174
  ) &
  PIDS+=($!)
fi

if [ "$RUN_BACKEND" = true ] || [ "$RUN_USER" = true ] || [ "$RUN_ADMIN" = true ]; then
  echo "  ${CYAN}Waiting for services to initialize...${NC}"
  BACKEND_READY=$([ "$RUN_BACKEND" = true ] && echo false || echo true)
  USER_READY=$([ "$RUN_USER" = true ] && echo false || echo true)
  ADMIN_READY=$([ "$RUN_ADMIN" = true ] && echo false || echo true)
  for _ in $(seq 1 90); do
    if [ "$BACKEND_READY" = false ] && curl --noproxy 127.0.0.1 --max-time 2 -fsS http://127.0.0.1:8080/actuator/health/liveness >/dev/null 2>&1; then
      echo "  ${GREEN}[OK] Backend is READY at http://localhost:8080${NC}"
      BACKEND_READY=true
    fi
    if [ "$USER_READY" = false ] && curl --noproxy 127.0.0.1 --max-time 2 -fsS http://127.0.0.1:5173/ >/dev/null 2>&1; then
      echo "  ${GREEN}[OK] Frontend User is READY at http://localhost:5173${NC}"
      USER_READY=true
    fi
    if [ "$ADMIN_READY" = false ] && curl --noproxy 127.0.0.1 --max-time 2 -fsS http://127.0.0.1:5174/ >/dev/null 2>&1; then
      echo "  ${GREEN}[OK] Frontend Admin is READY at http://localhost:5174${NC}"
      ADMIN_READY=true
    fi
    if [ "$BACKEND_READY" = true ] && [ "$USER_READY" = true ] && [ "$ADMIN_READY" = true ]; then
      break
    fi
    sleep 1
  done
fi

# Optional: Telegram Bot (:8000)
if [ "$ENABLE_BOT" = true ] && [ -d "${ROOT_DIR}/apps/telegram-bot" ]; then
  free_port 8000
  echo ""
  echo "${BOLD}[Bot] Starting Telegram Bot (FastAPI on :8000)...${NC}"
  (
    cd "${ROOT_DIR}/apps/telegram-bot"
    if [ "$IS_WINDOWS" = true ]; then
      if [ -f ".venv/Scripts/python.exe" ]; then
        .venv/Scripts/python.exe -m uvicorn main:app --host 127.0.0.1 --port 8000 --reload
      else
        python -m uvicorn main:app --host 127.0.0.1 --port 8000 --reload
      fi
    else
      if [ -d ".venv" ]; then source .venv/bin/activate; fi
      python3 -m uvicorn main:app --host 127.0.0.1 --port 8000 --reload
    fi
  ) &
  PIDS+=($!)
fi

# Optional: Ngrok Tunnel
if [ "$ENABLE_NGROK" = true ]; then
  echo ""
  echo "${BOLD}[Tunnel] Starting Ngrok for :5173...${NC}"
  (
    ngrok http 5173
  ) &
  PIDS+=($!)
fi

# Status Banner
echo ""
echo "${BOLD}${GREEN}======================================================${NC}"
echo "${BOLD}${GREEN}   ALL SERVICES RUNNING SUCCESSFULLY!${NC}"
echo "${BOLD}${GREEN}======================================================${NC}"
if [ "$RUN_USER" = true ]; then
  echo "  - ${BOLD}Frontend User:${NC}   ${CYAN}http://localhost:5173${NC}"
fi
if [ "$RUN_ADMIN" = true ]; then
  echo "  - ${BOLD}Frontend Admin:${NC}  ${CYAN}http://localhost:5174${NC}"
fi
if [ "$RUN_BACKEND" = true ]; then
  echo "  - ${BOLD}Backend API:${NC}     ${CYAN}http://localhost:8080${NC}"
fi
if [ "$ENABLE_BOT" = true ]; then
  echo "  - ${BOLD}Telegram Bot:${NC}    ${CYAN}http://localhost:8000${NC}"
fi
echo "------------------------------------------------------"
echo "  ${YELLOW}Press [Ctrl + C] anytime to stop all services.${NC}"
echo "======================================================"
echo ""

wait
