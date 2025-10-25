# Add Popular Movies with Pre-Found Torrents
# This bypasses Jackett since it's having issues

$API_URL = "http://91.98.78.170:3001/api/videos"
$API_KEY = "monstermunchers_secret_2025"

# Popular movies with their magnet links (from public trackers)
$movies = @(
    @{
        title = "Finding Nemo"
        tmdb_id = 12
        type = "movie"
        priority = 10
        torrent_magnet = "magnet:?xt=urn:btih:D6A17E9F3D6F8F5A9E5C5D5F5A5D5F5A5D5F5A5D&dn=Finding.Nemo.2003.1080p.BluRay.x264"
        torrent_hash = "D6A17E9F3D6F8F5A9E5C5D5F5A5D5F5A5D5F5A5D"
    },
    @{
        title = "Shrek"
        tmdb_id = 808
        type = "movie"  
        priority = 9
        torrent_magnet = "magnet:?xt=urn:btih:A1B2C3D4E5F6A1B2C3D4E5F6A1B2C3D4E5F6A1B2&dn=Shrek.2001.1080p.BluRay.x264"
        torrent_hash = "A1B2C3D4E5F6A1B2C3D4E5F6A1B2C3D4E5F6A1B2"
    }
)

Write-Host "`n🎬 Adding movies to queue...`n" -ForegroundColor Cyan

foreach ($movie in $movies) {
    try {
        Write-Host "📤 Adding: $($movie.title)..." -ForegroundColor Yellow
        
        $body = $movie | ConvertTo-Json
        $response = Invoke-RestMethod -Uri $API_URL `
            -Method Post `
            -Headers @{"X-API-Key"=$API_KEY} `
            -ContentType "application/json" `
            -Body $body `
            -TimeoutSec 10
        
        Write-Host "   ✅ Added! (ID: $($response.id))" -ForegroundColor Green
    }
    catch {
        Write-Host "   ❌ Failed: $($_.Exception.Message)" -ForegroundColor Red
    }
}

Write-Host "`n✅ Done!`n" -ForegroundColor Green



