# Quick Deploy - Season Pack Fix
# Deploys only the modified files to fix season pack uploads

$ServerIP = "91.98.78.170"
$ServerUser = "root"
$ServerPath = "/opt/filemoon-uploader"

Write-Host "========================================" -ForegroundColor Cyan
Write-Host "  Season Pack Fix - Quick Deploy" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

Write-Host "Server: $ServerUser@$ServerIP" -ForegroundColor Yellow
Write-Host "Path: $ServerPath" -ForegroundColor Yellow
Write-Host ""

# Upload seedboxDownloader.js
Write-Host "📤 Uploading seedboxDownloader.js..." -ForegroundColor Cyan
scp src\seedboxDownloader.js "${ServerUser}@${ServerIP}:${ServerPath}/src/seedboxDownloader.js"

if ($LASTEXITCODE -ne 0) {
    Write-Host "❌ Failed to upload seedboxDownloader.js" -ForegroundColor Red
    exit 1
}
Write-Host "✅ seedboxDownloader.js uploaded" -ForegroundColor Green
Write-Host ""

# Upload season-pack-processor.py
Write-Host "📤 Uploading season-pack-processor.py..." -ForegroundColor Cyan
scp season-pack-processor.py "${ServerUser}@${ServerIP}:${ServerPath}/season-pack-processor.py"

if ($LASTEXITCODE -ne 0) {
    Write-Host "❌ Failed to upload season-pack-processor.py" -ForegroundColor Red
    exit 1
}
Write-Host "✅ season-pack-processor.py uploaded" -ForegroundColor Green
Write-Host ""

# Upload cleanup script
Write-Host "📤 Uploading cleanup script..." -ForegroundColor Cyan
scp cleanup-failed-last-of-us.js "${ServerUser}@${ServerIP}:${ServerPath}/cleanup-failed-last-of-us.js"

if ($LASTEXITCODE -ne 0) {
    Write-Host "❌ Failed to upload cleanup script" -ForegroundColor Red
    exit 1
}
Write-Host "✅ cleanup-failed-last-of-us.js uploaded" -ForegroundColor Green
Write-Host ""

# Restart service
Write-Host "🔄 Restarting filemoon-uploader service..." -ForegroundColor Cyan
ssh "${ServerUser}@${ServerIP}" "cd $ServerPath; pm2 restart filemoon-uploader"

if ($LASTEXITCODE -ne 0) {
    Write-Host "❌ Failed to restart service" -ForegroundColor Red
    exit 1
}

Write-Host ""
Write-Host "========================================" -ForegroundColor Green
Write-Host "  Deployment Complete!" -ForegroundColor Green
Write-Host "========================================" -ForegroundColor Green
Write-Host ""

Write-Host "✅ All files deployed and service restarted!" -ForegroundColor Green
Write-Host ""
Write-Host "Next Steps:" -ForegroundColor Yellow
Write-Host ""
Write-Host "1. Clean up failed episodes:" -ForegroundColor White
Write-Host "   ssh $ServerUser@$ServerIP" -ForegroundColor Gray
Write-Host "   cd $ServerPath" -ForegroundColor Gray
Write-Host "   node cleanup-failed-last-of-us.js" -ForegroundColor Gray
Write-Host ""
Write-Host "2. Re-add The Last of Us:" -ForegroundColor White
Write-Host "   http://$ServerIP`:3001/queue.html" -ForegroundColor Gray
Write-Host ""
Write-Host "3. Monitor logs:" -ForegroundColor White
Write-Host "   ssh $ServerUser@$ServerIP" -ForegroundColor Gray
Write-Host "   pm2 logs filemoon-uploader" -ForegroundColor Gray
Write-Host ""
