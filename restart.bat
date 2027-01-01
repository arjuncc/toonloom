@echo off
rem Stops Toonloom and starts it again in this window. Double-click this file. Options as for stop.bat.
title Toonloom
cd /d "%~dp0"
set PORT=5180
node stop.mjs %*
if errorlevel 1 (
  echo.
  pause
  exit /b 1
)
call "%~dp0start.bat"
