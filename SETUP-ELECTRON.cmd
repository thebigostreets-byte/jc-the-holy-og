@echo off
setlocal
cd /d "%~dp0"
where npm >nul 2>nul
if errorlevel 1 (
  echo Node.js and npm are required to install the desktop launcher.
  pause
  exit /b 1
)
npm ci --include=dev
if errorlevel 1 (
  echo Electron setup failed. See the npm error above.
  pause
  exit /b 1
)
echo Setup complete. Run LAUNCH-GAME.cmd to play.
pause
