@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo Starting React website at http://localhost:5173 ...
echo Keep this window open while using the website. Press Ctrl+C to stop.
npm run dev -- --open
pause
