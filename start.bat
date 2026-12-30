@echo off
rem Starts Toonloom and opens it in the browser. Double-click this file. Close the window to stop the app.
title Toonloom
cd /d "%~dp0"
set PORT=5180
set URL=http://localhost:%PORT%

where node >nul 2>nul
if errorlevel 1 (
  echo Node.js was not found. Install it from https://nodejs.org and start this file again.
  pause
  exit /b 1
)

rem Already running? Then only open the page.
curl -s -m 5 %URL% 2>nul | findstr /i "Toonloom" >nul
if not errorlevel 1 (
  echo Toonloom is already running. Opening %URL%
  start "" %URL%
  exit /b 0
)

if not exist "node_modules\vite" (
  echo First start: installing what the app needs. This can take a few minutes.
  call npm install
  if errorlevel 1 (
    echo The installation did not work. Check the internet connection and start this file again.
    pause
    exit /b 1
  )
)

where ffmpeg >nul 2>nul
if errorlevel 1 echo Note: ffmpeg was not found. The app works, but Save video needs it.

echo Starting Toonloom. The browser opens by itself.
echo Keep this window open while you work. Close it to stop the app.
echo.

rem Waits in the background until the app answers, then opens the browser.
start "" /b powershell -NoProfile -Command "for ($i = 0; $i -lt 60; $i++) { try { $r = Invoke-WebRequest -UseBasicParsing -TimeoutSec 5 '%URL%'; if ($r.Content -match 'Toonloom') { Start-Process '%URL%'; break } } catch { }; Start-Sleep -Seconds 1 }"

node server.mjs

echo.
echo Toonloom has stopped. If there is an error above, port %PORT% may be used by another program.
pause
