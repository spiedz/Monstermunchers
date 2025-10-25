# Setup SSH Key Authentication (No more passwords!)
param(
    [Parameter(Mandatory=$true)]
    [string]$ServerIP
)

$sshDir = "$env:USERPROFILE\.ssh"
$keyPath = "$sshDir\id_rsa"

Write-Host "========================================" -ForegroundColor Cyan
Write-Host "  SSH Key Setup" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

# Create .ssh directory if not exists
if (!(Test-Path $sshDir)) {
    Write-Host "Creating .ssh directory..." -ForegroundColor Yellow
    New-Item -ItemType Directory -Path $sshDir -Force | Out-Null
}

# Check if key already exists
if (Test-Path $keyPath) {
    Write-Host "SSH key already exists: $keyPath" -ForegroundColor Green
    Write-Host ""
} else {
    Write-Host "Generating new SSH key..." -ForegroundColor Yellow
    ssh-keygen -t rsa -b 4096 -f $keyPath -N '""'
    Write-Host "SSH key created!" -ForegroundColor Green
    Write-Host ""
}

# Copy key to server
Write-Host "Copying SSH key to server..." -ForegroundColor Cyan
Write-Host "(You'll need to enter password ONE LAST TIME)" -ForegroundColor Yellow
Write-Host ""

# Get public key content
$publicKey = Get-Content "$keyPath.pub"

# Copy to server
$commands = "mkdir -p ~/.ssh && chmod 700 ~/.ssh && echo '$publicKey' >> ~/.ssh/authorized_keys && chmod 600 ~/.ssh/authorized_keys && echo '✅ SSH key added successfully!'"
ssh root@$ServerIP $commands

Write-Host ""
Write-Host "========================================" -ForegroundColor Green
Write-Host "  SSH Key Setup Complete!" -ForegroundColor Green
Write-Host "========================================" -ForegroundColor Green
Write-Host ""
Write-Host "You can now SSH without password:" -ForegroundColor White
Write-Host "  ssh root@$ServerIP" -ForegroundColor Cyan
Write-Host ""
Write-Host "Test it:" -ForegroundColor Yellow
Write-Host "  ssh root@$ServerIP 'echo SSH works without password!'" -ForegroundColor Cyan
Write-Host ""


