#!/usr/bin/env bash
# COLUMBIA CREATOR CREW — STORM II  (macOS / Linux)
set -e
cd "$(dirname "$0")"
PORT=8123
URL="http://127.0.0.1:${PORT}/"

PY=""
command -v python3 >/dev/null 2>&1 && PY=python3
if [ -z "$PY" ] && command -v python >/dev/null 2>&1; then PY=python; fi
if [ -z "$PY" ]; then
  echo "Python 3 가 필요합니다 — https://www.python.org/downloads/ 설치 후 다시 실행하세요."
  exit 1
fi

echo "COLUMBIA CREATOR CREW — STORM II"
echo "serving $PWD"
echo "open    $URL   (종료: Ctrl+C)"
echo

"$PY" serve.py "$PORT" &
SERVER_PID=$!
trap 'kill $SERVER_PID 2>/dev/null' EXIT INT TERM

sleep 1
if command -v open >/dev/null 2>&1; then
  open "$URL"
elif command -v xdg-open >/dev/null 2>&1; then
  xdg-open "$URL" >/dev/null 2>&1
else
  echo "브라우저 주소창에 $URL 을 입력하세요."
fi

wait $SERVER_PID
