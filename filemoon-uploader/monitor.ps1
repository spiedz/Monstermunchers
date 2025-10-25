# Real-time progress monitor with percentages
param(
    [string]$ServerIP = "91.98.78.170"
)

$ApiKey = "monstermunchers_secret_2025"

function Draw-ProgressBar {
    param([double]$Percent)
    
    $barLength = 40
    $filled = [math]::Floor($Percent / 100 * $barLength)
    $empty = $barLength - $filled
    
    Write-Host "[" -NoNewline -ForegroundColor White
    Write-Host ("█" * $filled) -NoNewline -ForegroundColor Green
    Write-Host ("░" * $empty) -NoNewline -ForegroundColor DarkGray
    Write-Host "] " -NoNewline -ForegroundColor White
    Write-Host "$([math]::Round($Percent, 1))%" -ForegroundColor Cyan
}

Write-Host "Press Ctrl+C to stop..." -ForegroundColor Gray
Write-Host ""

while ($true) {
    Clear-Host
    
    $time = Get-Date -Format "HH:mm:ss"
    Write-Host "╔══════════════════════════════════════════════════════════╗" -ForegroundColor Cyan
    Write-Host "║  " -NoNewline -ForegroundColor Cyan
    Write-Host "FileMoon Progress Monitor" -NoNewline -ForegroundColor White
    Write-Host " - $time" -NoNewline -ForegroundColor Gray
    Write-Host "        ║" -ForegroundColor Cyan
    Write-Host "╚══════════════════════════════════════════════════════════╝" -ForegroundColor Cyan
    Write-Host ""
    
    try {
        # Get stats
        $stats = Invoke-RestMethod -Uri "http://${ServerIP}:3001/api/stats" -Headers @{"X-API-Key"=$ApiKey} -ErrorAction Stop
        
        Write-Host "📊 Overview: " -NoNewline -ForegroundColor Yellow
        Write-Host "Total: $($stats.total) | " -NoNewline -ForegroundColor White
        Write-Host "Queue: $($stats.queued) | " -NoNewline -ForegroundColor Yellow
        Write-Host "Active: $($stats.downloading + $stats.uploading) | " -NoNewline -ForegroundColor Blue
        Write-Host "Done: $($stats.completed) | " -NoNewline -ForegroundColor Green
        Write-Host "Failed: $($stats.failed)" -ForegroundColor Red
        Write-Host ""
        Write-Host "─────────────────────────────────────────────────────────" -ForegroundColor DarkGray
        Write-Host ""
        
        # Get videos
        $videos = Invoke-RestMethod -Uri "http://${ServerIP}:3001/api/videos?limit=20" -Headers @{"X-API-Key"=$ApiKey} -ErrorAction Stop
        
        if ($videos.Count -eq 0) {
            Write-Host "  No videos in system" -ForegroundColor Gray
            Write-Host ""
            Write-Host "  Add a movie with:" -ForegroundColor Yellow
            Write-Host "  .\search-and-add-remote.ps1 -Title 'Movie' -Year '2024'" -ForegroundColor Cyan
        } else {
            foreach ($v in $videos) {
                $title = $v.title
                if ($title.Length -gt 45) {
                    $title = $title.Substring(0, 42) + "..."
                }
                
                # Status color
                $color = switch ($v.status) {
                    "queued" { "Yellow" }
                    "downloading" { "Cyan" }
                    "uploading" { "Magenta" }
                    "completed" { "Green" }
                    "failed" { "Red" }
                    default { "White" }
                }
                
                Write-Host "[$($v.id)] " -NoNewline -ForegroundColor Gray
                Write-Host "$title" -ForegroundColor White
                Write-Host "    Status: " -NoNewline -ForegroundColor Gray
                Write-Host "$($v.status.ToUpper())" -ForegroundColor $color
                
                # Download progress
                if ($v.download_progress -gt 0 -and $v.status -eq "downloading") {
                    $percent = $v.download_progress * 100
                    Write-Host "    Download: " -NoNewline -ForegroundColor Gray
                    Draw-ProgressBar -Percent $percent
                }
                
                # Upload progress
                if ($v.upload_progress -gt 0 -and $v.status -eq "uploading") {
                    $percent = $v.upload_progress * 100
                    Write-Host "    Upload:   " -NoNewline -ForegroundColor Gray
                    Draw-ProgressBar -Percent $percent
                }
                
                # Embed URL
                if ($v.filemoon_embed_url) {
                    Write-Host "    URL: " -NoNewline -ForegroundColor Gray
                    Write-Host "$($v.filemoon_embed_url)" -ForegroundColor Green
                }
                
                # Error
                if ($v.error_message) {
                    Write-Host "    Error: " -NoNewline -ForegroundColor Gray
                    Write-Host "$($v.error_message)" -ForegroundColor Red
                }
                
                Write-Host ""
            }
        }
        
    } catch {
        Write-Host "❌ Cannot connect to server" -ForegroundColor Red
        Write-Host "   Make sure service is running: curl http://$ServerIP:3001/health" -ForegroundColor Yellow
    }
    
    Write-Host "─────────────────────────────────────────────────────────" -ForegroundColor DarkGray
    Write-Host "Press Ctrl+C to stop monitoring" -ForegroundColor Gray
    
    Start-Sleep -Seconds 3
}

