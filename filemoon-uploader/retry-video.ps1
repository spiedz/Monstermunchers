# Retry a failed video upload
param(
    [Parameter(Mandatory=$true)]
    [int]$VideoId
)

Write-Host "Retrying video ID: $VideoId" -ForegroundColor Cyan

try {
    $response = Invoke-RestMethod `
        -Uri "http://localhost:3001/api/videos/$VideoId/retry" `
        -Method Post `
        -Headers @{"X-API-Key" = "monstermunchers_secret_2025"}
    
    Write-Host ""
    Write-Host "Video reset to queue!" -ForegroundColor Green
    Write-Host "The service will automatically download and upload it again." -ForegroundColor White
    Write-Host ""
    Write-Host "Check status:" -ForegroundColor Yellow
    Write-Host "  curl -H 'X-API-Key: monstermunchers_secret_2025' http://localhost:3001/api/videos/$VideoId" -ForegroundColor White
    
} catch {
    Write-Host ""
    Write-Host "Failed to retry video" -ForegroundColor Red
    Write-Host "Error: $_" -ForegroundColor Red
}





