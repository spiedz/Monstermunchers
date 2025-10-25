# FileMoon Integration Setup Script (PowerShell)
# This script configures your .env file for FileMoon integration

Write-Host "🎬 MonsterMunchers FileMoon Integration Setup" -ForegroundColor Cyan
Write-Host "==============================================" -ForegroundColor Cyan
Write-Host ""

# Create .env file if it doesn't exist
if (-Not (Test-Path .env)) {
    Write-Host "📝 Creating .env file from template..." -ForegroundColor Yellow
    Copy-Item env.example .env
    Write-Host "✅ .env file created" -ForegroundColor Green
} else {
    Write-Host "✅ .env file already exists" -ForegroundColor Green
}

Write-Host ""
Write-Host "🔧 Configuring FileMoon API..." -ForegroundColor Yellow

# Read existing .env content
$envContent = Get-Content .env -Raw

# Check if FileMoon config already exists
if ($envContent -match "REACT_APP_FILEMOON_API_KEY") {
    Write-Host "⚠️  FileMoon API key already set in .env" -ForegroundColor Yellow
    Write-Host "   Current value will be preserved" -ForegroundColor Yellow
} else {
    # Append FileMoon configuration
    $filemoonConfig = @"

# ============================================================================
# FileMoon Uploader Integration (Auto-configured)
# ============================================================================
REACT_APP_FILEMOON_API=http://91.98.78.170:3001/api
REACT_APP_FILEMOON_API_KEY=monstermunchers_secret_2025
REACT_APP_PRIORITIZE_SELF_HOSTED=true
REACT_APP_ENABLE_ADMIN_PANEL=true
"@
    
    Add-Content .env $filemoonConfig
    Write-Host "✅ FileMoon configuration added to .env" -ForegroundColor Green
}

Write-Host ""
Write-Host "📋 Current FileMoon Configuration:" -ForegroundColor Cyan
Write-Host "-----------------------------------" -ForegroundColor Cyan
Get-Content .env | Select-String "FILEMOON" | Where-Object { $_ -notmatch "^#" } | ForEach-Object {
    Write-Host $_ -ForegroundColor White
}
Write-Host ""

# Test FileMoon API connection
Write-Host "🔍 Testing FileMoon API connection..." -ForegroundColor Yellow
try {
    $response = Invoke-WebRequest -Uri "http://91.98.78.170:3001/health" -UseBasicParsing -TimeoutSec 5 -ErrorAction Stop
    if ($response.StatusCode -eq 200) {
        Write-Host "✅ FileMoon API is online and reachable!" -ForegroundColor Green
    } else {
        Write-Host "❌ FileMoon API returned HTTP $($response.StatusCode)" -ForegroundColor Red
    }
} catch {
    Write-Host "❌ Cannot reach FileMoon API" -ForegroundColor Red
    Write-Host "   Make sure the FileMoon uploader is running on 91.98.78.170:3001" -ForegroundColor Yellow
}

Write-Host ""
Write-Host "🎉 Setup Complete!" -ForegroundColor Green
Write-Host ""
Write-Host "Next steps:" -ForegroundColor Cyan
Write-Host "1. npm install (if not done)" -ForegroundColor White
Write-Host "2. npm run build" -ForegroundColor White
Write-Host "3. Deploy to production (./deploy.bat)" -ForegroundColor White
Write-Host ""
Write-Host "📚 Full documentation: FILEMOON_INTEGRATION_GUIDE.md" -ForegroundColor Cyan
Write-Host "📋 Quick reference: FILEMOON_INTEGRATION_SUMMARY.md" -ForegroundColor Cyan
Write-Host ""
Write-Host "Press any key to exit..." -ForegroundColor Gray
$null = $Host.UI.RawUI.ReadKey("NoEcho,IncludeKeyDown")




