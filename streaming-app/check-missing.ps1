# Find Missing Movies
$current = Invoke-RestMethod -Uri "https://api.monstermunchers.xyz/api/public/movies"
$currentIds = $current.movies | ForEach-Object { $_.tmdb_id }

$top1000 = Get-Content "TOP_1000_MOVIES_COMPLETE.json" | ConvertFrom-Json
$missing = $top1000.movies | Where-Object { $currentIds -notcontains $_.tmdb_id }

Write-Host "You have: $($current.total) movies"
Write-Host "Missing: $($missing.Count) from top 1000"
Write-Host ""
Write-Host "First 30 missing:"
$missing | Select-Object -First 30 | ForEach-Object { Write-Host "  - $($_.title)" }


