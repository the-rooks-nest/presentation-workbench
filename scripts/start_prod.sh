#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
HOST="${HOST:-127.0.0.1}"
PORT="${PORT:-4312}"
PID_FILE="$ROOT_DIR/.presentation-workbench.pid"
DEV_SERVER_PID_FILE="$ROOT_DIR/.presentation-workbench.dev.server.pid"
DEV_WEB_PID_FILE="$ROOT_DIR/.presentation-workbench.dev.web.pid"
LOG_FILE="$ROOT_DIR/.presentation-workbench.log"

cd "$ROOT_DIR"

SOURCE_PATHS=(
  package.json
  pnpm-lock.yaml
  pnpm-workspace.yaml
  tsconfig.base.json
  apps
  packages
  scripts
)

find_changed_source_after() {
  local target="$1"
  find "${SOURCE_PATHS[@]}" \
    \( -path '*/node_modules/*' -o -path '*/dist/*' -o -path './.git/*' \) -prune -o \
    -type f \
    \( -name '*.ts' -o -name '*.tsx' -o -name '*.js' -o -name '*.mjs' -o -name '*.cjs' -o -name '*.css' -o -name '*.html' -o -name '*.json' -o -name '*.yaml' -o -name '*.yml' \) \
    -newer "$target" -print -quit 2>/dev/null || true
}

should_restart_running_server() {
  [[ ! -f "$PID_FILE" ]] && return 1
  local newest_source
  newest_source="$(find_changed_source_after "$PID_FILE")"
  [[ -n "$newest_source" ]]
}

build_is_stale() {
  [[ ! -f apps/server/dist/index.js ]] && return 0
  [[ ! -f apps/web/dist/index.html ]] && return 0
  local stale_for_server stale_for_web
  stale_for_server="$(find_changed_source_after apps/server/dist/index.js)"
  stale_for_web="$(find_changed_source_after apps/web/dist/index.html)"
  [[ -n "$stale_for_server" || -n "$stale_for_web" ]]
}

stop_pid_file_if_running() {
  local pid_file="$1"
  local label="$2"
  if [[ ! -f "$pid_file" ]]; then
    return 0
  fi

  local pid
  pid="$(cat "$pid_file")"
  if kill -0 "$pid" 2>/dev/null; then
    echo "Stopping $label (PID $pid)..."
    kill "$pid" 2>/dev/null || true
    for _ in {1..20}; do
      if ! kill -0 "$pid" 2>/dev/null; then
        break
      fi
      sleep 0.25
    done
    if kill -0 "$pid" 2>/dev/null; then
      echo "Force-killing stuck $label (PID $pid)..."
      kill -9 "$pid" 2>/dev/null || true
    fi
  fi

  rm -f "$pid_file"
}

stop_pid_file_if_running "$DEV_WEB_PID_FILE" "development web server"
stop_pid_file_if_running "$DEV_SERVER_PID_FILE" "development server watcher"

if [[ -f "$PID_FILE" ]]; then
  OLD_PID="$(cat "$PID_FILE")"
  if kill -0 "$OLD_PID" 2>/dev/null; then
    if should_restart_running_server; then
      echo "Source changes detected since the running server started. Rebuilding and restarting..."
      stop_pid_file_if_running "$PID_FILE" "presentation-workbench server"
    else
      echo "presentation-workbench is already running at http://$HOST:$PORT"
      echo "PID: $OLD_PID"
      exit 0
    fi
  else
    rm -f "$PID_FILE"
  fi
fi

echo "Installing dependencies..."
pnpm install

if build_is_stale; then
  echo "Building workspace..."
  pnpm build
else
  echo "Build outputs are up to date; skipping rebuild."
fi

echo "Starting server on http://$HOST:$PORT ..."
HOST="$HOST" PORT="$PORT" pnpm --filter @presentation-workbench/server start > "$LOG_FILE" 2>&1 &
SERVER_PID=$!
echo "$SERVER_PID" > "$PID_FILE"

cleanup() {
  if kill -0 "$SERVER_PID" 2>/dev/null; then
    kill "$SERVER_PID" 2>/dev/null || true
  fi
  rm -f "$PID_FILE"
}

trap cleanup INT TERM

for _ in {1..40}; do
  if curl -fsS "http://$HOST:$PORT/api/health" >/dev/null 2>&1; then
    break
  fi
  sleep 0.5
done

if ! curl -fsS "http://$HOST:$PORT/api/health" >/dev/null 2>&1; then
  echo "Server failed to start. See $LOG_FILE"
  exit 1
fi

APP_URL="http://$HOST:$PORT/"

if command -v open >/dev/null 2>&1; then
  echo "Opening app in browser..."
  open "$APP_URL"
fi

cat <<EOF

presentation-workbench is running in production mode.

Open:
  $APP_URL

Suggested first action in the app:
  Open the example deck at
  $ROOT_DIR/examples/english-is-ai-software

Logs:
  $LOG_FILE

Press Ctrl+C to stop.
EOF

wait "$SERVER_PID"
