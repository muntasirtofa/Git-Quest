@echo off
REM GIT QUEST launcher (Windows)
REM Starts a local PHP server and opens the game in your browser.

cd /d "%~dp0"

where php >nul 2>nul
if %errorlevel% neq 0 (
  echo PHP is not installed or not on PATH.
  echo Download it from https://windows.php.net/download/ and try again.
  pause
  exit /b 1
)

start "" http://localhost:8000
php -S localhost:8000
