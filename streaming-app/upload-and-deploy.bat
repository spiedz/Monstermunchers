@echo off
REM Complete upload and deployment script for MonsterMunchers
REM Usage: upload-and-deploy.bat your-server-ip

if "%1"=="" (
    echo ❌ Please provide your VPS IP address
    echo Usage: upload-and-deploy.bat your-server-ip
    exit /b 1
)

set VPS_IP=%1
echo 🚀 Complete MonsterMunchers deployment to VPS: %VPS_IP%

REM Build the app first
echo 📦 Building the app...
call npm run build

if %errorlevel% neq 0 (
    echo ❌ Build failed. Please fix errors and try again.
    exit /b 1
)

echo ✅ Build successful!

REM Create a temporary directory with all necessary files
echo 📁 Preparing files for upload...
if exist temp-upload rmdir /s /q temp-upload
mkdir temp-upload

REM Copy build files
echo 📋 Copying build files...
xcopy /E /I build temp-upload\build

REM Copy deployment scripts
copy deploy-vps.sh temp-upload\
copy fix-deployment.sh temp-upload\
copy VPS-SETUP.md temp-upload\

REM Upload to VPS
echo ⬆️ Uploading files to VPS...
scp -r temp-upload/* root@%VPS_IP%:/root/monster-munchers/

if %errorlevel% neq 0 (
    echo ❌ Upload failed. Please check your VPS IP and SSH access.
    echo 💡 Make sure you have OpenSSH installed or use WinSCP
    exit /b 1
)

echo ✅ Upload successful!

REM Run deployment on VPS
echo 🔧 Running deployment on VPS...
ssh root@%VPS_IP% "cd /root/monster-munchers && chmod +x deploy-vps.sh fix-deployment.sh && ./deploy-vps.sh && ./fix-deployment.sh"

if %errorlevel% equ 0 (
    echo 🎉 Deployment complete!
    echo.
    echo 🌐 Your app is now available at: http://%VPS_IP%
    echo 📊 Monitor with: ssh root@%VPS_IP% "pm2 monit"
    echo.
    echo 🔧 If there are issues, run: ssh root@%VPS_IP% "cd /root/monster-munchers && ./fix-deployment.sh"
) else (
    echo ❌ Deployment failed. Please check the VPS logs.
)

REM Cleanup
rmdir /s /q temp-upload

echo.
echo 🎯 Next steps:
echo 1. Open http://%VPS_IP% in your browser
echo 2. Test the streaming functionality
echo 3. Set up SSL if you have a domain: ssh root@%VPS_IP% "sudo certbot --nginx -d your-domain.com"
