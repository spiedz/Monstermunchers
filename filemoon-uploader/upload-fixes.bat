@echo off
echo ========================================
echo Uploading Bug Fixes to VPS
echo ========================================
echo.

SET VPS=root@91.98.78.170
SET REMOTE_PATH=/opt/filemoon-uploader

echo [1/6] Uploading tvShowHelper.js fix...
scp src\tvShowHelper.js %VPS%:%REMOTE_PATH%/src/tvShowHelper.js
if %errorlevel% neq 0 (
    echo ERROR: Failed to upload tvShowHelper.js
    pause
    exit /b 1
)

echo [2/6] Uploading fix-auto-discovery-bugs.py...
scp fix-auto-discovery-bugs.py %VPS%:%REMOTE_PATH%/fix-auto-discovery-bugs.py
if %errorlevel% neq 0 (
    echo ERROR: Failed to upload fix-auto-discovery-bugs.py
    pause
    exit /b 1
)

echo [3/6] Uploading remove-all-failed-and-restart.py...
scp remove-all-failed-and-restart.py %VPS%:%REMOTE_PATH%/remove-all-failed-and-restart.py
if %errorlevel% neq 0 (
    echo ERROR: Failed to upload remove-all-failed-and-restart.py
    pause
    exit /b 1
)

echo [4/6] Uploading cleanup-and-rediscover.sh...
scp cleanup-and-rediscover.sh %VPS%:%REMOTE_PATH%/cleanup-and-rediscover.sh
if %errorlevel% neq 0 (
    echo ERROR: Failed to upload cleanup-and-rediscover.sh
    pause
    exit /b 1
)

echo [5/6] Uploading emergency-disk-cleanup.sh...
scp emergency-disk-cleanup.sh %VPS%:%REMOTE_PATH%/emergency-disk-cleanup.sh
if %errorlevel% neq 0 (
    echo ERROR: Failed to upload emergency-disk-cleanup.sh
    pause
    exit /b 1
)

echo.
echo ========================================
echo [6/6] Making scripts executable...
ssh %VPS% "cd %REMOTE_PATH% && chmod +x *.sh && chmod +x *.py"

echo.
echo ========================================
echo SUCCESS! All files uploaded.
echo ========================================
echo.
echo Next steps:
echo   1. Run: ssh %VPS%
echo   2. Run: cd %REMOTE_PATH%
echo   3. Run: ./cleanup-and-rediscover.sh
echo.
pause
