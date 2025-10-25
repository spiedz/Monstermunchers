# Monitor Rick and Morty S08E06 download and upload
$SERVER = "91.98.78.170"
$API_KEY = "monstermunchers_secret_2025"
$VIDEO_ID = 100

Write-Host "`n================================================================" -ForegroundColor Cyan
Write-Host "      Monitoring Rick and Morty S08E06 (ID: $VIDEO_ID)" -ForegroundColor Cyan
Write-Host "      Testing SeekStreaming FTP Upload" -ForegroundColor Cyan
Write-Host "================================================================`n" -ForegroundColor Cyan

while ($true) {
    try {
        $video = Invoke-RestMethod -Uri "http://${SERVER}:3001/api/videos/${VIDEO_ID}" `
            -Headers @{"X-API-Key"=$API_KEY} -ErrorAction SilentlyContinue
        
        if ($video) {
            $timestamp = Get-Date -Format "HH:mm:ss"
            
            if ($video.status -eq "downloading") {
                $progress = [math]::Round($video.download_progress * 100, 2)
                $barLength = 30
                $filled = [math]::Floor($barLength * $video.download_progress)
                $bar = ("#" * $filled).PadRight($barLength, " ")
                
                Write-Host "[$timestamp] " -NoNewline -ForegroundColor Gray
                Write-Host "📥 Downloading: " -NoNewline -ForegroundColor Yellow
                Write-Host "[$bar] " -NoNewline
                Write-Host "$progress%" -ForegroundColor Green
            }
            elseif ($video.status -eq "uploading") {
                $progress = [math]::Round($video.upload_progress * 100, 2)
                $barLength = 30
                $filled = [math]::Floor($barLength * $video.upload_progress)
                $bar = ("#" * $filled).PadRight($barLength, " ")
                
                Write-Host "[$timestamp] " -NoNewline -ForegroundColor Gray
                Write-Host "📤 Uploading to SeekStreaming: " -NoNewline -ForegroundColor Cyan
                Write-Host "[$bar] " -NoNewline
                Write-Host "$progress%" -ForegroundColor Green
            }
            elseif ($video.status -eq "completed") {
                Write-Host "`n================================================================" -ForegroundColor Green
                Write-Host "✅ COMPLETED!" -ForegroundColor Green
                Write-Host "================================================================`n" -ForegroundColor Green
                Write-Host "Title: $($video.title)" -ForegroundColor White
                Write-Host "Embed URL: $($video.filemoon_embed_url)" -ForegroundColor Cyan
                Write-Host ""
                break
            }
            elseif ($video.status -eq "failed") {
                Write-Host "`n❌ FAILED: $($video.error_message)" -ForegroundColor Red
                break
            }
        }
        
        Start-Sleep -Seconds 2
    }
    catch {
        Write-Host "Error: $_" -ForegroundColor Red
        Start-Sleep -Seconds 5
    }
}




