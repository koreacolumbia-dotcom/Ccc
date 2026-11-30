@echo off
chcp 65001 >nul
title COLUMBIA CREATOR CREW - STORM II
cd /d "%~dp0"
set PORT=8123

where python >nul 2>nul
if errorlevel 1 (
  echo Python 3 가 필요합니다. https://www.python.org/downloads/ 설치 후 다시 실행하세요.
  pause
  exit /b 1
)

echo COLUMBIA CREATOR CREW - STORM II
echo 종료하려면 이 창에서 Ctrl+C 를 누르세요.
echo.
start "" http://127.0.0.1:%PORT%/
python serve.py %PORT%
pause
