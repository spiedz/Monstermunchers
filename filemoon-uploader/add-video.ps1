# Helper script to add videos to FileMoon uploader
# Usage: .\add-video.ps1 -Title "Movie Name" -MagnetLink "magnet:?xt=..." -TmdbId 12345

param(
    [Parameter(Mandatory=$true)]
    [string]$Title,
    
    [Parameter(Mandatory=$true)]
    [string]$MagnetLink,
    
    [Parameter(Mandatory=$false)]
    [int]$TmdbId = 0,
    
    [Parameter(Mandatory=$false)]
    [ValidateSet("movie", "series")]
    [string]$Type = "movie",
    
    [Parameter(Mandatory=$false)]
    [int]$Season = 0,
    
    [Parameter(Mandatory=$false)]
    [int]$Episode = 0
)

# Extract info hash from magnet link
if ($MagnetLink -match "urn:btih:([A-Fa-f0-9]{40})") {
    $InfoHash = $Matches[1]
} else {
    Write-Error "Could not extract info hash from magnet link"
    exit 1
}

Write-Host "Adding video to FileMoon uploader..." -ForegroundColor Cyan
Write-Host "Title: $Title" -ForegroundColor White
Write-Host "Type: $Type" -ForegroundColor White
Write-Host "Info Hash: $InfoHash" -ForegroundColor White

# Build JSON payload
$payload = @{
    title = $Title
    type = $Type
    torrent_magnet = $MagnetLink
    torrent_hash = $InfoHash
}

if ($TmdbId -gt 0) {
    $payload.tmdb_id = $TmdbId
}

if ($Season -gt 0) {
    $payload.season = $Season
}

if ($Episode -gt 0) {
    $payload.episode = $Episode
}

$jsonPayload = $payload | ConvertTo-Json

# Send request
try {
    $response = Invoke-RestMethod -Uri "http://localhost:3001/api/videos" `
        -Method Post `
        -Headers @{
            "Content-Type" = "application/json"
            "X-API-Key" = "monstermunchers_secret_2025"
        } `
        -Body $jsonPayload
    
    Write-Host "`n✅ Video added successfully!" -ForegroundColor Green
    Write-Host "Video ID: $($response.id)" -ForegroundColor Green
    Write-Host "`n📥 Download will start automatically..." -ForegroundColor Yellow
    Write-Host "📤 Upload to FileMoon after download completes" -ForegroundColor Yellow
    Write-Host "⏰ File will be available on FileMoon in ~5 minutes after upload" -ForegroundColor Yellow
    Write-Host "`nCheck status: curl -H 'X-API-Key: monstermunchers_secret_2025' http://localhost:3001/api/stats" -ForegroundColor Cyan
    
} catch {
    Write-Error "Failed to add video: $_"
    exit 1
}





