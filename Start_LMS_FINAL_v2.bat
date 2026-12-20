@echo off
title Student Notes LMS - FINAL Launcher v2 FIXED
color 0A
cd /d "%~dp0"

echo.
echo =====================================
echo        STUDENT NOTES LMS
echo =====================================
echo.
echo Folder: %CD%
echo.

echo [1] Stopping old server if running...
taskkill /F /IM node.exe >nul 2>&1
timeout /t 1 /nobreak >nul
echo [OK] Old server stopped.
echo.

:: Check files using GOTO - no if-else bug
if exist "Project_New.html" goto FOUND_HTML
if exist "Project New.html" goto FOUND_HTML
goto NOT_FOUND

:FOUND_HTML
echo [OK] HTML file found!
if exist "Project_New.html" echo     File: Project_New.html
if exist "Project New.html" echo     File: Project New.html (with space - OK)
goto CHECK_SERVER

:NOT_FOUND
echo [ERROR] HTML file NOT FOUND!
echo Files here:
dir /b
echo.
echo Make sure Project_New.html is in this folder.
pause
exit /b

:CHECK_SERVER
if not exist "server.js" (
  echo [ERROR] server.js NOT FOUND!
  pause
  exit /b
)
echo [OK] server.js found!
if not exist "admin-config.json" echo [INFO] admin-config.json will be auto-created.

where node >nul 2>&1
if errorlevel 1 (
  echo [ERROR] Node.js not found in PATH!
  echo Please Repair Node.js and Restart PC.
  pause
  exit /b
)
echo [OK] Node found:
node -v
echo.
echo [2] Starting server on http://localhost:4000/
echo Do NOT close this window while using LMS.
echo.
echo Default Admin: admin@college.com / Admin@12345678
echo Other emails = Student account
echo.
start "" cmd /c "timeout /t 2 /nobreak >nul & start http://localhost:4000/"
node server.js
echo.
echo Server stopped.
pause
