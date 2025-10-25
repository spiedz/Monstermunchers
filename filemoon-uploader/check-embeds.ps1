# Check which videos have potentially incorrect embed URLs
# (videos that might be using fallback codes instead of real FileMoon codes)
param([string]$ServerIP = "91.98.78.170")

$apiKey = "monstermunchers_secret_2025"
$headers = @{"X-API-Key" = $apiKey}

Write-Host ""
Write-Host "================================================================" -ForegroundColor Cyan
Write-Host "          CHECKING EMBED URL VALIDITY" -ForegroundColor Cyan
Write-Host "================================================================" -ForegroundColor Cyan
Write-Host ""

# Get all completed videos
$videos = Invoke-RestMethod -Uri "http://${ServerIP}:3001/api/videos?status=completed" -Headers $headers

Write-Host "Checking $($videos.Count) completed video(s)..." -ForegroundColor Yellow
Write-Host ""

$needsRefresh = @()

foreach ($video in $videos) {
    # Check if video has logs indicating fallback was used
    $logs = Invoke-RestMethod -Uri "http://${ServerIP}:3001/api/videos/$($video.id)/logs" -Headers $headers
    
    $hasWarning = $logs | Where-Object { $_.message -like "*fallback*" -or $_.message -like "*timeout*" }
    
    if ($hasWarning) {
        $needsRefresh += $video
        Write-Host "[NEEDS REFRESH] ID $($video.id): $($video.title)" -ForegroundColor Yellow
        Write-Host "  Embed: $($video.filemoon_embed_url)" -ForegroundColor Gray
        Write-Host "  Issue: Used fallback file code (API timeout)" -ForegroundColor Red
    } else {
        Write-Host "[OK] ID $($video.id): $($video.title)" -ForegroundColor Green
    }
}

Write-Host ""
Write-Host "================================================================" -ForegroundColor Cyan

if ($needsRefresh.Count -eq 0) {
    Write-Host "  All embed URLs look good!" -ForegroundColor Green
} else {
    Write-Host "  $($needsRefresh.Count) video(s) need refresh" -ForegroundColor Yellow
    Write-Host ""
    Write-Host "Run bulk-refresh-embeds.ps1 to fix them" -ForegroundColor Cyan
}

Write-Host "================================================================" -ForegroundColor Cyan
Write-Host ""




