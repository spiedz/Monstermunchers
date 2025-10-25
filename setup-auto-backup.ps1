# Setup Automated Daily Backups using Windows Task Scheduler
# Run this script ONCE to set up automatic daily backups

$scriptPath = "C:\Users\marci\Desktop\MonsterMunchers\create-backup.ps1"
$taskName = "MonsterMunchers_Daily_Backup"

Write-Host "🔧 Setting up automated daily backup..." -ForegroundColor Cyan

# * Check if task already exists
$existingTask = Get-ScheduledTask -TaskName $taskName -ErrorAction SilentlyContinue

if ($existingTask) {
    Write-Host "⚠️  Task already exists. Updating..." -ForegroundColor Yellow
    Unregister-ScheduledTask -TaskName $taskName -Confirm:$false
}

# * Create action (run the backup script)
$action = New-ScheduledTaskAction -Execute "PowerShell.exe" -Argument "-NoProfile -ExecutionPolicy Bypass -File `"$scriptPath`""

# * Create trigger (daily at 2 AM)
$trigger = New-ScheduledTaskTrigger -Daily -At 2:00AM

# * Create settings
$settings = New-ScheduledTaskSettingsSet -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries -StartWhenAvailable

# * Register the task
Register-ScheduledTask -TaskName $taskName -Action $action -Trigger $trigger -Settings $settings -Description "Automated daily backup of MonsterMunchers project" -RunLevel Highest

Write-Host "✅ Automated backup task created!" -ForegroundColor Green
Write-Host "📅 Backups will run daily at 2:00 AM" -ForegroundColor Cyan
Write-Host "📍 Task Name: $taskName" -ForegroundColor Cyan
Write-Host "`n💡 To manage the task:" -ForegroundColor Yellow
Write-Host "   - Open Task Scheduler (taskschd.msc)" -ForegroundColor Gray
Write-Host "   - Find: $taskName" -ForegroundColor Gray
Write-Host "`n🧪 To test the backup now, run:" -ForegroundColor Yellow
Write-Host "   .\create-backup.ps1" -ForegroundColor Cyan






















