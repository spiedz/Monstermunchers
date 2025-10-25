# FileMoon Uploader - Deploy to Server Script
# Deploys the service to your Linux server

param(
    [Parameter(Mandatory=$true)]
    [string]$ServerIP,
    
    [Parameter(Mandatory=$false)]
    [string]$ServerUser = "root"
)

Write-Host "========================================" -ForegroundColor Cyan
Write-Host "  FileMoon Uploader - Server Deploy" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

$ServerPath = "/opt/filemoon-uploader"

Write-Host "Server: $ServerUser@$ServerIP" -ForegroundColor Yellow
Write-Host "Path: $ServerPath" -ForegroundColor Yellow
Write-Host ""

# * Create deployment package
Write-Host "Creating deployment package..." -ForegroundColor Cyan

$files = @(
    "src",
    "package.json",
    ".env",
    "deploy-to-server.sh"
)

# Check if files exist
$missing = @()
foreach ($file in $files) {
    if ($file -eq ".env" -and !(Test-Path $file)) {
        Write-Host "  Warning: .env not found, will need to create on server" -ForegroundColor Yellow
        continue
    }
    if (!(Test-Path $file)) {
        $missing += $file
    }
}

if ($missing.Count -gt 0) {
    Write-Host "Missing files:" -ForegroundColor Red
    $missing | ForEach-Object { Write-Host "  - $_" -ForegroundColor Red }
    exit 1
}

# Create tar.gz
Write-Host "  Compressing files..." -ForegroundColor White
tar -czf filemoon-deploy.tar.gz src/ package.json .env.example deploy-to-server.sh

if (Test-Path ".env") {
    Write-Host "  Including .env file..." -ForegroundColor White
    tar -rf filemoon-deploy.tar .env
    gzip filemoon-deploy.tar
    Move-Item -Path "filemoon-deploy.tar.gz" -Destination "filemoon-deploy-temp.tar.gz" -Force
    Remove-Item -Path "filemoon-deploy.tar.gz" -ErrorAction SilentlyContinue
    Move-Item -Path "filemoon-deploy-temp.tar.gz" -Destination "filemoon-deploy.tar.gz" -Force
}

Write-Host "  Package created: filemoon-deploy.tar.gz" -ForegroundColor Green
Write-Host ""

# * Upload to server
Write-Host "Uploading to server..." -ForegroundColor Cyan
scp filemoon-deploy.tar.gz "${ServerUser}@${ServerIP}:/tmp/"

if ($LASTEXITCODE -ne 0) {
    Write-Host "Failed to upload files!" -ForegroundColor Red
    exit 1
}

Write-Host "  Files uploaded successfully" -ForegroundColor Green
Write-Host ""

# * Deploy on server
Write-Host "Deploying on server..." -ForegroundColor Cyan
Write-Host ""

ssh "${ServerUser}@${ServerIP}" @"
    set -e
    echo '📦 Extracting files...'
    cd /tmp
    tar -xzf filemoon-deploy.tar.gz
    
    echo '📁 Creating app directory...'
    mkdir -p $ServerPath
    
    echo '📋 Copying files...'
    cp -r src package.json $ServerPath/
    cp .env.example $ServerPath/ 2>/dev/null || true
    cp .env $ServerPath/ 2>/dev/null || echo '⚠️  .env not copied, create manually'
    cp deploy-to-server.sh $ServerPath/
    
    cd $ServerPath
    
    echo '📂 Creating directories...'
    mkdir -p server/torrents server/uploads server/database
    
    echo '📦 Installing dependencies...'
    npm install --production
    
    echo '⚙️  Setting up PM2...'
    npm install -g pm2 2>/dev/null || sudo npm install -g pm2
    
    echo '🛑 Stopping old service (if exists)...'
    pm2 delete filemoon-uploader 2>/dev/null || true
    
    echo '🚀 Starting service...'
    pm2 start src/index.js --name filemoon-uploader --time
    
    echo '💾 Saving PM2 config...'
    pm2 save
    
    echo '⚡ Setting up auto-start...'
    pm2 startup systemd -u $ServerUser --hp /home/$ServerUser || true
    
    echo ''
    echo '✅ Deployment complete!'
    echo ''
    pm2 status
"@

Write-Host ""
Write-Host "========================================" -ForegroundColor Green
Write-Host "  Deployment Complete!" -ForegroundColor Green  
Write-Host "========================================" -ForegroundColor Green
Write-Host ""
Write-Host "Service URL: http://$ServerIP:3001" -ForegroundColor Cyan
Write-Host "Health Check: http://$ServerIP:3001/health" -ForegroundColor Cyan
Write-Host ""
Write-Host "Useful Commands:" -ForegroundColor Yellow
Write-Host "  ssh $ServerUser@$ServerIP" -ForegroundColor White
Write-Host "  pm2 logs filemoon-uploader" -ForegroundColor White
Write-Host "  pm2 restart filemoon-uploader" -ForegroundColor White
Write-Host "  pm2 status" -ForegroundColor White
Write-Host ""
Write-Host "Next Steps:" -ForegroundColor Yellow
Write-Host "  1. Update search-and-add.ps1 to use http://$ServerIP:3001" -ForegroundColor White
Write-Host "  2. Open port 3001 in server firewall" -ForegroundColor White
Write-Host "  3. Test: curl http://$ServerIP:3001/health" -ForegroundColor White
Write-Host ""

# Cleanup
Remove-Item -Path "filemoon-deploy.tar.gz" -Force

