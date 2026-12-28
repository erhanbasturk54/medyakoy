@echo off
chcp 65001 >nul
title MedyaKoy — %100 Ucretsiz Otonom Ajan Koprusu
echo ====================================================
echo   MedyaKoy Otonom Ajan Koprusu Baslatiliyor...
echo   Kontrol Merkezi : http://localhost:3456/kontrol-merkezi.html
echo   2D Ajan Koyu    : http://localhost:3456/index.html
echo ====================================================
start "" "http://localhost:3456/kontrol-merkezi.html"
node "%~dp0ajan-koprusu.js"
pause
