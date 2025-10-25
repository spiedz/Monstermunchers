# Deploy PHP API Backend for FileMoon Integration
# This script uploads ONLY the video-source.php file to your VPS

$VPS_HOST = "91.98.78.170"
$VPS_USER = "root"
$VPS_PATH = "/var/www/monstermunchers/public/api"
$LOCAL_FILE = "public/api/video-source.php"

Write-Host "🚀 Deploying FileMoon PHP API Backend..." -ForegroundColor Cyan
Write-Host ""

# Check if file exists locally
if (-Not (Test-Path $LOCAL_FILE)) {
    Write-Host "❌ Error: $LOCAL_FILE not found!" -ForegroundColor Red
    Write-Host "   Make sure you're in the streaming-app directory" -ForegroundColor Yellow
    exit 1
}

Write-Host "✅ Found $LOCAL_FILE" -ForegroundColor Green
Write-Host ""

# Upload file using SCP
Write-Host "📤 Uploading to ${VPS_USER}@${VPS_HOST}:${VPS_PATH}..." -ForegroundColor Yellow

try {
    # Upload file
    scp $LOCAL_FILE "${VPS_USER}@${VPS_HOST}:${VPS_PATH}/video-source.php"
    
    if ($LASTEXITCODE -eq 0) {
        Write-Host "✅ File uploaded successfully!" -ForegroundColor Green
        
        # Fix permissions via SSH
        Write-Host ""
        Write-Host "🔧 Setting permissions..." -ForegroundColor Yellow
        ssh "${VPS_USER}@${VPS_HOST}" "chmod 644 ${VPS_PATH}/video-source.php && chown www-data:www-data ${VPS_PATH}/video-source.php"
        
        if ($LASTEXITCODE -eq 0) {
            Write-Host "✅ Permissions set!" -ForegroundColor Green
            
            # Test the endpoint
            Write-Host ""
            Write-Host "🧪 Testing API endpoint..." -ForegroundColor Yellow
            $testUrl = "https://monstermunchers.club/api/video-source.php?tmdb_id=603&type=movie"
            
            try {
                $response = Invoke-WebRequest -Uri $testUrl -UseBasicParsing -TimeoutSec 10
                
                if ($response.StatusCode -eq 200) {
                    Write-Host "✅ API endpoint is working!" -ForegroundColor Green
                    Write-Host ""
                    Write-Host "Response:" -ForegroundColor Cyan
                    Write-Host $response.Content
                } else {
                    Write-Host "⚠️  API returned HTTP $($response.StatusCode)" -ForegroundColor Yellow
                }
            } catch {
                Write-Host "⚠️  Could not test endpoint (this is OK if FileMoon is offline)" -ForegroundColor Yellow
                Write-Host "   Error: $($_.Exception.Message)" -ForegroundColor Gray
            }
            
            Write-Host ""
            Write-Host "🎉 Deployment Complete!" -ForegroundColor Green
            Write-Host ""
            Write-Host "Next steps:" -ForegroundColor Cyan
            Write-Host "1. Ensure FileMoon uploader is running on 91.98.78.170:3001" -ForegroundColor White
            Write-Host "2. Add movies to FileMoon queue" -ForegroundColor White
            Write-Host "3. Visit movie page on MonsterMunchers" -ForegroundColor White
            Write-Host "4. Look for 👑 PREMIUM HD badge!" -ForegroundColor White
            
        } else {
            Write-Host "⚠️  Warning: Could not set permissions" -ForegroundColor Yellow
            Write-Host "   File uploaded but you may need to set permissions manually" -ForegroundColor Gray
        }
    } else {
        Write-Host "❌ Upload failed!" -ForegroundColor Red
        Write-Host "   Check your SSH connection to $VPS_HOST" -ForegroundColor Yellow
    }
} catch {
    Write-Host "❌ Deployment failed: $($_.Exception.Message)" -ForegroundColor Red
}

Write-Host ""
Write-Host "Press any key to exit..." -ForegroundColor Gray
$null = $Host.UI.RawUI.ReadKey("NoEcho,IncludeKeyDown")




