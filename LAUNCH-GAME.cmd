@echo off
setlocal
cd /d "%~dp0"
if not exist "node_modules\electron\dist\electron.exe" (
  echo Electron is not installed yet.
  echo Run SETUP-ELECTRON.cmd once, then run this launcher again.
  pause
  exit /b 1
)
start "JC The Holy OG" "node_modules\electron\dist\electron.exe" "%~dp0electron\main.cjs"
