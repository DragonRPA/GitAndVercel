@echo off
rem ==== GitAndVercel Automated Run Script ====
rem Change to the directory of this script (project root)
cd /d "%~dp0"

REM Ensure Node modules are installed
IF NOT EXIST "node_modules" (
    echo Installing dependencies...
    npm install
) ELSE (
    echo Dependencies already installed.
)

REM Determine environment. If NODE_ENV is set to "production", skip starting server.
IF "%NODE_ENV%"=="production" (
    echo Detected production environment. Skipping local dev server startup.
    EXIT /B 0
) ELSE (
    REM Start development servers in new windows
    echo Starting development servers...
    start "GitAndVercel Frontend" /min powershell -ExecutionPolicy Bypass -Command "npm run dev:frontend"
    start "GitAndVercel Backend" /min powershell -ExecutionPolicy Bypass -Command "npm run dev:backend"
    timeout /t 4 > nul
    start "" "http://localhost:5173"
)
