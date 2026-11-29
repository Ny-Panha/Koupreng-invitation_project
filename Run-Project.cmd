@echo off
setlocal
cd /d "%~dp0"
title Koupreng - Backend and Frontends
powershell.exe -NoProfile -File "%~dp0scripts\launchers\run.ps1" -Mode project %*
set "result=%errorlevel%"
if /i not "%~1"=="check" pause
exit /b %result%
