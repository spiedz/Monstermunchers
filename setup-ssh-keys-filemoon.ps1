#!/usr/bin/env pwsh
# Setup SSH Keys for FileMoon Server (91.98.78.170)

Write-Host "🔐 SSH Key Setup for FileMoon Server" -ForegroundColor Cyan
Write-Host "═══════════════════════════════════════════" -ForegroundColor Gray
Write-Host ""

$SERVER = "91.98.78.170"
$USER = "root"
$SSH_DIR = "$env:USERPROFILE\.ssh"
$KEY_FILE = "$SSH_DIR\id_rsa_filemoon"

# Create .ssh directory if it doesn't exist
if (!(Test-Path $SSH_DIR)) {
    Write-Host "📁 Creating .ssh directory..." -ForegroundColor Yellow
    New-Item -ItemType Directory -Path $SSH_DIR -Force | Out-Null
}

# Check if key already exists
if (Test-Path $KEY_FILE) {
    Write-Host "⚠️  SSH key already exists: $KEY_FILE" -ForegroundColor Yellow
    Write-Host "   Do you want to use the existing key? (Y/N)" -ForegroundColor Yellow
    $response = Read-Host
    if ($response -ne 'Y' -and $response -ne 'y') {
        Write-Host "❌ Aborted. Delete the existing key first if you want to create a new one." -ForegroundColor Red
        exit 1
    }
    $useExisting = $true
} else {
    $useExisting = $false
}

# Generate SSH key if it doesn't exist
if (!$useExisting) {
    Write-Host "🔑 Generating new SSH key..." -ForegroundColor Cyan
    ssh-keygen -t rsa -b 4096 -f $KEY_FILE -N '""' -C "monstermunchers-filemoon"
    
    if ($LASTEXITCODE -ne 0) {
        Write-Host "❌ Failed to generate SSH key" -ForegroundColor Red
        exit 1
    }
    
    Write-Host "✅ SSH key generated successfully!" -ForegroundColor Green
}

# Display public key
Write-Host ""
Write-Host "📋 Your public key:" -ForegroundColor Cyan
Write-Host "═══════════════════════════════════════════" -ForegroundColor Gray
Get-Content "$KEY_FILE.pub"
Write-Host "═══════════════════════════════════════════" -ForegroundColor Gray
Write-Host ""

# Copy public key to server
Write-Host "📤 Copying public key to server..." -ForegroundColor Cyan
Write-Host "   You'll be prompted for the server password" -ForegroundColor Yellow
Write-Host ""

$publicKey = Get-Content "$KEY_FILE.pub" -Raw

# Create the authorized_keys entry on server
$sshCommand = @"
mkdir -p ~/.ssh && chmod 700 ~/.ssh && echo '$publicKey' >> ~/.ssh/authorized_keys && chmod 600 ~/.ssh/authorized_keys && echo 'SSH key added successfully!'
"@

ssh "$USER@$SERVER" $sshCommand

if ($LASTEXITCODE -ne 0) {
    Write-Host "❌ Failed to copy key to server" -ForegroundColor Red
    Write-Host ""
    Write-Host "📋 Manual steps:" -ForegroundColor Yellow
    Write-Host "   1. Copy the public key above" -ForegroundColor White
    Write-Host "   2. SSH to server: ssh root@$SERVER" -ForegroundColor White
    Write-Host "   3. Run: mkdir -p ~/.ssh && chmod 700 ~/.ssh" -ForegroundColor White
    Write-Host "   4. Run: nano ~/.ssh/authorized_keys" -ForegroundColor White
    Write-Host "   5. Paste the public key" -ForegroundColor White
    Write-Host "   6. Save and run: chmod 600 ~/.ssh/authorized_keys" -ForegroundColor White
    exit 1
}

Write-Host "✅ Public key copied to server!" -ForegroundColor Green
Write-Host ""

# Add to SSH config for easier access
$sshConfig = "$SSH_DIR\config"
$configEntry = @"

# FileMoon Server
Host filemoon
    HostName $SERVER
    User $USER
    IdentityFile $KEY_FILE
    StrictHostKeyChecking no
"@

if (Test-Path $sshConfig) {
    $currentConfig = Get-Content $sshConfig -Raw
    if ($currentConfig -notlike "*Host filemoon*") {
        Add-Content -Path $sshConfig -Value $configEntry
        Write-Host "✅ Added to SSH config" -ForegroundColor Green
    } else {
        Write-Host "ℹ️  Entry already exists in SSH config" -ForegroundColor Gray
    }
} else {
    Set-Content -Path $sshConfig -Value $configEntry.TrimStart()
    Write-Host "✅ Created SSH config" -ForegroundColor Green
}

Write-Host ""
Write-Host "🎉 Setup Complete!" -ForegroundColor Green
Write-Host "═══════════════════════════════════════════" -ForegroundColor Gray
Write-Host ""
Write-Host "🚀 You can now connect without password:" -ForegroundColor Cyan
Write-Host "   ssh filemoon" -ForegroundColor White
Write-Host "   or" -ForegroundColor Gray
Write-Host "   ssh root@$SERVER" -ForegroundColor White
Write-Host ""
Write-Host "🧪 Testing connection..." -ForegroundColor Yellow
ssh -i $KEY_FILE "$USER@$SERVER" "echo '✅ SSH key authentication working!'"

if ($LASTEXITCODE -eq 0) {
    Write-Host ""
    Write-Host "🎉 SSH key authentication is working!" -ForegroundColor Green
} else {
    Write-Host ""
    Write-Host "⚠️  SSH key authentication failed" -ForegroundColor Yellow
    Write-Host "   Try connecting manually: ssh root@$SERVER" -ForegroundColor White
}

Write-Host ""


