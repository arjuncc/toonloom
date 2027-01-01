@echo off
rem Stops Toonloom. Double-click this file. While a video is being saved or posted nothing is stopped; stop.bat --force does it all the same.
title Stop Toonloom
cd /d "%~dp0"
set PORT=5180
node stop.mjs %*
echo.
pause
