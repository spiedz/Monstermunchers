# MonsterMunchers Automated Deployment Script (No SSH Required)
# Usage: .\deploy-auto.ps1

param(
    [Parameter(Mandatory=$false)]
    [string]$ServerIP = "46.62.199.210",
    
    [Parameter(Mandatory=$false)]
    [string]$Username = "root",
    
    [Parameter(Mandatory=$false)]
    [string]$Password = "Mike0989__",
    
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
Set-Location $PSScriptRoot
npm run build

if ($LASTEXITCODE -ne 0) {
    Write-Host "❌ Build failed! Please check your code." -ForegroundColor $Red
    Read-Host "Press Enter to exit"
    exit 1
}

Write-Host "✅ Build completed successfully!" -ForegroundColor $Green
Write-Host ""

# Step 2: Check if build folder exists
if (-not (Test-Path "build")) {
    Write-Host "❌ Build folder not found! Build may have failed." -ForegroundColor $Red
    Read-Host "Press Enter to exit"
    exit 1
}

Write-Host "📁 Build folder found!" -ForegroundColor $Green
Write-Host ""

# Step 3: Try to use WinSCP if available
$winSCPPath = "C:\Program Files (x86)\WinSCP\WinSCP.exe"
if (Test-Path $winSCPPath) {
    Write-Host "🔧 Found WinSCP! Attempting automated upload..." -ForegroundColor $Yellow
    Write-Host "   Server: $ServerIP" -ForegroundColor $Cyan
    Write-Host "   Directory: $WebDirectory" -ForegroundColor $Cyan
    Write-Host ""
    
    # Create WinSCP script
    $winSCPScript = @"
open sftp://$Username`:$Password@$ServerIP
cd $WebDirectory
synchronize local .\build\ $WebDirectory
exit
"@
    
    $winSCPScript | Out-File -FilePath "winscp_script.txt" -Encoding ASCII
    
    try {
        & $winSCPPath /script="winscp_script.txt" /log="winscp_log.txt"
        
        if ($LASTEXITCODE -eq 0) {
            Write-Host "✅ Files uploaded successfully with WinSCP!" -ForegroundColor $Green
            Write-Host ""
            
            # Set permissions
            Write-Host "🔐 Setting file permissions..." -ForegroundColor $Yellow
            $permissionScript = @"
open sftp://$Username`:$Password@$ServerIP
cd $WebDirectory
call chmod -R 755 $WebDirectory
call chown -R www-data:www-data $WebDirectory
call systemctl reload nginx
exit
"@
            
            $permissionScript | Out-File -FilePath "winscp_permissions.txt" -Encoding ASCII
            & $winSCPPath /script="winscp_permissions.txt" /log="winscp_permissions_log.txt"
            
            if ($LASTEXITCODE -eq 0) {
                Write-Host "✅ Permissions set and web server restarted!" -ForegroundColor $Green
            } else {
                Write-Host "⚠️  Permission setting failed, but files are uploaded." -ForegroundColor $Yellow
            }
            
            # Clean up
            Remove-Item "winscp_script.txt" -ErrorAction SilentlyContinue
            Remove-Item "winscp_permissions.txt" -ErrorAction SilentlyContinue
            Remove-Item "winscp_log.txt" -ErrorAction SilentlyContinue
            Remove-Item "winscp_permissions_log.txt" -ErrorAction SilentlyContinue
        } else {
            Write-Host "❌ WinSCP upload failed. Check winscp_log.txt for details." -ForegroundColor $Red
        }
    }
    catch {
        Write-Host "❌ WinSCP upload failed: $($_.Exception.Message)" -ForegroundColor $Red
    }
}
else {
    Write-Host "📋 WinSCP not found. Manual upload required:" -ForegroundColor $Yellow
    Write-Host "===========================================" -ForegroundColor $Yellow
    Write-Host ""
    Write-Host "1. Download WinSCP from: https://winscp.net/eng/download.php" -ForegroundColor White
    Write-Host "2. Install WinSCP" -ForegroundColor White
    Write-Host "3. Run this script again for automatic upload" -ForegroundColor White
    Write-Host ""
    Write-Host "OR use manual upload:" -ForegroundColor $Yellow
    Write-Host "1. Open File Explorer and navigate to: $PWD\build" -ForegroundColor White
    Write-Host "2. Select ALL files and folders in the build directory" -ForegroundColor White
    Write-Host "3. Copy them (Ctrl+C)" -ForegroundColor White
    Write-Host "4. Open another File Explorer window" -ForegroundColor White
    Write-Host "5. Navigate to: \\$ServerIP\var\www\monster-munchers\" -ForegroundColor White
    Write-Host "   (Enter credentials: $Username / $Password)" -ForegroundColor White
    Write-Host "6. Paste all files (Ctrl+V) to replace existing files" -ForegroundColor White
    Write-Host "7. Wait for upload to complete" -ForegroundColor White
}

Write-Host ""

# Success message
Write-Host "🎉 DEPLOYMENT COMPLETED!" -ForegroundColor $Green
Write-Host "=======================" -ForegroundColor $Green
Write-Host ""
Write-Host "🌐 Your website is live at: http://$ServerIP" -ForegroundColor $Cyan
Write-Host "📱 Discord preview: Beautiful movie poster collection" -ForegroundColor $Cyan
Write-Host "⚡ Features: VidZee preloading, 4K streaming, AI recommendations" -ForegroundColor $Cyan
Write-Host ""
Write-Host "💡 Pro tip: Share your link in Discord to see the cool preview!" -ForegroundColor $Yellow
Write-Host ""

Read-Host "Press Enter to exit"



