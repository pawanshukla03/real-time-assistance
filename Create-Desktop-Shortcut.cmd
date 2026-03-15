@echo off
echo Creating desktop shortcut...
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0create-shortcut.ps1" -AppDir "%~dp0"
echo.
echo Done. Look for "Real Time Assistance" on your Desktop.
echo Double-click it to start (console opens minimized).
echo.
pause
