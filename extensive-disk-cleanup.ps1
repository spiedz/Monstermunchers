# * Extensive Disk Cleanup Script
# * This script performs comprehensive disk cleanup including torrents

param(
    [switch]$DryRun = $false,
    [switch]$Force = $false
)

$ErrorActionPreference = "Continue"

Write-Host "🧹 Starting Extensive Disk Cleanup..." -ForegroundColor Green
Write-Host "Mode: $(if ($DryRun) { 'DRY RUN' } else { 'LIVE CLEANUP' })" -ForegroundColor Cyan
Write-Host ""

# * Function to safely remove files/directories
function Remove-Safely {
    param(
        [string]$Path,
        [string]$Description,
        [switch]$Recursive = $false
    )
    
    if (Test-Path $Path) {
        try {
            if ($Recursive) {
                $size = (Get-ChildItem $Path -Recurse -ErrorAction SilentlyContinue | Measure-Object -Property Length -Sum).Sum
                $sizeGB = [math]::Round($size / 1GB, 2)
                Write-Host "📁 Found: $Description - $sizeGB GB" -ForegroundColor Yellow
                
                if ($DryRun) {
                    Write-Host "   [DRY RUN] Would remove: $Path" -ForegroundColor Cyan
                } else {
                    Remove-Item $Path -Recurse -Force
                    Write-Host "   ✅ Removed: $Path" -ForegroundColor Green
                    return $sizeGB
                }
            } else {
                $size = (Get-Item $Path -ErrorAction SilentlyContinue).Length
                $sizeGB = [math]::Round($size / 1GB, 2)
                Write-Host "📄 Found: $Description - $sizeGB GB" -ForegroundColor Yellow
                
                if ($DryRun) {
                    Write-Host "   [DRY RUN] Would remove: $Path" -ForegroundColor Cyan
                } else {
                    Remove-Item $Path -Force
                    Write-Host "   ✅ Removed: $Path" -ForegroundColor Green
                    return $sizeGB
                }
            }
        } catch {
            Write-Host "   ❌ Error removing $Path : $($_.Exception.Message)" -ForegroundColor Red
        }
    }
    return 0
}

$totalFreed = 0

Write-Host "🔍 Step 1: Finding and removing torrents..." -ForegroundColor Cyan

# * Common torrent file locations
$torrentLocations = @(
    "$env:USERPROFILE\Downloads\*.torrent",
    "$env:USERPROFILE\Documents\*.torrent",
    "$env:USERPROFILE\Desktop\*.torrent",
    "C:\Users\Public\Downloads\*.torrent",
    "$env:USERPROFILE\AppData\Local\Temp\*.torrent"
)

foreach ($location in $torrentLocations) {
    Get-ChildItem $location -ErrorAction SilentlyContinue | ForEach-Object {
        $totalFreed += Remove-Safely $_.FullName "Torrent file: $($_.Name)"
    }
}

# * Find torrent download directories
$commonTorrentDirs = @(
    "$env:USERPROFILE\Downloads\Torrents",
    "$env:USERPROFILE\Downloads\torrents",
    "D:\Torrents",
    "D:\Downloads",
    "E:\Torrents",
    "E:\Downloads"
)

foreach ($dir in $commonTorrentDirs) {
    $totalFreed += Remove-Safely $dir "Torrent directory: $dir" -Recursive
}

Write-Host ""
Write-Host "🗑️ Step 2: Cleaning temporary files..." -ForegroundColor Cyan

# * Windows temp files
$tempPaths = @(
    "$env:TEMP",
    "$env:WINDIR\Temp",
    "$env:WINDIR\Prefetch",
    "$env:LOCALAPPDATA\Temp",
    "$env:USERPROFILE\AppData\Local\Microsoft\Windows\INetCache",
    "$env:USERPROFILE\AppData\Local\Microsoft\Windows\WebCache",
    "$env:USERPROFILE\AppData\Roaming\Microsoft\Windows\Recent"
)

