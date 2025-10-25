# Bulk Add Movies via Jackett
# Automatically searches and adds multiple movies

param(
    [Parameter(Mandatory=$false)]
    [string]$MovieListFile = "movie-list.txt",
    
    [Parameter(Mandatory=$false)]
    [int]$Limit = 10,
    
    [Parameter(Mandatory=$false)]
    [int]$DelaySeconds = 5
)

$ApiKey = "monstermunchers_secret_2025"
$BaseUrl = "http://localhost:3001/api"

Write-Host "========================================" -ForegroundColor Cyan
Write-Host "  Bulk Movie Upload via Jackett" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

# * Read movie list
if (!(Test-Path $MovieListFile)) {
    Write-Host "Creating example movie list file..." -ForegroundColor Yellow
    @"
# Movie List Format: Title|Year|TmdbId
# One movie per line, lines starting with # are ignored
Inception|2010|27205
The Matrix|1999|603
Interstellar|2014|157336
The Dark Knight|2008|155
Avengers Endgame|2019|299534
Pulp Fiction|1994|680
Fight Club|1999|550
Forrest Gump|1994|13
The Shawshank Redemption|1994|278
The Godfather|1972|238
"@ | Out-File -FilePath $MovieListFile -Encoding utf8
    
    Write-Host "Created example file: $MovieListFile" -ForegroundColor Green
    Write-Host "Edit this file with your movies, then run the script again!" -ForegroundColor White
    Write-Host ""
    exit 0
}

# * Parse movie list
$movies = Get-Content $MovieListFile | Where-Object { 
    $_ -notmatch '^\s*#' -and $_ -notmatch '^\s*$' 
} | ForEach-Object {
    $parts = $_ -split '\|'
    if ($parts.Length -eq 3) {
        @{
            Title = $parts[0].Trim()
            Year = $parts[1].Trim()
            TmdbId = [int]$parts[2].Trim()
        }
    }
} | Select-Object -First $Limit

if ($movies.Count -eq 0) {
    Write-Host "No movies found in list!" -ForegroundColor Red
    exit 1
}

Write-Host "Found $($movies.Count) movies to process" -ForegroundColor Green
Write-Host ""

$added = 0
$skipped = 0
$failed = 0

foreach ($movie in $movies) {
    Write-Host "Processing: $($movie.Title) ($($movie.Year))..." -ForegroundColor Cyan
    
    # * Check if already exists
    try {
        $existing = Invoke-RestMethod -Uri "$BaseUrl/completed?tmdb_id=$($movie.TmdbId)&type=movie"
        
        if ($existing.Count -gt 0) {
            Write-Host "  Already uploaded! Embed URL: $($existing[0].filemoon_embed_url)" -ForegroundColor Yellow
            $skipped++
            continue
        }
    } catch {
        # Not found, continue
    }
    
    # * Auto-add via Jackett
    try {
        $body = @{
            title = $movie.Title
            year = $movie.Year
            tmdb_id = $movie.TmdbId
            type = "movie"
            preferences = @{
                minSeeders = 10
                preferredQuality = "1080p"
                maxSizeGB = 10
            }
        } | ConvertTo-Json
        
        $response = Invoke-RestMethod `
            -Uri "$BaseUrl/jackett/auto-add" `
            -Method Post `
            -Headers @{
                "Content-Type" = "application/json"
                "X-API-Key" = $ApiKey
            } `
            -Body $body
        
        Write-Host "  Added! Video ID: $($response.videoId)" -ForegroundColor Green
        Write-Host "    Quality: $($response.torrent.quality) $($response.torrent.resolution)" -ForegroundColor White
        Write-Host "    Size: $($response.torrent.size)" -ForegroundColor White
        Write-Host "    Seeders: $($response.torrent.seeders)" -ForegroundColor White
        $added++
        
    } catch {
        Write-Host "  Failed: $_" -ForegroundColor Red
        $failed++
    }
    
    Write-Host ""
    
    # * Delay between requests
    if ($DelaySeconds -gt 0) {
        Start-Sleep -Seconds $DelaySeconds
    }
}

Write-Host "========================================" -ForegroundColor Cyan
Write-Host "Summary:" -ForegroundColor Yellow
Write-Host "  Added: $added" -ForegroundColor Green
Write-Host "  Skipped: $skipped" -ForegroundColor Yellow
Write-Host "  Failed: $failed" -ForegroundColor Red
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""
Write-Host "Check progress: .\manage.ps1 -Action stats" -ForegroundColor Cyan





