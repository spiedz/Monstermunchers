# Refresh Embed URL for a video
# Queries FileMoon API to get the real file code
param(
    [Parameter(Mandatory=$true)]
    [int]$VideoId,
    
    [string]$ServerIP = "91.98.78.170"
)

$apiKey = "monstermunchers_secret_2025"
$headers = @{"X-API-Key" = $apiKey}

Write-Host ""
Write-Host "Refreshing embed URL for video ID: $VideoId" -ForegroundColor Cyan
Write-Host ""

try {
    $response = Invoke-RestMethod -Uri "http://${ServerIP}:3001/api/videos/$VideoId/refresh-embed" -Method Post -Headers $headers
    
    Write-Host "SUCCESS!" -ForegroundColor Green
    Write-Host "  File Code : $($response.file_code)" -ForegroundColor White
    Write-Host "  Embed URL : $($response.embed_url)" -ForegroundColor Green
    Write-Host "  Can Play  : $($response.canplay)" -ForegroundColor Yellow
    Write-Host ""
    
} catch {
    Write-Host "ERROR: $($_.Exception.Message)" -ForegroundColor Red
    Write-Host ""
}




