# Tracking Dashboard
# Shows auto-queue, active downloads, and statistics
param([string]$ServerIP = "91.98.78.170")

$apiKey = "monstermunchers_secret_2025"
$headers = @{"X-API-Key" = $apiKey}

# Get statistics
$stats = Invoke-RestMethod -Uri "http://${ServerIP}:3001/api/stats" -Headers $headers

# Get all videos
$videos = Invoke-RestMethod -Uri "http://${ServerIP}:3001/api/videos" -Headers $headers

Write-Host ""
Write-Host "================================================================" -ForegroundColor Cyan
Write-Host "          FILEMOON UPLOADER TRACKING DASHBOARD" -ForegroundColor Cyan
Write-Host "                Server: $ServerIP" -ForegroundColor Cyan
Write-Host "================================================================" -ForegroundColor Cyan
Write-Host ""

# STATISTICS
Write-Host "STATISTICS" -ForegroundColor Yellow
Write-Host "----------------------------------------------------------------" -ForegroundColor DarkGray
Write-Host "  Total Videos    : $($stats.total)" -ForegroundColor White
Write-Host "  Queued          : $($stats.queued)" -ForegroundColor Yellow
Write-Host "  Downloading     : $($stats.downloading)" -ForegroundColor Cyan
Write-Host "  Uploading       : $($stats.uploading)" -ForegroundColor Magenta
Write-Host "  Completed       : $($stats.completed)" -ForegroundColor Green
Write-Host "  Failed          : $($stats.failed)" -ForegroundColor Red
if ($stats.paused -gt 0) {
    Write-Host "  Paused          : $($stats.paused)" -ForegroundColor Gray
}
Write-Host ""

# ACTIVE DOWNLOADS
if ($stats.activeDownloads -gt 0) {
    Write-Host "ACTIVE DOWNLOADS ($($stats.activeDownloads))" -ForegroundColor Cyan
    Write-Host "----------------------------------------------------------------" -ForegroundColor DarkGray
    
    foreach ($dl in $stats.downloads) {
        $pct = [math]::Round($dl.progress * 100, 1)
        $speedMB = [math]::Round($dl.downloadSpeed / 1MB, 2)
        $bar = "[" + ("=" * [math]::Floor($pct / 5)) + (" " * (20 - [math]::Floor($pct / 5))) + "]"
        
        Write-Host "  [$($dl.videoId)] $($dl.name.Substring(0, [Math]::Min(50, $dl.name.Length)))..." -ForegroundColor White
        Write-Host "    $bar $pct%" -ForegroundColor Cyan
        Write-Host "    Speed: $speedMB MB/s | Peers: $($dl.numPeers)" -ForegroundColor Gray
    }
    Write-Host ""
}

# RECENT VIDEOS
$recent = $videos | Sort-Object -Property { [DateTime]$_.created_at } -Descending | Select-Object -First 10

Write-Host "RECENT VIDEOS (Last 10)" -ForegroundColor Yellow
Write-Host "----------------------------------------------------------------" -ForegroundColor DarkGray

foreach ($v in $recent) {
    $statusColor = switch ($v.status) {
        "completed" { "Green" }
        "failed" { "Red" }
        "downloading" { "Cyan" }
        "uploading" { "Magenta" }
        "queued" { "Yellow" }
        default { "White" }
    }
    
    $statusIcon = switch ($v.status) {
        "completed" { "[OK]" }
        "failed" { "[XX]" }
        "downloading" { "[DL]" }
        "uploading" { "[UP]" }
        "queued" { "[--]" }
        default { "[  ]" }
    }
    
    $displayTitle = if ($v.title.Length -gt 45) {
        $v.title.Substring(0, 42) + "..."
    } else {
        $v.title.PadRight(45)
    }
    
    Write-Host "  $statusIcon [$($v.id.ToString().PadLeft(3))] $displayTitle" -ForegroundColor $statusColor
    
    if ($v.status -eq "completed" -and $v.filemoon_embed_url) {
        Write-Host "      $($v.filemoon_embed_url)" -ForegroundColor DarkGray
    }
}

Write-Host ""
Write-Host "----------------------------------------------------------------" -ForegroundColor DarkGray
Write-Host "  Use .\status.ps1 for detailed status" -ForegroundColor DarkGray
Write-Host "  Use .\search-and-add-remote.ps1 to add more" -ForegroundColor DarkGray
Write-Host "  Edit auto-queue.txt for automated additions" -ForegroundColor DarkGray
Write-Host ""
