@echo off
where node >nul 2>nul
if errorlevel 1 (
  echo Please install Node.js 24 and reopen this window.
  pause
  exit /b 1
)
node "%~dp0launch.mjs"
if errorlevel 1 pause
