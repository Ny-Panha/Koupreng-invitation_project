#!/usr/bin/env bash
# ==============================================================================
# Koupreng Project - Full Stack Setup Script
# Author: Nha & Antigravity
# Environment: Linux (Kali / Debian / Ubuntu), WSL2, macOS, and Windows (Git Bash)
# Usage: ./script/maintenance/setup/setup.sh [--force] [--skip-backend]
# ==============================================================================

set -eo pipefail

SCRIPT_DIR="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd -P)"
ROOT_DIR="$(git rev-parse --show-toplevel 2>/dev/null || (cd "$SCRIPT_DIR/../../.." && pwd -P))"

FORCE_INSTALL=false
SKIP_BACKEND=false
for arg in "$@"; do
  case "$arg" in
    --force|-f) FORCE_INSTALL=true ;;
    --skip-backend) SKIP_BACKEND=true ;;
    --help|-h)
      echo "Usage: ./script/maintenance/setup/setup.sh [--force] [--skip-backend]"
      echo "  --force         Reinstall frontend npm packages even if node_modules exists"
      echo "  --skip-backend  Skip Maven backend dependency pre-download"
      exit 0
      ;;
  esac
done

IS_WINDOWS=false
IS_WSL=false
IS_MACOS=false
case "$(uname -s 2>/dev/null || echo "")" in
  MINGW*|MSYS*|CYGWIN*) IS_WINDOWS=true ;;
  Darwin*) IS_MACOS=true ;;
esac
if [ "$IS_WINDOWS" = false ] && grep -qiE "microsoft|wsl" /proc/version 2>/dev/null; then
  IS_WSL=true
fi

# Colors & Formatting
GREEN=$'\033[0;32m'
CYAN=$'\033[0;36m'
YELLOW=$'\033[1;33m'
RED=$'\033[0;31m'
BOLD=$'\033[1m'
NC=$'\033[0m'

cd "${ROOT_DIR}"

PLATFORM_LABEL="LINUX"
if [ "$IS_WSL" = true ]; then
  PLATFORM_LABEL="WSL2 (LINUX / WINDOWS)"
elif [ "$IS_WINDOWS" = true ]; then
  PLATFORM_LABEL="WINDOWS (GIT BASH)"
elif [ "$IS_MACOS" = true ]; then
  PLATFORM_LABEL="MACOS"
fi

echo "${BOLD}${CYAN}======================================================${NC}"
echo "${BOLD}${YELLOW}   KOUPRENG - FULL STACK SETUP (${PLATFORM_LABEL})${NC}"
echo "${BOLD}${CYAN}======================================================${NC}"

# Resolve Java (supports Windows Git Bash -> WSL Java fallback like dev.sh)
USE_WSL_JAVA=false
JAVA_VER=""
if command -v java >/dev/null 2>&1; then
  JAVA_VER="$(java -version 2>&1 | head -n 1 | tr -d '\r')"
elif [ "$IS_WINDOWS" = true ] && command -v wsl.exe >/dev/null 2>&1; then
  if wsl.exe bash -c "command -v java >/dev/null 2>&1" 2>/dev/null; then
    USE_WSL_JAVA=true
    JAVA_VER="$(wsl.exe bash -c "java -version 2>&1 | head -n 1" 2>/dev/null | tr -d '\r') (via WSL)"
  fi
fi

# Resolve Node & npm (handles WSL2 with Windows Node.js seamlessly)
NODE_BIN=""
USE_WIN_NPM=false
if command -v node >/dev/null 2>&1; then
  NODE_BIN="$(command -v node)"
elif [ "$IS_WSL" = true ] && command -v node.exe >/dev/null 2>&1; then
  NODE_BIN="$(command -v node.exe)"
  USE_WIN_NPM=true
elif [ "$IS_WSL" = true ] && [ -f "/mnt/c/Program Files/nodejs/node.exe" ]; then
  NODE_BIN="/mnt/c/Program Files/nodejs/node.exe"
  USE_WIN_NPM=true
