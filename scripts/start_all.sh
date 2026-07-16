#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
HOST="${HOST:-127.0.0.1}"
PORT="${PORT:-4312}"
PID_FILE="$ROOT_DIR/.presentation-workbench.pid"
LOG_FILE="$ROOT_DIR/.presentation-workbench.log"

cd "$ROOT_DIR"

if [[ -f "$PID_FILE" ]]; then
  OLD_PID="$(cat "$PID_FILE")"
  if kill -0 "$OLD_PID" 2>/dev/null; then
    echo "presentation-workbench is already running at http://$HOST:$PORT"
    echo "PID: $OLD_PID"
    exit 0
  fi
  rm -f "$PID_FILE"
fi

echo "Installing dependencies..."
pnpm install

echo "Building workspace..."
pnpm build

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

echo "Opening app in browser..."
open "$APP_URL"

cat <<EOF

presentation-workbench is running.

Open:
  $APP_URL

Suggested first action in the app:
  Open the example deck at
  $ROOT_DIR/examples/slide_deck_1

Logs:
  $LOG_FILE

Press Ctrl+C to stop.
EOF

wait "$SERVER_PID"
