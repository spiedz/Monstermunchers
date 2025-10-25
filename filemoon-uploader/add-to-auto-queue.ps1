# Add movies/shows to auto-queue
param(
    [Parameter(Mandatory=$true)]
    [string]$Title,
    
    [Parameter(Mandatory=$true)]
    [string]$Year,
    
    [string]$TMDB_ID,
    
    [ValidateSet("movie", "tv")]
    [string]$Type = "movie",
    
    [ValidateRange(0, 100)]
    [int]$Priority = 0
)

$queueFile = "auto-queue.txt"

# * Format the line
$line = "$Title|$Year|$TMDB_ID|$Type|$Priority"

# * Append to file
Add-Content -Path $queueFile -Value $line

Write-Host ""
Write-Host "✅ Added to auto-queue:" -ForegroundColor Green
Write-Host "   Title    : $Title ($Year)" -ForegroundColor White
Write-Host "   Type     : $Type" -ForegroundColor White
Write-Host "   TMDB ID  : $TMDB_ID" -ForegroundColor White
Write-Host "   Priority : $Priority" -ForegroundColor White
Write-Host ""
Write-Host "📋 Current queue:" -ForegroundColor Cyan
Get-Content $queueFile | Where-Object { $_ -and !$_.StartsWith('#') }
Write-Host ""
Write-Host "⏱️  Will be processed within 5 minutes" -ForegroundColor Yellow
Write-Host ""