fi

run_npm() {
  if [ "$USE_WIN_NPM" = true ]; then
    cmd.exe /c npm.cmd "$@"
  else
    npm "$@"
  fi
}

install_frontend_app() {
  local app_dir="$1"
  local app_label="$2"
  if [ "$FORCE_INSTALL" = false ] && [ -d "${app_dir}/node_modules" ] && ( [ -f "${app_dir}/node_modules/.bin/vite" ] || [ -f "${app_dir}/node_modules/.bin/vite.cmd" ] ); then
    if [ ! -f "${app_dir}/package-lock.json" ] || [ ! -f "${app_dir}/node_modules/.package-lock.json" ] || [ "${app_dir}/node_modules/.package-lock.json" -nt "${app_dir}/package-lock.json" ]; then
      echo "  ${GREEN}[OK] ${app_label} dependencies already installed${NC}"
      return 0
    fi
    echo "  ${YELLOW}[*] package-lock.json changed in ${app_label} — refreshing dependencies...${NC}"
  fi
  (
    cd "${app_dir}"
    if [ -f "package-lock.json" ]; then
      echo "  ${CYAN}[*] Installing ${app_label} packages via npm ci...${NC}"
      run_npm ci --no-audit --no-fund || run_npm install --no-audit --no-fund
    else
      echo "  ${CYAN}[*] Installing ${app_label} packages via npm install...${NC}"
      run_npm install --no-audit --no-fund
    fi
    echo "  ${GREEN}[OK] ${app_label} packages installed${NC}"
  )
}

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

is_port_3306_open() {
  if [ "$IS_WINDOWS" = true ]; then
    netstat.exe -ano 2>/dev/null | grep -E ":3306[[:space:]].*LISTENING" >/dev/null 2>&1
  else
    timeout 2 bash -c 'cat </dev/null >/dev/tcp/127.0.0.1/3306' >/dev/null 2>&1
  fi
}

# 1. Check System Prerequisites
echo ""
echo "${BOLD}[1/7] Checking System Tools...${NC}"
if [ -z "$JAVA_VER" ]; then
  echo "  ${RED}[ERROR] Java not found. Please install OpenJDK 25 (or Java in WSL).${NC}"
  exit 1
fi
if [ -z "$NODE_BIN" ]; then
  echo "  ${RED}[ERROR] Node.js not found. Please install Node 20+.${NC}"
  exit 1
fi

NODE_VER="$("$NODE_BIN" -v 2>&1 | tr -d '\r')"
echo "  ${GREEN}[OK] Java:${NC} ${JAVA_VER}"
echo "  ${GREEN}[OK] Node:${NC} ${NODE_VER} (${NODE_BIN})"

# 2. Setup .env
echo ""
echo "${BOLD}[2/7] Configuring Environment (.env)...${NC}"
if [ ! -f "${ROOT_DIR}/.env" ]; then
  if [ -f "${ROOT_DIR}/.env.example" ]; then
    cp "${ROOT_DIR}/.env.example" "${ROOT_DIR}/.env"
    if [ "$IS_MACOS" = true ]; then
      sed -i '' 's/DB_PASSWORD=change_me/DB_PASSWORD=123456/g' "${ROOT_DIR}/.env" 2>/dev/null || true
    else
      sed -i 's/DB_PASSWORD=change_me/DB_PASSWORD=123456/g' "${ROOT_DIR}/.env" 2>/dev/null || true
    fi
    echo "  ${GREEN}[OK] Created .env from .env.example${NC}"
  else
    echo "  ${YELLOW}[!] .env.example not found; skipping .env creation.${NC}"
  fi
else
  echo "  ${GREEN}[OK] .env file exists${NC}"
fi

