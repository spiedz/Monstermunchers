# Download Inter font files from Google Fonts
Write-Host "Downloading Inter font files..." -ForegroundColor Green

$fontDir = "public/fonts"
$baseUrl = "https://fonts.gstatic.com/s/inter/v13"

# Font files to download
$fonts = @(
    @{weight="300"; file="inter-v13-latin-300.woff2"; url="$baseUrl/UcC73FwrK3iLTeHuS_fvQtMwCp50KnMa2JL7W0Q5n-wU.woff2"},
    @{weight="400"; file="inter-v13-latin-regular.woff2"; url="$baseUrl/UcC73FwrK3iLTeHuS_fvQtMwCp50KnMa1pL7W0Q5nw.woff2"},
    @{weight="500"; file="inter-v13-latin-500.woff2"; url="$baseUrl/UcC73FwrK3iLTeHuS_fvQtMwCp50KnMa2ZL7W0Q5n-wU.woff2"},
    @{weight="600"; file="inter-v13-latin-600.woff2"; url="$baseUrl/UcC73FwrK3iLTeHuS_fvQtMwCp50KnMa25L7W0Q5n-wU.woff2"},
    @{weight="700"; file="inter-v13-latin-700.woff2"; url="$baseUrl/UcC73FwrK3iLTeHuS_fvQtMwCp50KnMa0pL7W0Q5n-wU.woff2"},
    @{weight="800"; file="inter-v13-latin-800.woff2"; url="$baseUrl/UcC73FwrK3iLTeHuS_fvQtMwCp50KnMa0JL7W0Q5n-wU.woff2"}
)

foreach ($font in $fonts) {
    $outFile = Join-Path $fontDir $font.file
    Write-Host "  Downloading Inter $($font.weight)..." -ForegroundColor Cyan
    
    try {
        Invoke-WebRequest -Uri $font.url -OutFile $outFile -ErrorAction Stop
        Write-Host "    Success: $($font.file)" -ForegroundColor Green
    } catch {
        Write-Host "    Failed: $($font.file)" -ForegroundColor Red
    }
}

Write-Host ""
Write-Host "Font download complete!" -ForegroundColor Green
Write-Host "Fonts location: $fontDir" -ForegroundColor Yellow

$fontDir = "public/fonts"
$baseUrl = "https://fonts.gstatic.com/s/inter/v13"

# Font files to download
$fonts = @(
    @{weight="300"; file="inter-v13-latin-300.woff2"; url="$baseUrl/UcC73FwrK3iLTeHuS_fvQtMwCp50KnMa2JL7W0Q5n-wU.woff2"},
    @{weight="400"; file="inter-v13-latin-regular.woff2"; url="$baseUrl/UcC73FwrK3iLTeHuS_fvQtMwCp50KnMa1pL7W0Q5nw.woff2"},
    @{weight="500"; file="inter-v13-latin-500.woff2"; url="$baseUrl/UcC73FwrK3iLTeHuS_fvQtMwCp50KnMa2ZL7W0Q5n-wU.woff2"},
    @{weight="600"; file="inter-v13-latin-600.woff2"; url="$baseUrl/UcC73FwrK3iLTeHuS_fvQtMwCp50KnMa25L7W0Q5n-wU.woff2"},
    @{weight="700"; file="inter-v13-latin-700.woff2"; url="$baseUrl/UcC73FwrK3iLTeHuS_fvQtMwCp50KnMa0pL7W0Q5n-wU.woff2"},
    @{weight="800"; file="inter-v13-latin-800.woff2"; url="$baseUrl/UcC73FwrK3iLTeHuS_fvQtMwCp50KnMa0JL7W0Q5n-wU.woff2"}
)

foreach ($font in $fonts) {
    $outFile = Join-Path $fontDir $font.file
    Write-Host "  Downloading Inter $($font.weight)..." -ForegroundColor Cyan
    
    try {
        Invoke-WebRequest -Uri $font.url -OutFile $outFile -ErrorAction Stop
        Write-Host "    Success: $($font.file)" -ForegroundColor Green
    } catch {
        Write-Host "    Failed: $($font.file)" -ForegroundColor Red
    }
}

Write-Host ""
Write-Host "Font download complete!" -ForegroundColor Green
Write-Host "Fonts location: $fontDir" -ForegroundColor Yellow

