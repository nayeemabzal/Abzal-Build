@echo off
title Abzal Build — Dev Server
cd /d "%~dp0"

echo.
echo  ╔═══════════════════════════════════════╗
echo  ║         ABZAL BUILD — Dev Server      ║
echo  ╚═══════════════════════════════════════╝
echo.

where npm >nul 2>nul
if %errorlevel% neq 0 (
    echo  [ERROR] npm is not in PATH.
    echo  Install Node.js from https://nodejs.org and re-run.
    pause
    exit /b 1
)

if not exist "node_modules" (
    echo  [SETUP] Installing dependencies...
    npm install
    if %errorlevel% neq 0 (
        echo  [ERROR] npm install failed.
        pause
        exit /b 1
    )
    echo.
)

echo  [START] Launching Vite dev server...
echo  Open http://localhost:5173 in your browser.
echo.
npm run dev
pause
