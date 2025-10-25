# Watch upload progress in real-time
# Press Ctrl+C to stop

$server = "91.98.78.170:3001"
$apiKey = "monstermunchers_secret_2025"

Write-Host ""
Write-Host "FileMoon Upload Monitor" -ForegroundColor Cyan
Write-Host "Press Ctrl+C to stop" -ForegroundColor Gray
Write-Host ""

while ($true) {
    try {
        $videos = Invoke-RestMethod -Uri "http://$server/api/videos" -Headers @{"X-API-Key"=$apiKey} -ErrorAction Stop
        $uploading = $videos | Where-Object { $_.status -eq "uploading" }
        
        Clear-Host
        Write-Host ""
        Write-Host "================================================" -ForegroundColor Cyan
        Write-Host "        FILEMOON UPLOAD MONITOR" -ForegroundColor Cyan
        Write-Host "================================================" -ForegroundColor Cyan
        Write-Host ""
        
        if ($uploading.Count -eq 0) {
            Write-Host "   No uploads in progress" -ForegroundColor Yellow
            Write-Host ""
        } else {
            foreach ($video in $uploading) {
                $progress = [math]::Round($video.upload_progress * 100, 2)
                $size = [math]::Round($video.file_size / 1GB, 2)
                
                Write-Host "  >> $($video.title)" -ForegroundColor White
                Write-Host "     Progress: $progress% | Size: $size GB" -ForegroundColor Green
                
                # Progress bar
                $barLength = 40
                $filled = [math]::Floor($progress / 100 * $barLength)
                $empty = $barLength - $filled
                $fillStr = "=" * $filled
                $emptyStr = " " * $empty
                $bar = "[$fillStr$emptyStr]"
                Write-Host "     $bar" -ForegroundColor Cyan
                Write-Host ""
            }
        }
        
        Write-Host "================================================" -ForegroundColor Cyan
        Write-Host "  Last Updated: $(Get-Date -Format 'HH:mm:ss')" -ForegroundColor Gray
        Write-Host "  Refreshing every 2 seconds..." -ForegroundColor Gray
        Write-Host ""
        
        Start-Sleep -Seconds 2
    } catch {
        $errorMsg = $_.Exception.Message
        Write-Host "  Error: $errorMsg" -ForegroundColor Red
        Start-Sleep -Seconds 5
    }
}
