# Start FileMoon Uploader Server
Write-Host "Starting FileMoon server on 91.98.78.170..." -ForegroundColor Cyan

Write-Host "Current status:" -ForegroundColor Yellow
ssh root@91.98.78.170 "pm2 list"

Write-Host "`nStarting service..." -ForegroundColor Cyan
ssh root@91.98.78.170 "cd ~/filemoon-uploader; pm2 restart filemoon-uploader || pm2 start src/index.js --name filemoon-uploader; pm2 save"

Write-Host "`nServer status:" -ForegroundColor Green
ssh root@91.98.78.170 "pm2 list"

Write-Host "`nRecent logs:" -ForegroundColor Cyan
ssh root@91.98.78.170 "pm2 logs filemoon-uploader --lines 20 --nostream"

Write-Host "`n✅ Server started!" -ForegroundColor Green
Write-Host "Dashboard: http://91.98.78.170:3001" -ForegroundColor White
Write-Host "Public API: http://91.98.78.170:3001/api/public/movies" -ForegroundColor White


