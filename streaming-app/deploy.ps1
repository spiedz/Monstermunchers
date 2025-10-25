# MonsterMunchers Automated Deployment Script
# Usage: .\deploy.ps1

param(
    [Parameter(Mandatory=$false)]
    [string]$ServerIP = "46.62.199.210",
    
    [Parameter(Mandatory=$false)]
    [string]$Username = "root",
    
    [Parameter(Mandatory=$false)]
    [string]$WebDirectory = "/var/www/monster-munchers"
)

# Colors for output
$Red = "Red"
$Green = "Green"
$Yellow = "Yellow"
$Blue = "Blue"
$Cyan = "Cyan"

Write-Host ""
Write-Host "🚀 MonsterMunchers Automated Deployment" -ForegroundColor $Blue
Write-Host "=====================================" -ForegroundColor $Blue
Write-Host ""

# Step 1: Build the application
Write-Host "📦 Step 1: Building application..." -ForegroundColor $Yellow
npm run build

if ($LASTEXITCODE -ne 0) {
    Write-Host "❌ Build failed! Please check your code." -ForegroundColor $Red
    exit 1
}

Write-Host "✅ Build completed successfully!" -ForegroundColor $Green
Write-Host ""

# Step 2: Upload files
Write-Host "📤 Step 2: Uploading files to server..." -ForegroundColor $Yellow
Write-Host "   Server: $ServerIP" -ForegroundColor $Cyan
Write-Host "   Directory: $WebDirectory" -ForegroundColor $Cyan
Write-Host ""

scp -r build/* ${Username}@${ServerIP}:${WebDirectory}/

if ($LASTEXITCODE -ne 0) {
    Write-Host "❌ Upload failed! Please check your connection." -ForegroundColor $Red
    exit 1
}

Write-Host "✅ Files uploaded successfully!" -ForegroundColor $Green
Write-Host ""

# Step 3: Set permissions
Write-Host "🔐 Step 3: Setting file permissions..." -ForegroundColor $Yellow
ssh ${Username}@${ServerIP} "chmod -R 755 $WebDirectory && chown -R www-data:www-data $WebDirectory"

if ($LASTEXITCODE -ne 0) {
    Write-Host "⚠️  Permission setting failed, but files are uploaded." -ForegroundColor $Yellow
} else {
    Write-Host "✅ Permissions set successfully!" -ForegroundColor $Green
}

Write-Host ""

# Step 4: Restart web server
Write-Host "🔄 Step 4: Restarting web server..." -ForegroundColor $Yellow
ssh ${Username}@${ServerIP} "systemctl reload nginx"

if ($LASTEXITCODE -ne 0) {
    Write-Host "⚠️  Web server restart failed, but deployment is complete." -ForegroundColor $Yellow
} else {
    Write-Host "✅ Web server restarted successfully!" -ForegroundColor $Green
}

Write-Host ""

# Success message
Write-Host "🎉 DEPLOYMENT COMPLETED SUCCESSFULLY!" -ForegroundColor $Green
Write-Host "=====================================" -ForegroundColor $Green
Write-Host ""
Write-Host "🌐 Your website is live at: http://$ServerIP" -ForegroundColor $Cyan
Write-Host "📱 Discord preview: Beautiful movie poster collection" -ForegroundColor $Cyan
Write-Host "⚡ Features: 4K streaming, AI recommendations, zero ads" -ForegroundColor $Cyan
Write-Host ""
Write-Host "💡 Pro tip: Share your link in Discord to see the cool preview!" -ForegroundColor $Yellow
Write-Host ""