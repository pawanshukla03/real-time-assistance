@echo off
title Real Time Assistance
set "APP_DIR=%~dp0"
set "LOGFILE=%APP_DIR%launcher.log"

REM Run everything and send all output to the log
call :run >> "%LOGFILE%" 2>&1
set "EXIT_CODE=%errorlevel%"

echo. >> "%LOGFILE%"
echo ========== Launcher ended, exit code %EXIT_CODE% ========== >> "%LOGFILE%"

if not %EXIT_CODE%==0 (
  echo Opening log file so you can see what went wrong...
  start notepad "%LOGFILE%"
  pause
)
exit /b %EXIT_CODE%

:run
echo ==========================================
echo Launcher started: %date% %time%
echo Working directory: %APP_DIR%
echo ==========================================

set "PATH=%ProgramFiles%\nodejs;%LocalAppData%\Programs\node;%APPDATA%\npm;%PATH%"
cd /d "%APP_DIR%"

where npm
if errorlevel 1 (
  echo ERROR: npm not found. Install Node.js from https://nodejs.org
  exit /b 1
)

if not exist "%APP_DIR%node_modules\.bin\vite.cmd" (
  echo Running npm install...
  call npm install
  if errorlevel 1 exit /b 1
)

echo Running: npm run start
call npm run start
exit /b %errorlevel%
