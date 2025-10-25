# MonsterMunchers Backup Script
# Creates a timestamped ZIP backup of your project

$projectPath = "C:\Users\marci\Desktop\MonsterMunchers"
$backupPath = "C:\Users\marci\Desktop\MonsterMunchers_Backups"
$timestamp = Get-Date -Format "yyyy-MM-dd_HH-mm-ss"
$backupName = "MonsterMunchers_Backup_{0}.zip" -f $timestamp

# * Create backup directory if it doesn't exist
if (-not (Test-Path $backupPath)) {
    New-Item -ItemType Directory -Path $backupPath | Out-Null
    Write-Host "[OK] Created backup directory: $backupPath" -ForegroundColor Green
}

Write-Host "[Backup] Creating backup..." -ForegroundColor Cyan

# * Exclude node_modules and build folders to save space
$excludePaths = @(
    "node_modules",
    "build",
    "dist",
    ".next",
    "*.log",
    "*.db-shm",
    "*.db-wal"
)

# * Create temporary folder for filtering
$tempPath = Join-Path $env:TEMP "MonsterMunchers_Temp_Backup"
if (Test-Path $tempPath) {
    Remove-Item -Recurse -Force $tempPath
}

Write-Host "[Copy] Copying files (excluding node_modules, build folders)..." -ForegroundColor Yellow

# * Copy project excluding unwanted files
robocopy $projectPath $tempPath /E /XD node_modules build dist .next /XF *.log *.db-shm *.db-wal /NFL /NDL /NJH /NJS | Out-Null

# * Create ZIP archive
$zipPath = Join-Path $backupPath $backupName
Compress-Archive -Path "$tempPath\*" -DestinationPath $zipPath -CompressionLevel Optimal

# * Cleanup temp folder
Remove-Item -Recurse -Force $tempPath

# * Calculate backup size
$backupSize = [math]::Round((Get-Item $zipPath).Length / 1MB, 2)

Write-Host "[OK] Backup created successfully!" -ForegroundColor Green
Write-Host "[Location] $zipPath" -ForegroundColor Cyan
Write-Host ("[Size] {0} MB" -f $backupSize) -ForegroundColor Cyan

# * Show all backups
Write-Host "`n[All Backups]" -ForegroundColor Magenta
Get-ChildItem -Path $backupPath -Filter "*.zip" | Sort-Object LastWriteTime -Descending | Format-Table Name, @{Label="Size (MB)";Expression={[math]::Round($_.Length / 1MB, 2)}}, LastWriteTime -AutoSize

# * Optional: Delete backups older than 30 days
Write-Host "`n[Cleanup] Cleaning old backups (older than 30 days)..." -ForegroundColor Yellow
$oldBackups = Get-ChildItem -Path $backupPath -Filter "*.zip" | Where-Object { $_.LastWriteTime -lt (Get-Date).AddDays(-30) }
if ($oldBackups) {
    $oldBackups | ForEach-Object {
        Remove-Item $_.FullName -Force
        Write-Host "   Deleted: $($_.Name)" -ForegroundColor DarkGray
    }
} else {
    Write-Host "   No old backups to delete" -ForegroundColor DarkGray
}

Write-Host "`n[Complete] Backup process complete!" -ForegroundColor Green

