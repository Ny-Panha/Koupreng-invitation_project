@echo off
setlocal
cd /d "%~dp0"
title Koupreng - Full Telegram Stack
powershell.exe -NoProfile -File "%~dp0scripts\launchers\run.ps1" -Mode telegram %*
set "result=%errorlevel%"
if /i not "%~1"=="check" pause
exit /b %result%
