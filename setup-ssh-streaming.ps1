# Setup SSH Keys for Streaming Server (46.62.199.210)
Write-Host "Setting up SSH keys for 46.62.199.210..." -ForegroundColor Cyan

$KEY_FILE = "$env:USERPROFILE\.ssh\id_rsa"

# Check if key exists
if (!(Test-Path $KEY_FILE)) {
    Write-Host "Generating SSH key..." -ForegroundColor Yellow
    ssh-keygen -t rsa -b 4096 -f $KEY_FILE -N '""'
}

# Copy key to server
Write-Host "Copying key to server (password required)..." -ForegroundColor Yellow
type "$KEY_FILE.pub" | ssh root@46.62.199.210 "mkdir -p ~/.ssh; cat >> ~/.ssh/authorized_keys; chmod 600 ~/.ssh/authorized_keys; chmod 700 ~/.ssh"

Write-Host "Testing connection..." -ForegroundColor Cyan
ssh root@46.62.199.210 "echo 'SSH key setup complete!'"

Write-Host "Done! You can now use: ssh root@46.62.199.210" -ForegroundColor Green


