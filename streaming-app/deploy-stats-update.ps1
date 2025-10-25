# Deploy Enhanced Stats System
# Uploads the new realtime-stats.php API endpoint to the server

Write-Host ""
Write-Host "=====================================" -ForegroundColor Cyan
Write-Host "  Enhanced Stats System Deployment" -ForegroundColor Cyan
Write-Host "=====================================" -ForegroundColor Cyan
Write-Host ""

$SERVER = "root@46.62.199.210"
$API_FILE = "public/api/realtime-stats.php"

# Check if file exists
if (-not (Test-Path $API_FILE)) {
    Write-Host "❌ ERROR: $API_FILE not found!" -ForegroundColor Red
    exit 1
}

Write-Host "📦 Uploading realtime-stats.php to server..." -ForegroundColor Yellow
scp $API_FILE "${SERVER}:/var/www/html/api/realtime-stats.php"

if ($LASTEXITCODE -eq 0) {
    Write-Host "✅ Upload successful!" -ForegroundColor Green
    
    Write-Host ""
    Write-Host "🔧 Setting permissions..." -ForegroundColor Yellow
    ssh $SERVER "chmod 644 /var/www/html/api/realtime-stats.php && chown www-data:www-data /var/www/html/api/realtime-stats.php"
    
    if ($LASTEXITCODE -eq 0) {
        Write-Host "✅ Permissions set!" -ForegroundColor Green
        
        Write-Host ""
        Write-Host "🧪 Testing API endpoint..." -ForegroundColor Yellow
        $today = Get-Date -Format 'yyyy-MM-dd'
        $testResult = ssh $SERVER "curl -s 'http://localhost/api/realtime-stats.php?date=$today'"
        
        if ($testResult -match '"totalRequests"') {
            Write-Host "✅ API is working!" -ForegroundColor Green
            Write-Host ""
            Write-Host "📊 Sample response:" -ForegroundColor Cyan
            if ($testResult.Length -gt 200) {
                Write-Host $testResult.Substring(0, 200) -ForegroundColor Gray
            } else {
                Write-Host $testResult -ForegroundColor Gray
            }
        } else {
            Write-Host "⚠️  API response unexpected" -ForegroundColor Yellow
            Write-Host $testResult
        }
    }
    
    Write-Host ""
    Write-Host "=====================================" -ForegroundColor Cyan
    Write-Host "  ✅ DEPLOYMENT COMPLETE!" -ForegroundColor Green
    Write-Host "=====================================" -ForegroundColor Cyan
    Write-Host ""
    Write-Host "📍 API Endpoint: https://monstermunchers.club/api/realtime-stats.php" -ForegroundColor White
    Write-Host "🔄 Auto-refresh: Enabled (30 seconds for today's stats)" -ForegroundColor White
    Write-Host "🟢 LIVE Badge: Shows when viewing current day" -ForegroundColor White
    Write-Host ""
    Write-Host "Next step: Run 'npm start' and check the admin dashboard!" -ForegroundColor Cyan
    Write-Host ""
} else {
    Write-Host "❌ Upload failed!" -ForegroundColor Red
    exit 1
}
