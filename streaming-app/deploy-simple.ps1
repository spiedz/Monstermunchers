# MonsterMunchers Simple PowerShell Deployment Script
# Usage: .\deploy-simple.ps1 -ServerIP "46.62.199.210" -Username "root" -WebDirectory "/root/monster-munchers"

param(
    [Parameter(Mandatory=$true)]
    [string]$ServerIP,
    
    [Parameter(Mandatory=$true)]
    [string]$Username,
    
    [Parameter(Mandatory=$false)]
    [string]$WebDirectory = "/root/monster-munchers"
)

# Colors for output
$Red = "Red"
$Green = "Green"
$Yellow = "Yellow"
$Blue = "Blue"

Write-Host "🚀 Starting MonsterMunchers Deployment..." -ForegroundColor $Blue

# Check if build directory exists
if (-not (Test-Path "build")) {
    Write-Host "📦 Building application..." -ForegroundColor $Yellow
    npm run build
    
    if (-not (Test-Path "build")) {
        Write-Host "❌ Build failed! Please check your code." -ForegroundColor $Red
        exit 1
    }
}

Write-Host "✅ Build completed successfully!" -ForegroundColor $Green

# Create backup on server
Write-Host "💾 Creating backup on server..." -ForegroundColor $Yellow
$timestamp = Get-Date -Format "yyyyMMdd_HHmmss"
$backupCommand = "cd $WebDirectory && if [ -d 'build' ]; then mv build build_backup_$timestamp; fi"
ssh $Username@$ServerIP $backupCommand

# Upload files using SCP
Write-Host "📤 Uploading files to server..." -ForegroundColor $Yellow
scp -r build/* "${Username}@${ServerIP}:${WebDirectory}/build/"

# Set permissions
Write-Host "🔐 Setting permissions..." -ForegroundColor $Yellow
$permissionCommand = "chmod -R 755 $WebDirectory/build"
ssh $Username@$ServerIP $permissionCommand

Write-Host "🎉 Deployment completed successfully!" -ForegroundColor $Green
Write-Host "🌐 Your app should be available at: http://$ServerIP" -ForegroundColor $Blue
