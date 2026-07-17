#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
API_HOST="${API_HOST:-127.0.0.1}"
API_PORT="${API_PORT:-4312}"
WEB_HOST="${WEB_HOST:-127.0.0.1}"
WEB_PORT="${WEB_PORT:-4311}"
API_TARGET="http://$API_HOST:$API_PORT"
APP_URL="http://$WEB_HOST:$WEB_PORT/"
SERVER_PID_FILE="$ROOT_DIR/.presentation-workbench.dev.server.pid"
WEB_PID_FILE="$ROOT_DIR/.presentation-workbench.dev.web.pid"
PROD_PID_FILE="$ROOT_DIR/.presentation-workbench.pid"
SERVER_LOG_FILE="$ROOT_DIR/.presentation-workbench.dev.server.log"
WEB_LOG_FILE="$ROOT_DIR/.presentation-workbench.dev.web.log"

cd "$ROOT_DIR"

stop_pid_file_if_running() {
  local pid_file="$1"
  local label="$2"
  if [[ ! -f "$pid_file" ]]; then
    return 0
  fi

  local pid
  pid="$(cat "$pid_file")"
  if kill -0 "$pid" 2>/dev/null; then
    echo "Stopping existing $label (PID $pid)..."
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

cleanup() {
  stop_pid_file_if_running "$WEB_PID_FILE" "Vite dev server"
  stop_pid_file_if_running "$SERVER_PID_FILE" "server watcher"
}

trap cleanup INT TERM EXIT

stop_pid_file_if_running "$WEB_PID_FILE" "Vite dev server"
stop_pid_file_if_running "$SERVER_PID_FILE" "server watcher"
stop_pid_file_if_running "$PROD_PID_FILE" "production server"

echo "Installing dependencies..."
pnpm install

echo "Starting server watcher on $API_TARGET ..."
HOST="$API_HOST" PORT="$API_PORT" pnpm --filter @presentation-workbench/server dev > "$SERVER_LOG_FILE" 2>&1 &
SERVER_PID=$!
echo "$SERVER_PID" > "$SERVER_PID_FILE"

echo "Starting Vite dev server on $APP_URL ..."
WEB_HOST="$WEB_HOST" WEB_PORT="$WEB_PORT" API_TARGET="$API_TARGET" pnpm --filter @presentation-workbench/web dev -- --host "$WEB_HOST" --port "$WEB_PORT" > "$WEB_LOG_FILE" 2>&1 &
WEB_PID=$!
echo "$WEB_PID" > "$WEB_PID_FILE"

for _ in {1..60}; do
  if curl -fsS "$API_TARGET/api/health" >/dev/null 2>&1; then
    break
  fi
  sleep 0.5
done

if ! curl -fsS "$API_TARGET/api/health" >/dev/null 2>&1; then
  echo "Server watcher failed to start. See $SERVER_LOG_FILE"
  exit 1
fi

for _ in {1..60}; do
  if curl -fsS "$APP_URL" >/dev/null 2>&1; then
    break
  fi
  sleep 0.5
done

if ! curl -fsS "$APP_URL" >/dev/null 2>&1; then
  echo "Vite dev server failed to start. See $WEB_LOG_FILE"
  exit 1
fi

if command -v open >/dev/null 2>&1; then
  echo "Opening app in browser..."
  open "$APP_URL"
fi

cat <<EOF

presentation-workbench is running in development mode.

App:
  $APP_URL

API:
  $API_TARGET

Suggested first action in the app:
  Open the example deck at
  $ROOT_DIR/examples/english-is-ai-software

Logs:
  server: $SERVER_LOG_FILE
  web:    $WEB_LOG_FILE

Behavior:
  - frontend updates via Vite HMR
  - server restarts automatically via tsx watch

Press Ctrl+C to stop both processes.
EOF

wait "$SERVER_PID" "$WEB_PID"
