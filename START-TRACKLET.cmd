@echo off
setlocal
cd /d "%~dp0" || exit /b 1
title Tracklet
echo Tracklet - first launch needs internet. Please keep this window open.
where node.exe >nul 2>&1
if errorlevel 1 (
  echo Node.js is missing. Install Node.js 24 LTS from https://nodejs.org or open DEMO.html.
  pause
  exit /b 1
)
node.exe scripts/windows.cjs
if errorlevel 1 (
  echo You can still open DEMO.html for a browser-only demonstration.
  pause
)
