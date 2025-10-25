# Bulk refresh all completed videos to get real FileMoon embed links
param([string]$ServerIP = "91.98.78.170")

$apiKey = "monstermunchers_secret_2025"
$headers = @{"X-API-Key" = $apiKey}

Write-Host ""
Write-Host "================================================================" -ForegroundColor Cyan
Write-Host "          BULK REFRESH EMBED URLs FROM FILEMOON API" -ForegroundColor Cyan
Write-Host "================================================================" -ForegroundColor Cyan
Write-Host ""

# Get all completed videos
$videos = Invoke-RestMethod -Uri "http://${ServerIP}:3001/api/videos?status=completed" -Headers $headers

Write-Host "Found $($videos.Count) completed video(s)" -ForegroundColor Yellow
Write-Host ""

$refreshed = 0
$failed = 0

foreach ($video in $videos) {
    Write-Host "[ID: $($video.id)] $($video.title)" -ForegroundColor White
    Write-Host "  Current: $($video.filemoon_embed_url)" -ForegroundColor Gray
    
    try {
        $response = Invoke-RestMethod -Uri "http://${ServerIP}:3001/api/videos/$($video.id)/refresh-embed" -Method Post -Headers $headers
        
        Write-Host "  Updated: $($response.embed_url)" -ForegroundColor Green
        Write-Host "  Status : OK (Can Play: $($response.canplay))" -ForegroundColor Green
        $refreshed++
        
    } catch {
        Write-Host "  Status : FAILED - $($_.Exception.Message)" -ForegroundColor Red
        $failed++
    }
    
    Write-Host ""
    Start-Sleep -Milliseconds 500
}

Write-Host "================================================================" -ForegroundColor Cyan
Write-Host "  Refreshed: $refreshed" -ForegroundColor Green
Write-Host "  Failed   : $failed" -ForegroundColor Red
Write-Host "================================================================" -ForegroundColor Cyan
Write-Host ""