# 3. Check & Start MariaDB / MySQL
echo ""
echo "${BOLD}[3/7] Configuring MariaDB / MySQL Database...${NC}"
if is_port_3306_open; then
  echo "  ${GREEN}[OK] MySQL/MariaDB is already running on port 3306${NC}"
elif [ "$IS_WINDOWS" = false ] && [ "$IS_WSL" = false ] && [ "$IS_MACOS" = false ]; then
  if ! systemctl is-active --quiet mariadb 2>/dev/null && ! systemctl is-active --quiet mysql 2>/dev/null; then
    echo "  ${YELLOW}[*] Starting MariaDB/MySQL service...${NC}"
    sudo systemctl start mariadb 2>/dev/null || sudo systemctl start mysql 2>/dev/null || true
  fi
elif [ "$IS_WINDOWS" = true ] || [ "$IS_WSL" = true ]; then
  echo "  ${YELLOW}[!] Port 3306 is not open. Starting Windows MySQL service if available...${NC}"
  for svc in MySQL95 MySQL84 MySQL80 MySQL MariaDB; do
    if sc.exe query "$svc" >/dev/null 2>&1; then
      net.exe start "$svc" >/dev/null 2>&1 || true
      sleep 2
      is_port_3306_open && break
    fi
  done
else
  echo "  ${YELLOW}[!] Port 3306 is not open. Please start MySQL/MariaDB locally.${NC}"
fi

DB_USER="root"
DB_PASS="123456"
if [ -f "${ROOT_DIR}/.env" ]; then
  ENV_USER="$(grep '^DB_USERNAME=' "${ROOT_DIR}/.env" | head -n 1 | cut -d '=' -f2- | tr -d '\r' | tr -d '"' | tr -d "'")"
  ENV_PASS="$(grep '^DB_PASSWORD=' "${ROOT_DIR}/.env" | head -n 1 | cut -d '=' -f2- | tr -d '\r' | tr -d '"' | tr -d "'")"
  [ -n "$ENV_USER" ] && DB_USER="$ENV_USER"
  if grep -q '^DB_PASSWORD=' "${ROOT_DIR}/.env"; then
    DB_PASS="$ENV_PASS"
  fi
fi

if MYSQL_BIN="$(find_mysql_bin 2>/dev/null)"; then
  MYSQL_ARGS=(-h 127.0.0.1 -u "${DB_USER}")
  if [ -n "${DB_PASS}" ]; then
    MYSQL_ARGS+=("-p${DB_PASS}")
  fi
  if "$MYSQL_BIN" "${MYSQL_ARGS[@]}" -e "CREATE DATABASE IF NOT EXISTS koupreng_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;" >/dev/null 2>&1; then
    echo "  ${GREEN}[OK] Database 'koupreng_db' is ready on port 3306 (user=${DB_USER})${NC}"
  else
    echo "  ${YELLOW}[!] Could not connect to MySQL with user=${DB_USER}. Check DB_PASSWORD in .env.${NC}"
  fi
else
  echo "  ${YELLOW}[!] mysql client not found; Spring Boot will auto-create 'koupreng_db' on first run.${NC}"
fi

# 4. Install / Cache Backend Maven Dependencies
echo ""
echo "${BOLD}[4/7] Preparing Backend Dependencies (Maven)...${NC}"
if [ "$SKIP_BACKEND" = true ]; then
  echo "  ${YELLOW}[*] Skipped backend Maven dependency download (--skip-backend)${NC}"
