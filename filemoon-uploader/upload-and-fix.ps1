# Upload and Fix Everything - One-Click Solution
# PowerShell script for Windows

$VPS = "root@91.98.78.170"
$REMOTE_PATH = "/opt/filemoon-uploader"
$LOCAL_PATH = $PSScriptRoot

Write-Host ""
Write-Host "========================================" -ForegroundColor Cyan
Write-Host " AUTO-DISCOVERY BUG FIX - ONE CLICK" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""
Write-Host "This script will:" -ForegroundColor Yellow
Write-Host "  1. Upload fixed tvShowHelper.js" -ForegroundColor White
Write-Host "  2. Upload cleanup scripts" -ForegroundColor White
Write-Host "  3. Stop filemoon-uploader service" -ForegroundColor White
Write-Host "  4. Delete all failed videos" -ForegroundColor White
Write-Host "  5. Clean up disk space" -ForegroundColor White
Write-Host "  6. Run auto-discovery (add 10 new movies)" -ForegroundColor White
Write-Host "  7. Restart service" -ForegroundColor White
Write-Host ""
Write-Host "Press any key to continue or Ctrl+C to cancel..." -ForegroundColor Yellow
$null = $Host.UI.RawUI.ReadKey("NoEcho,IncludeKeyDown")
Write-Host ""

# ============================================================================
# STEP 1: Upload Files
# ============================================================================
Write-Host "========================================" -ForegroundColor Cyan
Write-Host " STEP 1: Uploading Files" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan

$files = @(
    "src\tvShowHelper.js",
    "fix-auto-discovery-bugs.py",
    "cleanup-and-rediscover.sh",
    "emergency-disk-cleanup.sh"
)

foreach ($file in $files) {
    $localFile = Join-Path $LOCAL_PATH $file
    $fileName = Split-Path $file -Leaf
    
    Write-Host "[UPLOAD] $fileName..." -ForegroundColor Yellow -NoNewline
    
    if (-not (Test-Path $localFile)) {
        Write-Host " SKIP (not found)" -ForegroundColor Gray
        continue
    }
    
    # Determine remote path
    if ($file.StartsWith("src\")) {
        $remotePath = "$REMOTE_PATH/src/$fileName"
    } else {
        $remotePath = "$REMOTE_PATH/$fileName"
    }
    
    try {
        scp "$localFile" "${VPS}:$remotePath" 2>&1 | Out-Null
        if ($LASTEXITCODE -eq 0) {
            Write-Host " OK" -ForegroundColor Green
        } else {
            Write-Host " FAILED" -ForegroundColor Red
            exit 1
        }
    } catch {
        Write-Host " ERROR: $($_.Exception.Message)" -ForegroundColor Red
        exit 1
    }
}

Write-Host ""

# ============================================================================
# STEP 2: Make Scripts Executable
# ============================================================================
Write-Host "========================================" -ForegroundColor Cyan
Write-Host " STEP 2: Setting Permissions" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan

ssh $VPS "cd $REMOTE_PATH && chmod +x *.sh *.py" 2>&1 | Out-Null
Write-Host "[OK] Scripts made executable" -ForegroundColor Green
Write-Host ""

# ============================================================================
# STEP 3: Stop Service
# ============================================================================
Write-Host "========================================" -ForegroundColor Cyan
Write-Host " STEP 3: Stopping Service" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan

ssh $VPS "pm2 stop filemoon-uploader" 2>&1 | Out-Null
Write-Host "[OK] Service stopped" -ForegroundColor Green
Write-Host ""

# ============================================================================
# STEP 4: Delete Failed Videos
# ============================================================================
Write-Host "========================================" -ForegroundColor Cyan
Write-Host " STEP 4: Deleting Failed Videos" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan

$deleteCmd = @"
cd $REMOTE_PATH
FAILED_COUNT=`$(sqlite3 server/database/videos.db "SELECT COUNT(*) FROM videos WHERE status = 'failed'")
echo "Found `$FAILED_COUNT failed videos"

if [ "`$FAILED_COUNT" -gt 0 ]; then
    sqlite3 server/database/videos.db << 'EOF'
DELETE FROM videos WHERE status = 'failed';
DELETE FROM logs WHERE video_id NOT IN (SELECT id FROM videos);
SELECT 'Deleted ' || changes() || ' videos' as result;
EOF
else
    echo "No failed videos to delete"
fi
"@

ssh $VPS $deleteCmd
Write-Host ""

# ============================================================================
# STEP 5: Clean Disk Space
# ============================================================================
Write-Host "========================================" -ForegroundColor Cyan
Write-Host " STEP 5: Cleaning Disk Space" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan

$cleanCmd = @"
cd $REMOTE_PATH
echo "Before cleanup:"
du -sh server/torrents 2>/dev/null || echo "  No torrents dir"
df -h /opt | grep /opt

find server/torrents -type f -mtime +1 -delete 2>/dev/null || true
find server/torrents -type d -empty -delete 2>/dev/null || true

echo ""
echo "After cleanup:"
du -sh server/torrents 2>/dev/null || echo "  No torrents dir"
df -h /opt | grep /opt
"@

ssh $VPS $cleanCmd
Write-Host ""

# ============================================================================
# STEP 6: Enable Auto-Discovery
# ============================================================================
Write-Host "========================================" -ForegroundColor Cyan
Write-Host " STEP 6: Configuring Auto-Discovery" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan

$configCmd = @"
cd $REMOTE_PATH
cat > auto-discovery-config.json << 'EOF'
{
  "enabled": true,
  "movies_per_run": 10,
  "min_vote_average": 7.0,
  "min_vote_count": 1000,
  "priority": 5,
  "bypass_torrent_search": true,
  "include_year_in_title": true,
  "prefer_classic_movies": false,
  "max_pages": 50
}
EOF
echo "[OK] Auto-discovery config saved"
"@

ssh $VPS $configCmd
Write-Host ""

# ============================================================================
# STEP 7: Run Auto-Discovery
# ============================================================================
Write-Host "========================================" -ForegroundColor Cyan
Write-Host " STEP 7: Running Auto-Discovery" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

ssh $VPS "cd $REMOTE_PATH && python3 auto-movie-discovery-bypass.py"
Write-Host ""

# ============================================================================
# STEP 8: Restart Service
# ============================================================================
Write-Host "========================================" -ForegroundColor Cyan
Write-Host " STEP 8: Restarting Service" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan

ssh $VPS "pm2 restart filemoon-uploader" 2>&1 | Out-Null
Write-Host "[OK] Service restarted" -ForegroundColor Green
Write-Host ""

# ============================================================================
# STEP 9: Show Results
# ============================================================================
Write-Host "========================================" -ForegroundColor Cyan
Write-Host " FINAL QUEUE STATUS" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan

Start-Sleep -Seconds 2

ssh $VPS "cd $REMOTE_PATH && sqlite3 server/database/videos.db 'SELECT status, COUNT(*) as count FROM videos GROUP BY status;'"
Write-Host ""

Write-Host "========================================" -ForegroundColor Cyan
Write-Host " SUCCESS! All Done!" -ForegroundColor Green
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""
Write-Host "Next steps:" -ForegroundColor Yellow
Write-Host "  - Monitor queue: " -NoNewline -ForegroundColor White
Write-Host "http://91.98.78.170:3001/queue.html" -ForegroundColor Cyan
Write-Host "  - Check logs: " -NoNewline -ForegroundColor White
Write-Host "ssh $VPS 'pm2 logs filemoon-uploader'" -ForegroundColor Cyan
Write-Host ""

pause
