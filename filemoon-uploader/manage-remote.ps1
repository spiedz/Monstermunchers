# FileMoon Uploader Remote Management
param(
    [Parameter(Mandatory=$true)]
    [ValidateSet("stats", "list", "retry", "cancel", "delete", "logs", "test")]
    [string]$Action,
    
    [Parameter(Mandatory=$false)]
    [int]$VideoId,
    
    [Parameter(Mandatory=$false)]
    [string]$ServerIP = "91.98.78.170"
)

$ApiKey = "monstermunchers_secret_2025"
$BaseUrl = "http://${ServerIP}:3001/api"

Write-Host "Server: $ServerIP" -ForegroundColor Gray
Write-Host ""

function Show-Stats {
    Write-Host "Getting statistics..." -ForegroundColor Cyan
    $stats = Invoke-RestMethod -Uri "$BaseUrl/stats" -Headers @{"X-API-Key"=$ApiKey}
    
    Write-Host ""
    Write-Host "=== Server Statistics ===" -ForegroundColor Yellow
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
        Write-Host "Error: VideoId required" -ForegroundColor Red
        exit 1
    }
    
    Invoke-RestMethod -Uri "$BaseUrl/videos/$VideoId/retry" -Method Post -Headers @{"X-API-Key"=$ApiKey} | Out-Null
    Write-Host "Video $VideoId reset to queue!" -ForegroundColor Green
}

function Show-Logs {
    if (-not $VideoId) {
        Write-Host "Error: VideoId required" -ForegroundColor Red
        exit 1
    }
    
    $logs = Invoke-RestMethod -Uri "$BaseUrl/videos/$VideoId/logs" -Headers @{"X-API-Key"=$ApiKey}
    
    Write-Host ""
    Write-Host "=== Logs for Video $VideoId ===" -ForegroundColor Yellow
    Write-Host ""
    
    foreach ($log in $logs) {
        $color = switch ($log.action) {
            "ERROR" { "Red" }
            "COMPLETED" { "Green" }
            default { "White" }
        }
        
        Write-Host "$($log.timestamp) | " -NoNewline -ForegroundColor Gray
        Write-Host "$($log.action)" -NoNewline -ForegroundColor $color
        Write-Host " | $($log.message)" -ForegroundColor White
    }
    Write-Host ""
}

switch ($Action) {
    "stats" { Show-Stats }
    "list" { Show-Videos }
    "retry" { Retry-Video }
    "logs" { Show-Logs }
    "test" {
        Write-Host "Testing server..." -ForegroundColor Cyan
        try {
            $health = Invoke-RestMethod -Uri "http://${ServerIP}:3001/health"
            Write-Host "Server Status: OK" -ForegroundColor Green
            Write-Host "Uptime: $([math]::Round($health.uptime, 2))s" -ForegroundColor White
        } catch {
            Write-Host "Server Status: OFFLINE" -ForegroundColor Red
        }
    }
}





