# Search and Auto-Add via Jackett (Remote Server)
param(
    [Parameter(Mandatory=$true)]
    [string]$Title,
    
    [Parameter(Mandatory=$false)]
    [string]$Year,
    
    [Parameter(Mandatory=$false)]
    [int]$TmdbId,
    
    [Parameter(Mandatory=$false)]
    [ValidateSet("movie", "series")]
    [string]$Type = "movie",
    
    [Parameter(Mandatory=$false)]
    [int]$Season,
    
    [Parameter(Mandatory=$false)]
    [int]$Episode,
    
    [Parameter(Mandatory=$false)]
    [int]$MinSeeders = 10,
    
    [Parameter(Mandatory=$false)]
    [string]$Quality = "1080p",
    
    [Parameter(Mandatory=$false)]
    [int]$MaxSizeGB = 10,
    
    [Parameter(Mandatory=$false)]
    [string]$ServerIP = "91.98.78.170"
)

Write-Host "Searching Jackett for: $Title" -ForegroundColor Cyan
Write-Host "Server: $ServerIP" -ForegroundColor Gray
Write-Host ""

$body = @{
    title = $Title
    type = $Type
    preferences = @{
        minSeeders = $MinSeeders
        preferredQuality = $Quality
        maxSizeGB = $MaxSizeGB
    }
}

if ($Year) { $body.year = $Year }
if ($TmdbId) { $body.tmdb_id = $TmdbId }
if ($Season) { $body.season = $Season }
if ($Episode) { $body.episode = $Episode }

try {
    $response = Invoke-RestMethod `
        -Uri "http://${ServerIP}:3001/api/jackett/auto-add" `
        -Method Post `
        -Headers @{
            "Content-Type" = "application/json"
            "X-API-Key" = "monstermunchers_secret_2025"
        } `
        -Body ($body | ConvertTo-Json)

    Write-Host ""
    Write-Host "Added best torrent!" -ForegroundColor Green
    Write-Host "Video ID: $($response.videoId)" -ForegroundColor White
    Write-Host ""
    Write-Host "Torrent Details:" -ForegroundColor Yellow
    Write-Host "  Title: $($response.torrent.title)" -ForegroundColor White
    Write-Host "  Quality: $($response.torrent.quality) $($response.torrent.resolution)" -ForegroundColor White
    Write-Host "  Size: $($response.torrent.size)" -ForegroundColor White
    Write-Host "  Seeders: $($response.torrent.seeders)" -ForegroundColor White
    Write-Host "  Indexer: $($response.torrent.indexer)" -ForegroundColor White
    Write-Host ""
    Write-Host "Download will start automatically on server..." -ForegroundColor Cyan
    Write-Host "Upload to FileMoon after download completes" -ForegroundColor Cyan
    Write-Host "File available on FileMoon in 5 minutes after upload" -ForegroundColor Cyan
    Write-Host ""
    Write-Host "Monitor progress:" -ForegroundColor Yellow
    Write-Host "  ssh root@$ServerIP" -ForegroundColor White
    Write-Host "  pm2 logs filemoon-uploader" -ForegroundColor White
    
} catch {
    Write-Host ""
    Write-Host "Failed to add torrent" -ForegroundColor Red
    Write-Host "Error: $_" -ForegroundColor Red
    Write-Host ""
    Write-Host "Troubleshooting:" -ForegroundColor Yellow
    Write-Host "  1. Check server is running: curl http://${ServerIP}:3001/health" -ForegroundColor White
    Write-Host "  2. Make sure Jackett is installed on server" -ForegroundColor White
    Write-Host "  3. Check firewall: ssh root@$ServerIP 'ufw status'" -ForegroundColor White
    exit 1
}





