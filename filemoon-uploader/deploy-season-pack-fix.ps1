# Quick Deploy - Season Pack Fix
# Deploys only the modified files to fix season pack uploads

param(
    [Parameter(Mandatory=$false)]
    [string]$ServerIP = "91.98.78.170",

    [Parameter(Mandatory=$false)]
    [string]$ServerUser = "root",

    [Parameter(Mandatory=$false)]
    [string]$ServerPath = "/opt/filemoon-uploader"
)

Write-Host "========================================" -ForegroundColor Cyan
Write-Host "  Season Pack Fix - Quick Deploy" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

Write-Host "Server: $ServerUser@$ServerIP" -ForegroundColor Yellow
Write-Host "Path: $ServerPath" -ForegroundColor Yellow
Write-Host ""

# Files to deploy
$filesToDeploy = @(
    @{
        Local = "src\seedboxDownloader.js"
        Remote = "$ServerPath/src/seedboxDownloader.js"
        Description = "Fixed seedbox downloader (no premature episode creation)"
    },
    @{
        Local = "season-pack-processor.py"
        Remote = "$ServerPath/season-pack-processor.py"
        Description = "Updated Python processor (correct episode status)"
    },
    @{
        Local = "cleanup-failed-last-of-us.js"
        Remote = "$ServerPath/cleanup-failed-last-of-us.js"
        Description = "Cleanup utility for failed episodes"
    }
)

Write-Host "Files to deploy:" -ForegroundColor Cyan
foreach ($file in $filesToDeploy) {
    if (Test-Path $file.Local) {
        Write-Host "  ✅ $($file.Local)" -ForegroundColor Green
        Write-Host "     → $($file.Description)" -ForegroundColor Gray
    } else {
        Write-Host "  ❌ $($file.Local) NOT FOUND!" -ForegroundColor Red
        exit 1
    }
}
Write-Host ""

# Upload files
Write-Host "Uploading files..." -ForegroundColor Cyan

foreach ($file in $filesToDeploy) {
    Write-Host "  📤 Uploading $($file.Local)..." -ForegroundColor White

    scp $file.Local "${ServerUser}@${ServerIP}:$($file.Remote)"

    if ($LASTEXITCODE -ne 0) {
        Write-Host "  ❌ Failed to upload $($file.Local)" -ForegroundColor Red
        exit 1
    }

    Write-Host "  ✅ Uploaded successfully" -ForegroundColor Green
}

Write-Host ""
Write-Host "All files uploaded!" -ForegroundColor Green
Write-Host ""

# Restart service
Write-Host "Restarting filemoon-uploader service..." -ForegroundColor Cyan

$sshCommands = @"
echo '🔄 Restarting PM2 service...'
cd $ServerPath
pm2 restart filemoon-uploader

echo ''
echo '✅ Service restarted!'
echo ''
echo '📊 Service Status:'
pm2 status filemoon-uploader

echo ''
echo '📝 Recent Logs:'
pm2 logs filemoon-uploader --lines 20 --nostream
"@

ssh "${ServerUser}@${ServerIP}" $sshCommands

Write-Host ""
Write-Host "========================================" -ForegroundColor Green
Write-Host "  Deployment Complete!" -ForegroundColor Green
Write-Host "========================================" -ForegroundColor Green
Write-Host ""

Write-Host "Next Steps:" -ForegroundColor Yellow
Write-Host ""
Write-Host "1. Clean up failed episodes:" -ForegroundColor White
Write-Host "   ssh $ServerUser@$ServerIP" -ForegroundColor Gray
Write-Host "   cd $ServerPath" -ForegroundColor Gray
Write-Host "   node cleanup-failed-last-of-us.js" -ForegroundColor Gray
Write-Host ""
Write-Host "2. Re-add The Last of Us season pack:" -ForegroundColor White
Write-Host "   Use the queue manager UI or API" -ForegroundColor Gray
Write-Host ""
Write-Host "3. Monitor the logs:" -ForegroundColor White
Write-Host "   ssh $ServerUser@$ServerIP" -ForegroundColor Gray
Write-Host "   pm2 logs filemoon-uploader --lines 50" -ForegroundColor Gray
Write-Host ""
Write-Host "Service URL: http://$ServerIP:3001" -ForegroundColor Cyan
Write-Host "Queue Manager: http://$ServerIP:3001/queue.html" -ForegroundColor Cyan
Write-Host ""
