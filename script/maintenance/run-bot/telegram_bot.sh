#!/usr/bin/env bash
# ==============================================================================
# Koupreng Project - Standalone Telegram Bot Runner
# Author: Nha & Antigravity
# Environment: WSL2 (Kali/Ubuntu), Windows (Git Bash), macOS, and Linux
# Runs: apps/telegram-bot (FastAPI + Uvicorn on :8000 by default)
# ==============================================================================

set -eo pipefail

SCRIPT_DIR="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd -P)"
ROOT_DIR="$(git rev-parse --show-toplevel 2>/dev/null || (cd "$SCRIPT_DIR/../../.." && pwd -P))"
BOT_DIR="${ROOT_DIR}/apps/telegram-bot"

# Detect Windows (Git Bash / MSYS2 / Cygwin) vs WSL2 vs Linux/macOS
IS_WINDOWS=false
IS_WSL=false
case "$(uname -s 2>/dev/null || echo "")" in
  MINGW*|MSYS*|CYGWIN*) IS_WINDOWS=true ;;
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

# Load root .env safely (handles Windows CRLF line endings cleanly)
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

BOT_HOST="${TELEGRAM_BOT_HOST:-127.0.0.1}"
BOT_PORT="${TELEGRAM_BOT_PORT:-8000}"
RELOAD=true
ENABLE_NGROK=false
FORCE_INSTALL=false

# Parse flags
while [ $# -gt 0 ]; do
  arg="${1%$'\r'}"
  case "$arg" in
    --port)
      BOT_PORT="${2%$'\r'}"
      shift 2
      ;;
    --host)
      BOT_HOST="${2%$'\r'}"
      shift 2
      ;;
    --no-reload)
      RELOAD=false
      shift
      ;;
    --ngrok)
      ENABLE_NGROK=true
      shift
      ;;
    --install|--reinstall)
      FORCE_INSTALL=true
      shift
      ;;
    --help|-h)
      echo "${BOLD}Usage:${NC} ./script/maintenance/run-bot/telegram_bot.sh [OPTIONS]"
      echo ""
      echo "Options:"
      echo "  --port <PORT>   Override bot port (default: TELEGRAM_BOT_PORT or 8000)"
      echo "  --host <HOST>   Override bot host (default: TELEGRAM_BOT_HOST or 127.0.0.1)"
      echo "  --no-reload     Run uvicorn without --reload"
      echo "  --ngrok         Also launch ngrok tunnel for the bot port"
      echo "  --install       Force reinstall Python dependencies into .venv"
      echo "  --help, -h      Show this help message"
      exit 0
      ;;
    *)
      echo "${RED}[ERROR] Unknown option: ${arg}${NC}"
      exit 1
      ;;
  esac
done

if [ ! -d "$BOT_DIR" ]; then
  echo "${RED}[ERROR] Telegram bot directory not found: ${BOT_DIR}${NC}"
  exit 1
fi

PLATFORM_LABEL="LINUX"
if [ "$IS_WSL" = true ]; then
  PLATFORM_LABEL="WSL2 (KALI / WINDOWS)"
elif [ "$IS_WINDOWS" = true ]; then
  PLATFORM_LABEL="WINDOWS (GIT BASH)"
fi

echo "${BOLD}${CYAN}======================================================${NC}"
echo "${BOLD}${YELLOW}   KOUPRENG TELEGRAM BOT RUNNER (${PLATFORM_LABEL})${NC}"
echo "${BOLD}${CYAN}======================================================${NC}"

# Kill stale process listening on a port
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
  fi
}

# Resolve Python & ensure virtualenv
find_system_python() {
  if [ "$IS_WINDOWS" = true ]; then
    if command -v python >/dev/null 2>&1; then echo "python"; return 0; fi
    if command -v python3 >/dev/null 2>&1; then echo "python3"; return 0; fi
  else
    if command -v python3 >/dev/null 2>&1; then echo "python3"; return 0; fi
    if command -v python >/dev/null 2>&1; then echo "python"; return 0; fi
  fi
  return 1
}

