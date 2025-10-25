#!/usr/bin/env pwsh
# Start FileMoon Uploader Server

Write-Host "🚀 Starting FileMoon Uploader Server" -ForegroundColor Cyan
Write-Host "═══════════════════════════════════════════" -ForegroundColor Gray
Write-Host ""

$SERVER = "91.98.78.170"

Write-Host "📡 Connecting to server..." -ForegroundColor Yellow
Write-Host ""

# Check PM2 status
Write-Host "📊 Checking current PM2 status..." -ForegroundColor Cyan
ssh root@$SERVER "pm2 list"

Write-Host ""
Write-Host "🔄 Starting/Restarting FileMoon Uploader..." -ForegroundColor Cyan

# Start or restart the service
$startCommand = @"
cd ~/filemoon-uploader && pm2 restart filemoon-uploader || pm2 start src/index.js --name filemoon-uploader && pm2 save && echo '' && echo '✅ FileMoon Uploader started!' && echo '' && pm2 list
"@

ssh root@$SERVER $startCommand

if ($LASTEXITCODE -eq 0) {
    Write-Host ""
    Write-Host "✅ Server started successfully!" -ForegroundColor Green
    Write-Host ""
    Write-Host "📊 Checking logs..." -ForegroundColor Cyan
    Write-Host ""
    ssh root@$SERVER "pm2 logs filemoon-uploader --lines 30 --nostream"
    
    Write-Host ""
    Write-Host "🎉 FileMoon Uploader is now running!" -ForegroundColor Green
    Write-Host ""
    Write-Host "📋 Useful commands:" -ForegroundColor Cyan
    Write-Host "   Dashboard: http://91.98.78.170:3001" -ForegroundColor White
    Write-Host "   Public API: http://91.98.78.170:3001/api/public/movies" -ForegroundColor White
    Write-Host "   View logs: ssh root@$SERVER 'pm2 logs filemoon-uploader'" -ForegroundColor White
    Write-Host "   Stop: ssh root@$SERVER 'pm2 stop filemoon-uploader'" -ForegroundColor White
    Write-Host "   Restart: ssh root@$SERVER 'pm2 restart filemoon-uploader'" -ForegroundColor White
    Write-Host ""
} else {
    Write-Host "❌ Failed to start server" -ForegroundColor Red
    Write-Host ""
    Write-Host "📋 Manual steps:" -ForegroundColor Yellow
    Write-Host "   1. SSH to server: ssh root@$SERVER" -ForegroundColor White
    Write-Host "   2. Go to directory: cd ~/filemoon-uploader" -ForegroundColor White
    Write-Host "   3. Start server: pm2 start src/index.js --name filemoon-uploader" -ForegroundColor White
    Write-Host "   4. Save PM2: pm2 save" -ForegroundColor White
    exit 1
}


