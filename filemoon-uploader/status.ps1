# Enhanced status checker with full details
param([string]$ServerIP = "91.98.78.170")

$videos = Invoke-RestMethod -Uri "http://${ServerIP}:3001/api/videos" -Headers @{"X-API-Key"="monstermunchers_secret_2025"}

Write-Host ""
Write-Host "========================================" -ForegroundColor Cyan
Write-Host "  FileMoon Uploader Status" -ForegroundColor Cyan
Write-Host "  Server: $ServerIP" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

if ($videos.Count -eq 0) {
    Write-Host "  No videos in database" -ForegroundColor Gray
    Write-Host ""
} else {
    foreach ($v in $videos) {
        $statusColor = switch ($v.status) {
            "completed" { "Green" }
            "failed" { "Red" }
            "downloading" { "Cyan" }
            "uploading" { "Magenta" }
            "queued" { "Yellow" }
            default { "White" }
        }
        
        Write-Host "[ID: $($v.id)] $($v.title)" -ForegroundColor White
        Write-Host "  Status    : $($v.status.ToUpper())" -ForegroundColor $statusColor
        
        if ($v.download_progress -gt 0) {
            $pct = [math]::Round($v.download_progress * 100, 1)
            $bar = "[" + ("=" * [math]::Floor($pct / 5)) + (" " * (20 - [math]::Floor($pct / 5))) + "]"
            Write-Host "  Download  : $bar $pct%" -ForegroundColor Cyan
        }
        
        if ($v.upload_progress -gt 0) {
            $pct = [math]::Round($v.upload_progress * 100, 1)
            $bar = "[" + ("=" * [math]::Floor($pct / 5)) + (" " * (20 - [math]::Floor($pct / 5))) + "]"
            Write-Host "  Upload    : $bar $pct%" -ForegroundColor Magenta
        }
        
        if ($v.file_size) {
            $sizeGB = [math]::Round($v.file_size / 1GB, 2)
            Write-Host "  File Size : $sizeGB GB" -ForegroundColor Gray
        }
        
        if ($v.filemoon_embed_url) {
            Write-Host "  Embed URL : $($v.filemoon_embed_url)" -ForegroundColor Green
        }
        
        if ($v.error_message) {
            Write-Host "  Error     : $($v.error_message)" -ForegroundColor Red
        }
        
        if ($v.created_at) {
            Write-Host "  Created   : $($v.created_at)" -ForegroundColor DarkGray
        }
        
        Write-Host ""
    }
    
    Write-Host "========================================" -ForegroundColor Cyan
    Write-Host "  Total: $($videos.Count) video(s)" -ForegroundColor Cyan
    Write-Host "========================================" -ForegroundColor Cyan
    Write-Host ""
}


