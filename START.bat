@echo off
title QR Menu server (keep this window open)
cd /d "%~dp0"
if not exist node_modules call npm install
if not exist data\app.db call npm run seed
if not exist .next\BUILD_ID call npm run build
start "" cmd /c "timeout /t 4 >nul & start http://localhost:3000"
call npm start
pause