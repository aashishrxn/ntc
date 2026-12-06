@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo Building production bundle...
call npm run build
if errorlevel 1 (
  echo Build failed!
  pause
  exit /b 1
)
echo Starting production server at http://localhost:5173 ...
echo Keep this window open while using the website. Press Ctrl+C to stop.
npm run preview -- --open
pause
