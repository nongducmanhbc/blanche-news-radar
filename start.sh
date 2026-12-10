#!/bin/sh
# Mở Blanche Radar trên macOS / Linux. Nhấn Ctrl+C để tắt.
cd "$(dirname "$0")" || exit 1
command -v node >/dev/null 2>&1 || { echo "Máy chưa có Node.js. Hãy cài bản LTS tại https://nodejs.org"; exit 1; }
exec node server.mjs --open