foreach ($tempPath in $tempPaths) {
    $totalFreed += Remove-Safely $tempPath "Temp directory: $tempPath" -Recursive
}

Write-Host ""
Write-Host "📦 Step 3: Cleaning node_modules..." -ForegroundColor Cyan

# * Find and remove node_modules
Get-ChildItem -Path "C:\" -Name "node_modules" -Recurse -Directory -ErrorAction SilentlyContinue | ForEach-Object {
    $fullPath = "C:\$($_.FullName)"
    $totalFreed += Remove-Safely $fullPath "node_modules: $fullPath" -Recursive
}

Write-Host ""
Write-Host "🗂️ Step 4: Cleaning log files..." -ForegroundColor Cyan

# * Remove log files
$logPaths = @(
    "$env:WINDIR\Logs",
    "$env:WINDIR\Panther",
    "$env:PROGRAMDATA\Microsoft\Windows\WER"
)

foreach ($logPath in $logPaths) {
    Get-ChildItem $logPath -Recurse -Include "*.log", "*.dmp", "*.tmp" -ErrorAction SilentlyContinue | ForEach-Object {
        $totalFreed += Remove-Safely $_.FullName "Log file: $($_.Name)"
    }
}

Write-Host ""
Write-Host "💾 Step 5: Cleaning browser caches..." -ForegroundColor Cyan

# * Browser caches
$browserPaths = @(
    "$env:LOCALAPPDATA\Google\Chrome\User Data\Default\Cache",
    "$env:LOCALAPPDATA\Microsoft\Edge\User Data\Default\Cache",
    "$env:APPDATA\Mozilla\Firefox\Profiles\*\cache2"
)

foreach ($browserPath in $browserPaths) {
    $totalFreed += Remove-Safely $browserPath "Browser cache: $browserPath" -Recursive
}

Write-Host ""
Write-Host "🎬 Step 6: Finding large media files..." -ForegroundColor Cyan

# * Find large files that might be torrent downloads
$largeFiles = Get-ChildItem -Path "C:\" -Recurse -File -ErrorAction SilentlyContinue | 
    Where-Object { $_.Length -gt 1GB } | 
    Sort-Object Length -Descending | 
    Select-Object -First 20

if ($largeFiles) {
    Write-Host "📊 Largest files found:" -ForegroundColor Yellow
    foreach ($file in $largeFiles) {
        $sizeGB = [math]::Round($file.Length / 1GB, 2)
        Write-Host "   $($file.FullName) - $sizeGB GB" -ForegroundColor White
    }
}

Write-Host ""
Write-Host "🧹 Step 7: Running Windows Disk Cleanup..." -ForegroundColor Cyan

if (-not $DryRun) {
    try {
        # * Run cleanmgr
        Start-Process "cleanmgr" -ArgumentList "/sagerun:1" -Wait -WindowStyle Hidden
        Write-Host "✅ Windows Disk Cleanup completed" -ForegroundColor Green
    } catch {
        Write-Host "❌ Windows Disk Cleanup failed: $($_.Exception.Message)" -ForegroundColor Red
    }
}

Write-Host ""
Write-Host "📊 Cleanup Summary:" -ForegroundColor Green
Write-Host "Total space freed: $([math]::Round($totalFreed, 2)) GB" -ForegroundColor Cyan

# * Check disk space after cleanup
$diskAfter = Get-WmiObject -Class Win32_LogicalDisk | Where-Object { $_.DeviceID -eq "C:" }
$freeSpaceAfter = [math]::Round($diskAfter.FreeSpace / 1GB, 2)
$percentFreeAfter = [math]::Round(($diskAfter.FreeSpace / $diskAfter.Size) * 100, 2)

Write-Host "C: Drive after cleanup:" -ForegroundColor Cyan
Write-Host "  Free Space: $freeSpaceAfter GB ($percentFreeAfter%)" -ForegroundColor White

if ($DryRun) {
    Write-Host ""
    Write-Host "💡 This was a DRY RUN. Run without -DryRun to actually perform cleanup." -ForegroundColor Yellow
}




