# FileMoon Uploader Management Script
# Quick commands to manage videos

param(
    [Parameter(Mandatory=$true)]
    [ValidateSet("stats", "list", "retry", "cancel", "delete", "logs", "test")]
    [string]$Action,
    
    [Parameter(Mandatory=$false)]
    [int]$VideoId
)

$ApiKey = "monstermunchers_secret_2025"
$BaseUrl = "http://localhost:3001/api"

function Show-Stats {
    Write-Host "Getting statistics..." -ForegroundColor Cyan
    $stats = Invoke-RestMethod -Uri "$BaseUrl/stats" -Headers @{"X-API-Key"=$ApiKey}
    
    Write-Host ""
    Write-Host "=== FileMoon Uploader Statistics ===" -ForegroundColor Yellow
    Write-Host "Total Videos: $($stats.total)" -ForegroundColor White
    Write-Host "Queued: $($stats.queued)" -ForegroundColor Yellow
    Write-Host "Downloading: $($stats.downloading)" -ForegroundColor Blue
    Write-Host "Uploading: $($stats.uploading)" -ForegroundColor Magenta
    Write-Host "Completed: $($stats.completed)" -ForegroundColor Green
    Write-Host "Failed: $($stats.failed)" -ForegroundColor Red
    Write-Host "Active Downloads: $($stats.activeDownloads)" -ForegroundColor Cyan
    Write-Host ""
}

function Show-Videos {
    Write-Host "Getting all videos..." -ForegroundColor Cyan
    $videos = Invoke-RestMethod -Uri "$BaseUrl/videos" -Headers @{"X-API-Key"=$ApiKey}
    
    Write-Host ""
    Write-Host "=== All Videos ===" -ForegroundColor Yellow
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
        
        Write-Host "ID: $($video.id) | " -NoNewline -ForegroundColor White
        Write-Host "$($video.status.ToUpper())" -NoNewline -ForegroundColor $statusColor
        Write-Host " | $($video.title)" -ForegroundColor White
        
        if ($video.download_progress -gt 0) {
            Write-Host "  Download: $([math]::Round($video.download_progress * 100, 2))%" -ForegroundColor Cyan
        }
        
        if ($video.upload_progress -gt 0) {
            Write-Host "  Upload: $([math]::Round($video.upload_progress * 100, 2))%" -ForegroundColor Magenta
        }
        
        if ($video.filemoon_embed_url) {
            Write-Host "  Embed: $($video.filemoon_embed_url)" -ForegroundColor Green
        }
        
        if ($video.error_message) {
            Write-Host "  Error: $($video.error_message)" -ForegroundColor Red
        }
        
        Write-Host ""
    }
}

function Retry-Video {
    if (-not $VideoId) {
        Write-Host "Error: VideoId required for retry" -ForegroundColor Red
        exit 1
    }
    
    Write-Host "Retrying video ID: $VideoId" -ForegroundColor Cyan
    $response = Invoke-RestMethod -Uri "$BaseUrl/videos/$VideoId/retry" -Method Post -Headers @{"X-API-Key"=$ApiKey}
    
    Write-Host ""
    Write-Host "Video reset to queue!" -ForegroundColor Green
    Write-Host "Service will automatically process it." -ForegroundColor White
    Write-Host ""
}

function Cancel-Download {
    if (-not $VideoId) {
        Write-Host "Error: VideoId required for cancel" -ForegroundColor Red
        exit 1
    }
    
    Write-Host "Canceling video ID: $VideoId" -ForegroundColor Yellow
    $response = Invoke-RestMethod -Uri "$BaseUrl/videos/$VideoId/cancel" -Method Post -Headers @{"X-API-Key"=$ApiKey}
    
    Write-Host ""
    Write-Host "Download canceled!" -ForegroundColor Green
    Write-Host ""
}

function Delete-Video {
    if (-not $VideoId) {
        Write-Host "Error: VideoId required for delete" -ForegroundColor Red
        exit 1
    }
    
    Write-Host "Deleting video ID: $VideoId" -ForegroundColor Red
    $response = Invoke-RestMethod -Uri "$BaseUrl/videos/$VideoId" -Method Delete -Headers @{"X-API-Key"=$ApiKey}
    
    Write-Host ""
    Write-Host "Video deleted!" -ForegroundColor Green
    Write-Host ""
}

function Show-Logs {
    if (-not $VideoId) {
        Write-Host "Error: VideoId required for logs" -ForegroundColor Red
        exit 1
    }
    
    Write-Host "Getting logs for video ID: $VideoId" -ForegroundColor Cyan
    $logs = Invoke-RestMethod -Uri "$BaseUrl/videos/$VideoId/logs" -Headers @{"X-API-Key"=$ApiKey}
    
    Write-Host ""
    Write-Host "=== Video Logs ===" -ForegroundColor Yellow
    Write-Host ""
    
    foreach ($log in $logs) {
        $color = switch ($log.action) {
            "ERROR" { "Red" }
            "COMPLETED" { "Green" }
            "QUEUED" { "Yellow" }
            "DOWNLOADING" { "Blue" }
            "UPLOADING" { "Magenta" }
            default { "White" }
        }
        
        Write-Host "$($log.timestamp) | " -NoNewline -ForegroundColor Gray
        Write-Host "$($log.action)" -NoNewline -ForegroundColor $color
        Write-Host " | $($log.message)" -ForegroundColor White
    }
    Write-Host ""
}

function Test-Connection {
    Write-Host "Testing connections..." -ForegroundColor Cyan
    Write-Host ""
    
    # Test API
    Write-Host "API Health: " -NoNewline -ForegroundColor White
    try {
        $health = Invoke-RestMethod -Uri "http://localhost:3001/health"
        Write-Host "OK" -ForegroundColor Green
    } catch {
        Write-Host "FAILED" -ForegroundColor Red
    }
    
    # Test FTP
    Write-Host "FileMoon FTP: " -NoNewline -ForegroundColor White
    try {
        $ftp = Invoke-RestMethod -Uri "$BaseUrl/filemoon/test" -Headers @{"X-API-Key"=$ApiKey}
        Write-Host "OK ($($ftp.fileCount) files)" -ForegroundColor Green
    } catch {
        Write-Host "FAILED" -ForegroundColor Red
    }
    
    # Test Jackett
    Write-Host "Jackett: " -NoNewline -ForegroundColor White
    try {
        $jackett = Invoke-RestMethod -Uri "$BaseUrl/jackett/test" -Headers @{"X-API-Key"=$ApiKey}
        Write-Host "OK ($($jackett.configuredIndexers) indexers)" -ForegroundColor Green
    } catch {
        Write-Host "FAILED (not configured)" -ForegroundColor Yellow
    }
    
    Write-Host ""
}

# Execute action
switch ($Action) {
    "stats" { Show-Stats }
    "list" { Show-Videos }
    "retry" { Retry-Video }
    "cancel" { Cancel-Download }
    "delete" { Delete-Video }
    "logs" { Show-Logs }
    "test" { Test-Connection }
}





