# * Simple SSH Diagnostic Script
Write-Host "🔍 SSH Connection Diagnostic" -ForegroundColor Green
Write-Host ""

# * Test basic connectivity
Write-Host "🌐 Testing connectivity to 91.98.78.170..." -ForegroundColor Yellow
$ping = Test-NetConnection -ComputerName 91.98.78.170 -Port 22 -InformationLevel Quiet
if ($ping) {
    Write-Host "✅ Server is reachable on port 22" -ForegroundColor Green
} else {
    Write-Host "❌ Server is not reachable on port 22" -ForegroundColor Red
    exit 1
}

Write-Host ""
Write-Host "🔌 Testing different SSH connection methods..." -ForegroundColor Yellow

# * Method 1: Try with verbose output
Write-Host "📋 Method 1: SSH with verbose output" -ForegroundColor Cyan
try {
    ssh -v root@91.98.78.170 "echo test" 2>&1 | Select-Object -First 10
} catch {
    Write-Host "❌ Verbose SSH failed: $($_.Exception.Message)" -ForegroundColor Red
}

Write-Host ""
Write-Host "💡 Possible causes of 'Connection reset':" -ForegroundColor Green
Write-Host "1. SSH service on server is not running" -ForegroundColor White
Write-Host "2. Server is overloaded or crashed" -ForegroundColor White
Write-Host "3. Firewall blocking SSH connections" -ForegroundColor White
Write-Host "4. SSH daemon configuration issues" -ForegroundColor White
Write-Host "5. Server ran out of resources during cleanup" -ForegroundColor White

Write-Host ""
Write-Host "🔧 Immediate actions you can try:" -ForegroundColor Green
Write-Host "1. Wait 5-10 minutes and try again" -ForegroundColor White
Write-Host "2. Contact your hosting provider" -ForegroundColor White
Write-Host "3. Check if you have console access to restart the server" -ForegroundColor White
Write-Host "4. Try connecting from a different network/computer" -ForegroundColor White




