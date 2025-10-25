# Find Missing Movies from Top 1000
Write-Host "`n🔍 Finding Missing Movies from Top 1000 List`n" -ForegroundColor Cyan

# Get movies from FileMoon API
Write-Host "📡 Fetching current movies from FileMoon..." -ForegroundColor Yellow
$currentMovies = Invoke-RestMethod -Uri "https://api.monstermunchers.xyz/api/public/movies"
$currentTmdbIds = $currentMovies.movies | ForEach-Object { $_.tmdb_id }

Write-Host "   ✅ Found $($currentMovies.total) movies in FileMoon`n" -ForegroundColor Green

# Load top 1000 list
if (!(Test-Path "TOP_1000_MOVIES_COMPLETE.json")) {
    Write-Host "❌ TOP_1000_MOVIES_COMPLETE.json not found!" -ForegroundColor Red
    Write-Host "   Run: node generate-top-1000-movies.js first`n" -ForegroundColor Yellow
    exit 1
}

$top1000 = Get-Content "TOP_1000_MOVIES_COMPLETE.json" | ConvertFrom-Json
Write-Host "📋 Loaded $($top1000.movies.Count) movies from top 1000 list" -ForegroundColor Yellow

# Find missing movies
$missing = $top1000.movies | Where-Object { $currentTmdbIds -notcontains $_.tmdb_id }

Write-Host "`n═══════════════════════════════════════" -ForegroundColor Gray
Write-Host "📊 RESULTS" -ForegroundColor Cyan
Write-Host "═══════════════════════════════════════" -ForegroundColor Gray
Write-Host ""
Write-Host "✅ Movies you have: $($currentMovies.total)" -ForegroundColor Green
Write-Host "📋 Top 1000 list: $($top1000.movies.Count)" -ForegroundColor White
Write-Host "❌ Missing movies: $($missing.Count)" -ForegroundColor Red
Write-Host ""

if ($missing.Count -gt 0) {
    Write-Host "═══════════════════════════════════════" -ForegroundColor Gray
    Write-Host "🎬 MISSING MOVIES (First 50):" -ForegroundColor Yellow
    Write-Host "═══════════════════════════════════════" -ForegroundColor Gray
    Write-Host ""
    
    $missing | Select-Object -First 50 | ForEach-Object {
        $priority = if ($_.priority -eq 1) { "[HIGH]" } else { "      " }
        Write-Host "$priority $($_.title) (TMDB: $($_.tmdb_id))" -ForegroundColor White
    }
    
    if ($missing.Count -gt 50) {
        Write-Host "`n... and $($missing.Count - 50) more" -ForegroundColor Gray
    }
    
    # Save full list to file
    $missing | Select-Object title, tmdb_id, priority | ConvertTo-Json | Out-File "MISSING_MOVIES.json"
    Write-Host "`nFull list saved to: MISSING_MOVIES.json" -ForegroundColor Cyan
    
    # Create queue file for missing movies
    $queueData = @{
        movies = $missing | ForEach-Object {
            @{
                title = $_.title
                tmdb_id = $_.tmdb_id
                priority = $_.priority
            }
        }
    }
    
    $queueData | ConvertTo-Json -Depth 3 | Out-File "MISSING_MOVIES_QUEUE.json"
    Write-Host "Queue file created: MISSING_MOVIES_QUEUE.json" -ForegroundColor Cyan
    
    Write-Host "`n" -NoNewline
    Write-Host "TO UPLOAD: Use MISSING_MOVIES_QUEUE.json file" -ForegroundColor Cyan
    Write-Host ""
} else {
    Write-Host "You have ALL movies from the top 1000 list" -ForegroundColor Green
}

Write-Host ""

