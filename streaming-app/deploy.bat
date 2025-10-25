@echo off
chcp 65001 >nul
echo.
echo MonsterMunchers Quick Deploy
echo ==============================
echo.

REM Build the application
echo Building application...
cd /d "%~dp0"
echo Current directory: %CD%
echo Checking if package.json exists...
if not exist "package.json" (
    echo ERROR: package.json not found! Make sure you're in the streaming-app directory.
    pause
    exit /b 1
)

echo Running npm run build...
call npm run build

if %errorlevel% neq 0 (
    echo ERROR: Build failed! Please check your code.
    pause
    exit /b 1
)

echo SUCCESS: Build completed!
echo.

REM Check if build folder exists
if not exist "build" (
    echo ERROR: Build folder not found! Build may have failed.
    pause
    exit /b 1
)

echo Build folder found, creating tarball...
echo.

REM Create tarball for efficient upload
if exist "deploy.tar.gz" del /f /q deploy.tar.gz
cd build
tar -czf ..\deploy.tar.gz *
cd ..

if not exist "deploy.tar.gz" (
    echo ERROR: Failed to create tarball!
    pause
    exit /b 1
)

echo SUCCESS: Tarball created!
echo.

REM Upload tarball using OpenSSH SCP (built into Windows 10+)
echo Uploading tarball to server...
echo NOTE: You will be prompted for the server password
echo.

scp deploy.tar.gz root@46.62.199.210:/root/

if %errorlevel% neq 0 (
    echo ERROR: Upload failed!
    echo.
    echo Troubleshooting:
    echo   1. Make sure you entered the correct password
    echo   2. Check your internet connection
    echo   3. Verify server IP: 46.62.199.210
    echo.
    pause
    exit /b 1
)

echo SUCCESS: Upload completed!
echo.

REM Extract and set permissions on server
echo Extracting and setting permissions on server...
echo NOTE: You may be prompted for the server password again
echo.

ssh root@46.62.199.210 "cd /var/www/html && find . -maxdepth 1 -mindepth 1 ! -name 'api' -exec rm -rf {} + && tar -xzf /root/deploy.tar.gz -C /var/www/html/ && chown -R www-data:www-data /var/www/html && chmod -R 755 /var/www/html && rm /root/deploy.tar.gz && echo 'Deployment successful!' && ls -lh | head -n 10"

if %errorlevel% neq 0 (
    echo WARNING: Extraction or permissions may have failed
    echo Please manually run on server:
    echo   cd /var/www/html
    echo   rm -rf * .??*
    echo   tar -xzf /root/deploy.tar.gz -C /var/www/html/
    echo   chown -R www-data:www-data /var/www/html
    echo   chmod -R 755 /var/www/html
    echo   rm /root/deploy.tar.gz
    echo.
    pause
    exit /b 1
)

echo.
echo SUCCESS: Deployment completed!
echo.

REM Reload nginx
echo Reloading nginx...
ssh root@46.62.199.210 "systemctl reload nginx && echo 'Nginx reloaded!'"

if %errorlevel% neq 0 (
    echo WARNING: Could not reload nginx automatically
    echo Please manually run: systemctl reload nginx
)

echo.
echo.
echo DEPLOYMENT COMPLETED!
echo =======================
echo.
echo Website: https://monstermunchers.club
echo HTTP/2: Enabled
echo Performance: Optimized
echo.
echo Changes deployed:
echo  - Admin dashboard with real-time stats
echo  - Working PHP API endpoints
echo  - Password-protected admin panel
echo  - Live server monitoring
echo.
echo.
echo ======================================
echo Creating Post-Deployment Backup...
echo ======================================
echo.
cd /d "%~dp0\.."
powershell -NoProfile -ExecutionPolicy Bypass -File "create-backup.ps1"
cd /d "%~dp0"
echo.
echo ======================================
echo.
pause


:upload_success
echo SUCCESS: Upload completed!
echo.

REM Set permissions
echo Setting permissions...
plink -pw "%SERVER_PASSWORD%" -batch root@46.62.199.210 "chmod -R 755 /var/www/monster-munchers && chown -R www-data:www-data /var/www/monster-munchers" >nul 2>&1
if not errorlevel 1 (
    echo SUCCESS: Permissions set with plink!
) else (
    sshpass -p "%SERVER_PASSWORD%" ssh -o StrictHostKeyChecking=no root@46.62.199.210 "chmod -R 755 /var/www/monster-munchers && chown -R www-data:www-data /var/www/monster-munchers" >nul 2>&1
    if not errorlevel 1 (
        echo SUCCESS: Permissions set with sshpass!
    ) else (
        echo WARNING: Could not set permissions automatically
    )
)
echo.

REM Restart web server
echo Restarting web server...
plink -pw "%SERVER_PASSWORD%" -batch root@46.62.199.210 "systemctl reload nginx" >nul 2>&1
if not errorlevel 1 (
    echo SUCCESS: Nginx reloaded with plink!
) else (
    sshpass -p "%SERVER_PASSWORD%" ssh -o StrictHostKeyChecking=no root@46.62.199.210 "systemctl reload nginx" >nul 2>&1
    if not errorlevel 1 (
        echo SUCCESS: Nginx reloaded with sshpass!
    ) else (
        echo WARNING: Could not reload nginx automatically
    )
)
echo.

echo.
echo DEPLOYMENT COMPLETED!
echo =======================
echo.
echo Website: http://46.62.199.210
echo Discord: Beautiful preview with movie posters
echo.
pause

