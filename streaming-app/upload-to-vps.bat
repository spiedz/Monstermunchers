@echo off
REM Upload MonsterMunchers to Hetzner VPS
REM Usage: upload-to-vps.bat your-server-ip

if "%1"=="" (
    echo ❌ Please provide your VPS IP address
    echo Usage: upload-to-vps.bat your-server-ip
    exit /b 1
)

set VPS_IP=%1
echo 🚀 Uploading MonsterMunchers to VPS: %VPS_IP%

REM Build the app first
echo 📦 Building the app...
call npm run build

if %errorlevel% neq 0 (
    echo ❌ Build failed. Please fix errors and try again.
    exit /b 1
)

REM Create a temporary directory with all necessary files
echo 📁 Preparing files for upload...
if exist temp-upload rmdir /s /q temp-upload
mkdir temp-upload
xcopy /E /I build temp-upload\build
copy deploy-vps.sh temp-upload\
copy VPS-SETUP.md temp-upload\

REM Upload to VPS using SCP (requires OpenSSH or similar)
echo ⬆️ Uploading files to VPS...
scp -r temp-upload/* root@%VPS_IP%:/root/monster-munchers/

if %errorlevel% equ 0 (
    echo ✅ Upload successful!
    echo.
    echo 🔧 Next steps on your VPS:
    echo 1. SSH into your VPS: ssh root@%VPS_IP%
    echo 2. Run: cd /root/monster-munchers
    echo 3. Run: chmod +x deploy-vps.sh
    echo 4. Run: ./deploy-vps.sh
    echo.
    echo 🌐 Your app will be available at: http://%VPS_IP%
) else (
    echo ❌ Upload failed. Please check your VPS IP and SSH access.
    echo 💡 Make sure you have OpenSSH installed or use WinSCP
)

REM Cleanup
rmdir /s /q temp-upload



















































