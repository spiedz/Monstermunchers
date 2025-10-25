# Simple deployment script for Windows
param(
    [Parameter(Mandatory=$true)]
    [string]$ServerIP,
    
    [Parameter(Mandatory=$false)]
    [string]$ServerUser = "root"
)

Write-Host "========================================" -ForegroundColor Cyan
Write-Host "  FileMoon Uploader - Simple Deploy" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""
Write-Host "Server: $ServerUser@$ServerIP" -ForegroundColor Yellow
Write-Host ""

# Step 1: Upload files using SCP
Write-Host "Step 1: Uploading files..." -ForegroundColor Cyan

Write-Host "  Uploading src folder..." -ForegroundColor White
scp -r src "${ServerUser}@${ServerIP}:/tmp/filemoon-src"

Write-Host "  Uploading package.json..." -ForegroundColor White
scp package.json "${ServerUser}@${ServerIP}:/tmp/"

Write-Host "  Uploading .env..." -ForegroundColor White
scp .env "${ServerUser}@${ServerIP}:/tmp/" 2>$null

Write-Host "  Files uploaded!" -ForegroundColor Green
Write-Host ""

# Step 2: Setup on server
Write-Host "Step 2: Setting up on server..." -ForegroundColor Cyan

ssh "${ServerUser}@${ServerIP}" @"
set -e

echo '📦 Installing Node.js...'
curl -fsSL https://deb.nodesource.com/setup_18.x | bash - 2>/dev/null || true
apt install -y nodejs 2>/dev/null || echo 'Node.js already installed'

echo '📦 Installing PM2...'
npm install -g pm2 2>/dev/null || echo 'PM2 already installed'

echo '📁 Creating directories...'
mkdir -p /opt/filemoon-uploader/server/torrents
mkdir -p /opt/filemoon-uploader/server/uploads
mkdir -p /opt/filemoon-uploader/server/database

echo '📋 Copying files...'
cp -r /tmp/filemoon-src /opt/filemoon-uploader/src
cp /tmp/package.json /opt/filemoon-uploader/
cp /tmp/.env /opt/filemoon-uploader/ 2>/dev/null || echo '⚠️  No .env file'

cd /opt/filemoon-uploader

echo '🔧 Installing dependencies...'
npm install --production

echo '🛑 Stopping old service...'
pm2 delete filemoon-uploader 2>/dev/null || true

echo '🚀 Starting service...'
pm2 start src/index.js --name filemoon-uploader --time

echo '💾 Saving PM2 config...'
pm2 save

echo '⚡ Setting up auto-start...'
pm2 startup systemd -u root --hp /root | grep 'sudo' | bash || true

echo ''
echo '✅ Deployment complete!'
echo ''
pm2 status
echo ''
echo 'Service running on port 3001'
"@

Write-Host ""
Write-Host "========================================" -ForegroundColor Green
Write-Host "  Deployment Complete!" -ForegroundColor Green
Write-Host "========================================" -ForegroundColor Green
Write-Host ""
Write-Host "API URL: http://$ServerIP:3001" -ForegroundColor Cyan
Write-Host "Health Check: http://$ServerIP:3001/health" -ForegroundColor Cyan
Write-Host ""
Write-Host "Test it:" -ForegroundColor Yellow
Write-Host "  curl http://$ServerIP:3001/health" -ForegroundColor White
Write-Host ""





