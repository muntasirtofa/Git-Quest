#!/bin/bash
# GIT QUEST launcher (Mac/Linux)
# Starts a local PHP server and opens the game in your browser.

cd "$(dirname "$0")"

if ! command -v php &> /dev/null; then
  echo "PHP is not installed. Install it first:"
  echo "  Mac:   brew install php"
  echo "  Linux: sudo apt install php"
  exit 1
fi

PORT=8000
URL="http://localhost:$PORT"

echo "Starting Git Quest at $URL ..."
( sleep 1 && (open "$URL" 2>/dev/null || xdg-open "$URL" 2>/dev/null) ) &

php -S localhost:$PORT