VENV_PYTHON=""
if [ "$IS_WINDOWS" = true ] && [ -f "${BOT_DIR}/.venv/Scripts/python.exe" ]; then
  VENV_PYTHON="${BOT_DIR}/.venv/Scripts/python.exe"
elif [ "$IS_WINDOWS" = false ] && [ -f "${BOT_DIR}/.venv/bin/python" ]; then
  VENV_PYTHON="${BOT_DIR}/.venv/bin/python"
fi

if [ -z "$VENV_PYTHON" ] || [ "$FORCE_INSTALL" = true ]; then
  SYS_PYTHON="$(find_system_python || true)"
  if [ -z "$SYS_PYTHON" ]; then
    echo "${RED}[ERROR] Python not found. Please install Python 3.11+ first.${NC}"
    exit 1
  fi
  echo "${CYAN}[*] Setting up Python virtualenv in apps/telegram-bot/.venv...${NC}"
  (
    cd "$BOT_DIR"
    "$SYS_PYTHON" -m venv .venv
  )
  if [ "$IS_WINDOWS" = true ]; then
    VENV_PYTHON="${BOT_DIR}/.venv/Scripts/python.exe"
  else
    VENV_PYTHON="${BOT_DIR}/.venv/bin/python"
  fi
  echo "${CYAN}[*] Installing requirements.txt...${NC}"
  "$VENV_PYTHON" -m pip install --quiet -r "${BOT_DIR}/requirements.txt"
  echo "${GREEN}[OK] Telegram Bot dependencies ready${NC}"
fi

# Track child PIDs & cleanup on exit
PIDS=()
CLEANED_UP=false

cleanup() {
  if [ "$CLEANED_UP" = true ]; then
    return 0
  fi
  CLEANED_UP=true
  echo ""
  echo "${YELLOW}[STOP] Stopping Koupreng Telegram Bot...${NC}"
  for pid in "${PIDS[@]}"; do
    if kill -0 "$pid" 2>/dev/null; then
      kill -TERM "$pid" 2>/dev/null || kill -9 "$pid" 2>/dev/null || true
    fi
  done
  if [ "$IS_WINDOWS" = true ] || [ "$IS_WSL" = true ]; then
    free_port "$BOT_PORT"
  fi
  wait 2>/dev/null || true
  echo "${GREEN}[OK] Telegram Bot stopped cleanly.${NC}"
  exit 0
}

trap cleanup SIGINT SIGTERM EXIT

free_port "$BOT_PORT"

UVICORN_ARGS=(-m uvicorn main:app --host "$BOT_HOST" --port "$BOT_PORT")
if [ "$RELOAD" = true ]; then
  UVICORN_ARGS+=(--reload)
fi

echo ""
echo "${BOLD}[Bot] Starting Telegram Bot (FastAPI on http://${BOT_HOST}:${BOT_PORT})...${NC}"
(
  cd "$BOT_DIR"
  "$VENV_PYTHON" "${UVICORN_ARGS[@]}"
) &
PIDS+=($!)

if [ "$ENABLE_NGROK" = true ]; then
  if command -v ngrok >/dev/null 2>&1; then
    echo "${BOLD}[Tunnel] Starting ngrok for :${BOT_PORT}...${NC}"
    ngrok http "$BOT_PORT" &
    PIDS+=($!)
  else
    echo "${YELLOW}[!] ngrok not found in PATH; skipping tunnel.${NC}"
  fi
fi

echo ""
echo "${BOLD}${GREEN}======================================================${NC}"
echo "  - ${BOLD}Telegram Bot:${NC}  ${CYAN}http://${BOT_HOST}:${BOT_PORT}${NC}"
echo "  - ${BOLD}Health Check:${NC}  ${CYAN}http://${BOT_HOST}:${BOT_PORT}/health${NC}"
echo "  - ${BOLD}Webhook Path:${NC}  ${CYAN}/telegram/webhook${NC}"
echo "------------------------------------------------------"
echo "  ${YELLOW}Press [Ctrl + C] anytime to stop the bot.${NC}"
echo "${BOLD}${GREEN}======================================================${NC}"
echo ""

wait