elif [ -d "${ROOT_DIR}/apps/backend" ]; then
  chmod +x "${ROOT_DIR}/apps/backend/mvnw" 2>/dev/null || true
  (
    cd "${ROOT_DIR}/apps/backend"
    echo "  ${CYAN}[*] Downloading Maven dependencies (go-offline)...${NC}"
    if [ "$IS_WINDOWS" = true ]; then
      if [ "$USE_WSL_JAVA" = true ]; then
        if wsl.exe bash -c "./mvnw -q dependency:go-offline"; then
          echo "  ${GREEN}[OK] apps/backend Maven dependencies ready (via WSL)${NC}"
        else
          echo "  ${YELLOW}[!] Maven go-offline had warnings; Spring Boot will resolve remaining deps on first run.${NC}"
        fi
      else
        if cmd.exe //c "mvnw.cmd -q dependency:go-offline"; then
          echo "  ${GREEN}[OK] apps/backend Maven dependencies ready${NC}"
        else
          echo "  ${YELLOW}[!] Maven go-offline had warnings; Spring Boot will resolve remaining deps on first run.${NC}"
        fi
      fi
    else
      if ./mvnw -q dependency:go-offline; then
        echo "  ${GREEN}[OK] apps/backend Maven dependencies ready${NC}"
      else
        echo "  ${YELLOW}[!] Maven go-offline had warnings; Spring Boot will resolve remaining deps on first run.${NC}"
      fi
    fi
  )
fi

# 5. Install Frontend User Dependencies
echo ""
echo "${BOLD}[5/7] Checking Frontend User Dependencies...${NC}"
install_frontend_app "${ROOT_DIR}/apps/frontend-user" "apps/frontend-user"

# 6. Install Frontend Admin Dependencies
echo ""
echo "${BOLD}[6/7] Checking Frontend Admin Dependencies...${NC}"
install_frontend_app "${ROOT_DIR}/apps/frontend-admin" "apps/frontend-admin"

# 7. Telegram Bot Python Environment (Optional)
echo ""
echo "${BOLD}[7/7] Checking Python Environment for Telegram Bot...${NC}"
if [ -d "${ROOT_DIR}/apps/telegram-bot" ]; then
  if [ "$FORCE_INSTALL" = false ] && ( [ -f "${ROOT_DIR}/apps/telegram-bot/.venv/bin/python" ] || [ -f "${ROOT_DIR}/apps/telegram-bot/.venv/Scripts/python.exe" ] ); then
    echo "  ${GREEN}[OK] Telegram Bot virtualenv ready${NC}"
  else
    PYTHON_CMD=""
    if command -v python3 >/dev/null 2>&1; then
      PYTHON_CMD="python3"
    elif command -v python >/dev/null 2>&1; then
      PYTHON_CMD="python"
    fi

    if [ -n "$PYTHON_CMD" ]; then
      (
        cd "${ROOT_DIR}/apps/telegram-bot"
        "$PYTHON_CMD" -m venv .venv 2>/dev/null || true
        VENV_PIP=""
        if [ -f ".venv/bin/pip" ]; then
          VENV_PIP=".venv/bin/pip"
        elif [ -f ".venv/Scripts/pip.exe" ]; then
          VENV_PIP=".venv/Scripts/pip.exe"
        fi

        if [ -n "$VENV_PIP" ]; then
          if [ -f "requirements.txt" ]; then
            "$VENV_PIP" install --quiet -r requirements.txt 2>/dev/null || true
          else
            "$VENV_PIP" install --quiet fastapi httpx uvicorn python-dotenv 2>/dev/null || true
          fi
          echo "  ${GREEN}[OK] Telegram Bot virtualenv ready${NC}"
        else
          echo "  ${YELLOW}[!] Skipped optional Telegram Bot venv setup${NC}"
        fi
      )
    else
      echo "  ${YELLOW}[!] python3/python not found; skipping optional Telegram Bot venv${NC}"
    fi
  fi
fi

echo ""
echo "${BOLD}${GREEN}======================================================${NC}"
echo "${BOLD}${GREEN}   SETUP COMPLETED SUCCESSFULLY!${NC}"
echo "${BOLD}${GREEN}======================================================${NC}"
echo "To start all dev servers, run:"
echo "  Git Bash / WSL / Linux : ${CYAN}./script/maintenance/run/dev.sh${NC}"
echo "  Windows PowerShell     : ${CYAN}.\\run-local-stack.ps1 -Fast${NC}"
echo ""
