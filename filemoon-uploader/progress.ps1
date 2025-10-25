# Simple progress viewer
param([string]$ServerIP = "91.98.78.170")

while ($true) {
    Clear-Host
    Write-Host "FileMoon Progress - $(Get-Date -Format 'HH:mm:ss')" -ForegroundColor Cyan
    Write-Host ""
    
    try {
        $videos = Invoke-RestMethod -Uri "http://${ServerIP}:3001/api/videos" -Headers @{"X-API-Key"="monstermunchers_secret_2025"}
        
        foreach ($v in $videos) {
            Write-Host "[$($v.id)] $($v.title.Substring(0,40))..." -ForegroundColor White
            Write-Host "  Status: $($v.status)" -ForegroundColor Yellow
            
            if ($v.download_progress -gt 0) {
                Write-Host "  Download: $([math]::Round($v.download_progress * 100, 1))%" -ForegroundColor Cyan
            }
            
            if ($v.upload_progress -gt 0) {
                Write-Host "  Upload: $([math]::Round($v.upload_progress * 100, 1))%" -ForegroundColor Magenta
            }
            
            if ($v.filemoon_embed_url) {
                Write-Host "  URL: $($v.filemoon_embed_url)" -ForegroundColor Green
            }
            Write-Host ""
        }
    } catch {
        Write-Host "Error connecting to server" -ForegroundColor Red
    }
    
    Start-Sleep -Seconds 3
}





