# Upload Bug Fixes to VPS
# PowerShell script for Windows

$VPS = "root@91.98.78.170"
$REMOTE_PATH = "/opt/filemoon-uploader"
$LOCAL_PATH = $PSScriptRoot

Write-Host "========================================" -ForegroundColor Cyan
Write-Host " Uploading Bug Fixes to VPS" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

# Check if we're in the right directory
if (-not (Test-Path "$LOCAL_PATH\src\tvShowHelper.js")) {
    Write-Host "ERROR: Cannot find src\tvShowHelper.js" -ForegroundColor Red
    Write-Host "Make sure you're running this from the filemoon-uploader directory" -ForegroundColor Yellow
    pause
    exit 1
}

# Files to upload
$files = @(
    @{Local="src\tvShowHelper.js"; Remote="$REMOTE_PATH/src/tvShowHelper.js"; Name="tvShowHelper.js fix"},
    @{Local="fix-auto-discovery-bugs.py"; Remote="$REMOTE_PATH/fix-auto-discovery-bugs.py"; Name="fix-auto-discovery-bugs.py"},
    @{Local="remove-all-failed-and-restart.py"; Remote="$REMOTE_PATH/remove-all-failed-and-restart.py"; Name="remove-all-failed-and-restart.py"},
    @{Local="cleanup-and-rediscover.sh"; Remote="$REMOTE_PATH/cleanup-and-rediscover.sh"; Name="cleanup-and-rediscover.sh"},
    @{Local="emergency-disk-cleanup.sh"; Remote="$REMOTE_PATH/emergency-disk-cleanup.sh"; Name="emergency-disk-cleanup.sh"}
)

$uploadCount = 0
$totalFiles = $files.Count

foreach ($file in $files) {
    $uploadCount++
    Write-Host "[$uploadCount/$totalFiles] Uploading $($file.Name)..." -ForegroundColor Yellow
    
    $localFile = Join-Path $LOCAL_PATH $file.Local
    
    if (-not (Test-Path $localFile)) {
        Write-Host "  WARNING: File not found: $localFile" -ForegroundColor Red
        continue
    }
    
    # Use scp to upload
    $scpCmd = "scp `"$localFile`" `"${VPS}:$($file.Remote)`""
    Write-Host "  Executing: $scpCmd" -ForegroundColor Gray
    
    try {
        $result = Invoke-Expression $scpCmd 2>&1
        if ($LASTEXITCODE -eq 0) {
            Write-Host "  SUCCESS!" -ForegroundColor Green
        } else {
            Write-Host "  ERROR: Upload failed (exit code: $LASTEXITCODE)" -ForegroundColor Red
            Write-Host "  Output: $result" -ForegroundColor Gray
        }
    } catch {
        Write-Host "  ERROR: $($_.Exception.Message)" -ForegroundColor Red
    }
}

Write-Host ""
Write-Host "========================================" -ForegroundColor Cyan
Write-Host " Making scripts executable..." -ForegroundColor Yellow
Write-Host "========================================" -ForegroundColor Cyan

try {
    ssh $VPS "cd $REMOTE_PATH && chmod +x *.sh && chmod +x *.py && ls -lh *.sh *.py | grep -E 'cleanup|emergency|fix|remove'"
    Write-Host "SUCCESS!" -ForegroundColor Green
} catch {
    Write-Host "ERROR: Could not set permissions" -ForegroundColor Red
    Write-Host $_.Exception.Message -ForegroundColor Gray
}

Write-Host ""
Write-Host "========================================" -ForegroundColor Cyan
Write-Host " Upload Complete!" -ForegroundColor Green
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""
Write-Host "Next steps:" -ForegroundColor Yellow
Write-Host "  1. Run: " -NoNewline -ForegroundColor White
Write-Host "ssh $VPS" -ForegroundColor Cyan
Write-Host "  2. Run: " -NoNewline -ForegroundColor White
Write-Host "cd $REMOTE_PATH" -ForegroundColor Cyan
Write-Host "  3. Run: " -NoNewline -ForegroundColor White
Write-Host "./cleanup-and-rediscover.sh" -ForegroundColor Cyan
Write-Host ""
Write-Host "Or run everything in one command:" -ForegroundColor Yellow
Write-Host "  ssh $VPS 'cd $REMOTE_PATH && ./cleanup-and-rediscover.sh'" -ForegroundColor Cyan
Write-Host ""

pause
