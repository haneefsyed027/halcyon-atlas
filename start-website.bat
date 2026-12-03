@echo off
title Halcyon Atlas server
cd /d "%~dp0"

rem Install dependencies the first time (or if node_modules was deleted).
if not exist node_modules (
  echo Installing dependencies...
  call npm install || goto :error
)

rem Open the site in the default browser once the server has had a moment to start.
start "" cmd /c "timeout /t 3 /nobreak >nul & start http://localhost:3000"

echo.
echo Starting the website. Keep this window open; close it to stop the server.
call npm start

:error
echo.
echo The server stopped. Read any message above, then press a key to close.
pause >nul
