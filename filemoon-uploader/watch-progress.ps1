# Watch download/upload progress in real-time
param(
    [Parameter(Mandatory=$false)]
    [string]$ServerIP = "91.98.78.170",
    
    [Parameter(Mandatory=$false)]
    [int]$RefreshSeconds = 5
)

$ApiKey = "monstermunchers_secret_2025"

Write-Host "========================================" -ForegroundColor Cyan
Write-Host "  FileMoon Progress Monitor" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host "Server: $ServerIP" -ForegroundColor Gray
Write-Host "Refresh: ${RefreshSeconds}s" -ForegroundColor Gray
Write-Host "Press Ctrl+C to stop" -ForegroundColor Gray
Write-Host ""

while ($true) {
    Clear-Host
    
    Write-Host "========================================" -ForegroundColor Cyan
    Write-Host "  FileMoon Progress Monitor" -ForegroundColor Cyan
    Write-Host "========================================" -ForegroundColor Cyan
    Write-Host "Last Update: $(Get-Date -Format 'HH:mm:ss')" -ForegroundColor Gray
    Write-Host ""
    
    try {
        # Get stats
        $stats = Invoke-RestMethod -Uri "http://${ServerIP}:3001/api/stats" -Headers @{"X-API-Key"=$ApiKey}
        
        Write-Host "=== Statistics ===" -ForegroundColor Yellow
        Write-Host "Total: $($stats.total) | " -NoNewline -ForegroundColor White
        Write-Host "Queued: $($stats.queued) | " -NoNewline -ForegroundColor Yellow
        Write-Host "Downloading: $($stats.downloading) | " -NoNewline -ForegroundColor Blue
        Write-Host "Uploading: $($stats.uploading) | " -NoNewline -ForegroundColor Magenta
        Write-Host "Completed: $($stats.completed) | " -NoNewline -ForegroundColor Green
        Write-Host "Failed: $($stats.failed)" -ForegroundColor Red
        Write-Host ""
        
        # Get videos
        $videos = Invoke-RestMethod -Uri "http://${ServerIP}:3001/api/videos" -Headers @{"X-API-Key"=$ApiKey}
        
        if ($videos.Count -gt 0) {
            Write-Host "=== Active Videos ===" -ForegroundColor Yellow
            Write-Host ""
            
            foreach ($video in $videos) {
                $statusColor = switch ($video.status) {
                    "queued" { "Yellow" }
                    "downloading" { "Blue" }
                    "uploading" { "Magenta" }
                    "completed" { "Green" }
                    "failed" { "Red" }
                    default { "White" }
                }
                
                Write-Host "[$($video.id)] " -NoNewline -ForegroundColor Gray
                Write-Host "$($video.status.ToUpper())" -NoNewline -ForegroundColor $statusColor
                Write-Host " - $($video.title.Substring(0, [Math]::Min(50, $video.title.Length)))" -ForegroundColor White
                
                if ($video.download_progress -gt 0 -and $video.status -eq "downloading") {
                    $percent = [math]::Round($video.download_progress * 100, 2)
                    $barLength = [math]::Floor($percent / 2)
                    $bar = "=" * $barLength
                    $spaces = " " * (50 - $barLength)
                    
                    Write-Host "  ⬇️  Download: [" -NoNewline -ForegroundColor Cyan
                    Write-Host "$bar" -NoNewline -ForegroundColor Green
                    Write-Host "$spaces" -NoNewline
                    Write-Host "] $percent%" -ForegroundColor Cyan
                }
                
                if ($video.upload_progress -gt 0 -and $video.status -eq "uploading") {
                    $percent = [math]::Round($video.upload_progress * 100, 2)
                    $barLength = [math]::Floor($percent / 2)
                    $bar = "=" * $barLength
                    $spaces = " " * (50 - $barLength)
                    
                    Write-Host "  📤 Upload: [" -NoNewline -ForegroundColor Magenta
                    Write-Host "$bar" -NoNewline -ForegroundColor Green
                    Write-Host "$spaces" -NoNewline
                    Write-Host "] $percent%" -ForegroundColor Magenta
                }
                
                if ($video.filemoon_embed_url) {
                    Write-Host "  ✅ Embed URL: $($video.filemoon_embed_url)" -ForegroundColor Green
                }
                
                if ($video.error_message) {
                    Write-Host "  ❌ Error: $($video.error_message)" -ForegroundColor Red
                }
                
                Write-Host ""
            }
        } else {
            Write-Host "No videos in queue" -ForegroundColor Gray
        }
        
    } catch {
        Write-Host "❌ Failed to connect to server" -ForegroundColor Red
        Write-Host "Error: $_" -ForegroundColor Red
    }
    
    Write-Host ""
    Write-Host "Press Ctrl+C to stop monitoring..." -ForegroundColor Gray
    
    Start-Sleep -Seconds $RefreshSeconds
}





