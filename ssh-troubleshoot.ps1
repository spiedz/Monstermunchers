# * SSH Connection Troubleshooting Script
# * Diagnoses and fixes SSH connection issues

param(
    [string]$ServerIP = "91.98.78.170",
    [string]$Username = "root"
)

Write-Host "🔍 SSH Connection Troubleshooting" -ForegroundColor Green
Write-Host "Server: $Username@$ServerIP" -ForegroundColor Cyan
Write-Host "Date: $(Get-Date)" -ForegroundColor Cyan
Write-Host ""

# * Test 1: Basic connectivity
Write-Host "🌐 Test 1: Testing basic connectivity..." -ForegroundColor Yellow
try {
    $pingResult = Test-NetConnection -ComputerName $ServerIP -Port 22 -InformationLevel Quiet
    if ($pingResult) {
        Write-Host "✅ Port 22 is reachable" -ForegroundColor Green
    } else {
        Write-Host "❌ Port 22 is not reachable" -ForegroundColor Red
        Write-Host "💡 Server might be down or firewall blocking port 22" -ForegroundColor Yellow
    }
} catch {
    Write-Host "❌ Connectivity test failed: $($_.Exception.Message)" -ForegroundColor Red
}

Write-Host ""

# * Test 2: Check SSH client configuration
Write-Host "🔧 Test 2: Checking SSH client configuration..." -ForegroundColor Yellow

$sshConfigPath = "$env:USERPROFILE\.ssh\config"
if (Test-Path $sshConfigPath) {
    Write-Host "📁 SSH config file found: $sshConfigPath" -ForegroundColor Cyan
    $sshConfig = Get-Content $sshConfigPath
    Write-Host "📋 SSH Config contents:" -ForegroundColor White
    $sshConfig | ForEach-Object { Write-Host "   $_" -ForegroundColor Gray }
} else {
    Write-Host "📁 No SSH config file found at: $sshConfigPath" -ForegroundColor Yellow
}

Write-Host ""

# * Test 3: Check known_hosts
Write-Host "🔑 Test 3: Checking known_hosts..." -ForegroundColor Yellow
$knownHostsPath = "$env:USERPROFILE\.ssh\known_hosts"
if (Test-Path $knownHostsPath) {
    $knownHosts = Get-Content $knownHostsPath | Where-Object { $_ -like "*$ServerIP*" }
    if ($knownHosts) {
        Write-Host "✅ Server found in known_hosts:" -ForegroundColor Green
        $knownHosts | ForEach-Object { Write-Host "   $_" -ForegroundColor Gray }
    } else {
        Write-Host "❌ Server not found in known_hosts" -ForegroundColor Red
        Write-Host "💡 This might be causing connection issues" -ForegroundColor Yellow
    }
} else {
    Write-Host "📁 No known_hosts file found" -ForegroundColor Yellow
}

Write-Host ""

# * Test 4: Try different SSH connection methods
Write-Host "🔌 Test 4: Trying different SSH connection methods..." -ForegroundColor Yellow

# * Method 1: Basic SSH
Write-Host "🔍 Method 1: Basic SSH connection..." -ForegroundColor Cyan
try {
    $sshResult = ssh -o ConnectTimeout=10 -o StrictHostKeyChecking=no $Username@$ServerIP "echo 'SSH connection successful'" 2>&1
    if ($LASTEXITCODE -eq 0) {
        Write-Host "✅ Basic SSH connection successful" -ForegroundColor Green
    } else {
        Write-Host "❌ Basic SSH connection failed: $sshResult" -ForegroundColor Red
    }
} catch {
    Write-Host "❌ Basic SSH connection failed: $($_.Exception.Message)" -ForegroundColor Red
}

# * Method 2: SSH with verbose output
Write-Host "🔍 Method 2: SSH with verbose output..." -ForegroundColor Cyan
try {
    $sshVerbose = ssh -v -o ConnectTimeout=10 $Username@$ServerIP "echo 'SSH verbose test'" 2>&1
    Write-Host "📋 SSH verbose output:" -ForegroundColor White
    $sshVerbose | ForEach-Object { Write-Host "   $_" -ForegroundColor Gray }
} catch {
    Write-Host "❌ SSH verbose connection failed: $($_.Exception.Message)" -ForegroundColor Red
}

Write-Host ""

# * Test 5: Check for alternative SSH keys
Write-Host "🔑 Test 5: Checking for SSH keys..." -ForegroundColor Yellow
$sshKeysPath = "$env:USERPROFILE\.ssh"
if (Test-Path $sshKeysPath) {
    $sshKeys = Get-ChildItem $sshKeysPath -Name "id_*" -File
    if ($sshKeys) {
        Write-Host "🔑 SSH keys found:" -ForegroundColor Green
        $sshKeys | ForEach-Object { Write-Host "   $_" -ForegroundColor Gray }
    } else {
        Write-Host "❌ No SSH keys found in $sshKeysPath" -ForegroundColor Red
        Write-Host "💡 You might need to generate SSH keys or use password authentication" -ForegroundColor Yellow
    }
} else {
    Write-Host "📁 No .ssh directory found" -ForegroundColor Yellow
}

Write-Host ""

# * Suggested solutions
Write-Host "💡 Suggested Solutions:" -ForegroundColor Green
Write-Host "1. Try removing the server from known_hosts:" -ForegroundColor White
Write-Host "   ssh-keygen -R $ServerIP" -ForegroundColor Gray
Write-Host ""
Write-Host "2. Try connecting with password authentication:" -ForegroundColor White
Write-Host "   ssh -o PreferredAuthentications=password $Username@$ServerIP" -ForegroundColor Gray
Write-Host ""
Write-Host "3. Try connecting with specific SSH key:" -ForegroundColor White
Write-Host "   ssh -i ~/.ssh/id_rsa $Username@$ServerIP" -ForegroundColor Gray
Write-Host ""
Write-Host "4. Check if the server is running SSH service:" -ForegroundColor White
Write-Host "   The server might need to be restarted or SSH service restarted" -ForegroundColor Gray
Write-Host ""
Write-Host "5. Try connecting from a different network:" -ForegroundColor White
Write-Host "   Your ISP or network might be blocking the connection" -ForegroundColor Gray

Write-Host ""
Write-Host "🔧 Quick Fix Commands:" -ForegroundColor Green
Write-Host "ssh-keygen -R $ServerIP" -ForegroundColor Cyan
Write-Host "ssh -o StrictHostKeyChecking=no $Username@$ServerIP" -ForegroundColor Cyan




