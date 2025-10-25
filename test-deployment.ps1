# Test MonsterMunchers Deployment
Write-Host "`n🧪 Testing MonsterMunchers Deployment`n" -ForegroundColor Cyan

# Test 1: FileMoon API
Write-Host "1️⃣  Testing FileMoon API..." -ForegroundColor Yellow
try {
    $api = Invoke-RestMethod -Uri "https://api.monstermunchers.xyz/api/public/movies"
    Write-Host "   ✅ API responding: $($api.total) movies available" -ForegroundColor Green
} catch {
    Write-Host "   ❌ API failed: $_" -ForegroundColor Red
}

# Test 2: Streaming Site
Write-Host "`n2️⃣  Testing Streaming Site..." -ForegroundColor Yellow
try {
    $site = Invoke-WebRequest -Uri "https://monstermunchers.club" -UseBasicParsing
    Write-Host "   ✅ Site responding: $($site.StatusCode)" -ForegroundColor Green
} catch {
    Write-Host "   ❌ Site failed: $_" -ForegroundColor Red
}

# Test 3: Sample Movies
Write-Host "`n3️⃣  Testing Sample Movies..." -ForegroundColor Yellow
$testMovies = @(
    @{id=238; title="The Godfather"},
    @{id=240; title="The Godfather Part II"},
    @{id=278; title="The Shawshank Redemption"}
)

foreach ($movie in $testMovies) {
    try {
        $result = Invoke-RestMethod -Uri "https://api.monstermunchers.xyz/api/public/video/$($movie.id)"
        if ($result.embed_url) {
            Write-Host "   ✅ $($movie.title): Available" -ForegroundColor Green
        } else {
            Write-Host "   ⚠️  $($movie.title): Not uploaded yet" -ForegroundColor Yellow
        }
    } catch {
        Write-Host "   ⚠️  $($movie.title): Not in database" -ForegroundColor Yellow
    }
}

# Test 4: Server Status
Write-Host "`n4️⃣  Testing Server Status..." -ForegroundColor Yellow
Write-Host "   📡 Checking FileMoon server..."
try {
    ssh root@91.98.78.170 "pm2 list | grep filemoon"
    Write-Host "   ✅ FileMoon server running" -ForegroundColor Green
} catch {
    Write-Host "   ❌ Cannot connect to FileMoon server" -ForegroundColor Red
}

Write-Host "`n   📡 Checking Streaming server..."
try {
    ssh root@46.62.199.210 "systemctl is-active nginx"
    Write-Host "   ✅ Nginx running" -ForegroundColor Green
} catch {
    Write-Host "   ❌ Cannot connect to streaming server" -ForegroundColor Red
}

# Summary
Write-Host "`n" -NoNewline
Write-Host "═══════════════════════════════════════" -ForegroundColor Gray
Write-Host "🎉 Deployment Test Complete!" -ForegroundColor Green
Write-Host "═══════════════════════════════════════" -ForegroundColor Gray
Write-Host ""
Write-Host "📋 Next Steps:" -ForegroundColor Cyan
Write-Host "   1. Visit: https://monstermunchers.club" -ForegroundColor White
Write-Host "   2. Clear cache (F12 → Console):" -ForegroundColor White
Write-Host "      navigator.serviceWorker.getRegistrations().then(r => r.forEach(reg => reg.unregister()));" -ForegroundColor Gray
Write-Host "      caches.keys().then(n => n.forEach(name => caches.delete(name)));" -ForegroundColor Gray
Write-Host "      location.reload(true);" -ForegroundColor Gray
Write-Host "   3. Search for The Godfather" -ForegroundColor White
Write-Host "   4. Look for Premium HD badge!" -ForegroundColor White
Write-Host ""

