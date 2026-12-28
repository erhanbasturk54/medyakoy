@echo off
chcp 65001 >nul
start "" "http://localhost:3456"
node "%~dp0panel-sunucu.js"
pause
