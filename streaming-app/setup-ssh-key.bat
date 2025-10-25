@echo off
chcp 65001 >nul
echo.
echo SSH Key Setup for Password-Free Deployment
echo ==========================================
echo.

REM * Check if key already exists
if exist "%USERPROFILE%\.ssh\id_rsa" (
    echo [INFO] SSH key already exists!
    echo.
    echo Your SSH key is located at: %USERPROFILE%\.ssh\id_rsa
    echo.
    set /p "RECREATE=Do you want to create a NEW key? (This will overwrite the old one) (y/n): "
    
    if /i not "!RECREATE!"=="y" (
        echo.
        echo Setup cancelled. Using existing SSH key.
        echo.
        goto :COPY_KEY
    )
)

echo [Step 1/2] Generating SSH key...
echo.
echo This will create a 4096-bit RSA key pair.
echo The private key will be saved to: %USERPROFILE%\.ssh\id_rsa
echo.

REM * Create .ssh directory if it doesn't exist
if not exist "%USERPROFILE%\.ssh" (
    mkdir "%USERPROFILE%\.ssh"
)

REM * Generate SSH key without passphrase for automation
ssh-keygen -t rsa -b 4096 -f "%USERPROFILE%\.ssh\id_rsa" -N "" -C "MonsterMunchers-Deploy"

if %errorlevel% neq 0 (
    echo.
    echo ERROR: Failed to generate SSH key!
    echo.
    echo Possible issues:
    echo   - OpenSSH not installed
    echo   - Insufficient permissions
    echo   - Directory not accessible
    echo.
    pause
    exit /b 1
)

echo.
echo SUCCESS: SSH key generated!
echo.

:COPY_KEY
echo [Step 2/2] Copying public key to server...
echo.
echo Your server: root@46.62.199.210
echo.
echo You'll need to enter your server password ONE LAST TIME.
echo After this, you'll NEVER need to enter it again!
echo.
pause

REM * Copy public key to server
type "%USERPROFILE%\.ssh\id_rsa.pub" | ssh root@46.62.199.210 "mkdir -p ~/.ssh && chmod 700 ~/.ssh && cat >> ~/.ssh/authorized_keys && chmod 600 ~/.ssh/authorized_keys && sort -u ~/.ssh/authorized_keys -o ~/.ssh/authorized_keys && echo '' && echo '[SUCCESS] SSH key installed on server!' && echo 'You can now deploy without password!'"

if %errorlevel% neq 0 (
    echo.
    echo ERROR: Failed to copy SSH key to server!
    echo.
    echo Manual setup instructions:
    echo.
    echo 1. Display your public key:
    echo    type "%USERPROFILE%\.ssh\id_rsa.pub"
    echo.
    echo 2. Copy the entire output
    echo.
    echo 3. SSH to your server:
    echo    ssh root@46.62.199.210
    echo.
    echo 4. Add the key to authorized_keys:
    echo    mkdir -p ~/.ssh
    echo    chmod 700 ~/.ssh
    echo    echo "YOUR_COPIED_KEY" ^>^> ~/.ssh/authorized_keys
    echo    chmod 600 ~/.ssh/authorized_keys
    echo.
    pause
    exit /b 1
)

echo.
echo ================================================
echo   SSH KEY SETUP COMPLETE!
echo ================================================
echo.
echo What happened:
echo  - SSH key pair created on your computer
echo  - Public key copied to your server
echo  - Password-free authentication enabled
echo.
echo You can now use:
echo  - deployauto.bat   - Deploy without password!
echo  - ssh root@46.62.199.210 - Connect without password!
echo.
echo Your private key: %USERPROFILE%\.ssh\id_rsa
echo Your public key:  %USERPROFILE%\.ssh\id_rsa.pub
echo.
echo IMPORTANT: Keep your private key safe!
echo           Never share it with anyone.
echo.
echo [TIP] Test it now: ssh root@46.62.199.210
echo       It should connect without asking for password!
echo.
pause






















