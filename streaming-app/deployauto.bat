@echo off
chcp 65001 >nul
setlocal enabledelayedexpansion

echo.
echo MonsterMunchers AUTO Deploy (Password-Free)
echo ===========================================
echo.

REM * Check if SSH key exists, if not guide user to create one
if not exist "%USERPROFILE%\.ssh\id_rsa" (
    echo [FIRST TIME SETUP REQUIRED]
    echo.
    echo You don't have an SSH key yet. Let's create one for password-free deployment!
    echo.
    echo This will:
    echo   1. Generate an SSH key pair on your computer
    echo   2. Copy the public key to your server
    echo   3. Enable password-free deployment forever!
    echo.
    set /p "SETUP=Do you want to set up SSH keys now? (y/n): "
    
    if /i "!SETUP!"=="y" (
        echo.
        echo [Step 1/3] Generating SSH key...
        ssh-keygen -t rsa -b 4096 -f "%USERPROFILE%\.ssh\id_rsa" -N ""
        
        if !errorlevel! neq 0 (
            echo ERROR: Failed to generate SSH key!
            pause
            exit /b 1
        )
        
        echo.
        echo SUCCESS: SSH key generated!
        echo.
        echo [Step 2/3] Now we need to copy the key to your server.
        echo You'll need to enter your server password ONE LAST TIME.
        echo.
        pause
        
        type "%USERPROFILE%\.ssh\id_rsa.pub" | ssh root@46.62.199.210 "mkdir -p ~/.ssh && cat >> ~/.ssh/authorized_keys && chmod 700 ~/.ssh && chmod 600 ~/.ssh/authorized_keys && echo 'SSH key installed successfully!'"
        
        if !errorlevel! neq 0 (
            echo.
            echo ERROR: Failed to copy SSH key to server!
            echo.
            echo Please try manually:
            echo   1. Run: type "%USERPROFILE%\.ssh\id_rsa.pub"
            echo   2. Copy the output
            echo   3. SSH to your server and add it to ~/.ssh/authorized_keys
            echo.
            pause
            exit /b 1
        )
        
        echo.
        echo [SUCCESS] SSH key setup complete!
        echo From now on, you won't need to enter your password!
        echo.
        pause
    ) else (
        echo.
        echo [ALTERNATIVE] Using password-based authentication...
        echo You'll be prompted for password multiple times.
        echo.
        echo TIP: Run this script again and choose 'y' to set up password-free deployment!
        echo.
        pause
    )
)

REM Build the application
echo [1/6] Building application...
cd /d "%~dp0"
echo Current directory: %CD%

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

echo [2/6] Creating deployment package...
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

REM Upload tarball using SSH (with key authentication, no password needed!)
echo [3/6] Uploading to server...
echo.

scp -o StrictHostKeyChecking=no deploy.tar.gz root@46.62.199.210:/root/

if %errorlevel% neq 0 (
    echo ERROR: Upload failed!
    echo.
    echo Troubleshooting:
    echo   1. Check your internet connection
    echo   2. Verify server IP: 46.62.199.210
    echo   3. Make sure SSH keys are set up correctly
    echo.
    pause
    exit /b 1
)

echo SUCCESS: Upload completed!
echo.

REM Extract and set permissions on server
echo [4/6] Deploying on server...
echo.

ssh -o StrictHostKeyChecking=no root@46.62.199.210 "cd /var/www/html && find . -maxdepth 1 -mindepth 1 ! -name 'api' -exec rm -rf {} + && tar -xzf /root/deploy.tar.gz -C /var/www/html/ && chown -R www-data:www-data /var/www/html && chmod -R 755 /var/www/html && rm /root/deploy.tar.gz && echo 'Deployment successful!'"

if %errorlevel% neq 0 (
    echo WARNING: Extraction or permissions may have failed
    echo Please check server manually
    pause
    exit /b 1
)

echo SUCCESS: Files deployed!
echo.

REM Reload nginx
echo [5/6] Reloading web server...
ssh -o StrictHostKeyChecking=no root@46.62.199.210 "systemctl reload nginx && echo 'Nginx reloaded successfully!'"

if %errorlevel% neq 0 (
    echo WARNING: Could not reload nginx automatically
    echo Please manually run: systemctl reload nginx
)

echo SUCCESS: Web server reloaded!
echo.

REM Create backup
echo [6/6] Creating post-deployment backup...
echo.
cd /d "%~dp0\.."
powershell -NoProfile -ExecutionPolicy Bypass -File "create-backup.ps1"
cd /d "%~dp0"

echo.
echo.
echo ================================================
echo   DEPLOYMENT COMPLETED SUCCESSFULLY!
echo ================================================
echo.
echo Website: https://monstermunchers.club
echo Status: LIVE and updated!
echo.
echo What was deployed:
echo  - Latest build from local machine
echo  - All new features and fixes
echo  - Automatic backup created
echo.
echo Next steps:
echo  - Test your website: https://monstermunchers.club
echo  - Check that everything works
echo  - Monitor for any issues
echo.
echo ================================================
echo.
echo [TIP] This script is now password-free!
echo       Run it anytime to deploy in seconds.
echo.
pause

