#!/bin/bash
# * Server Restore Script
# * Reinstalls Node.js, npm, PM2 and restores services

set -e

echo "🔧 Server Restore Script"
echo "Date: $(date)"
echo ""

# * Update package lists
echo "📦 Updating package lists..."
apt update

# * Install Node.js and npm
echo "📦 Installing Node.js and npm..."
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
apt-get install -y nodejs

# * Verify installation
echo "✅ Verifying Node.js installation..."
node --version
npm --version

# * Install PM2 globally
echo "📦 Installing PM2 globally..."
npm install -g pm2

# * Verify PM2 installation
echo "✅ Verifying PM2 installation..."
pm2 --version

# * Setup PM2 startup
echo "🔧 Setting up PM2 startup script..."
pm2 startup systemd -u root --hp /root

# * Find and restore filemoon-uploader
echo "🔍 Looking for filemoon-uploader application..."

if [ -d "/opt/filemoon-uploader" ]; then
    echo "✅ Found filemoon-uploader at /opt/filemoon-uploader"
    cd /opt/filemoon-uploader
    
    echo "📦 Installing dependencies..."
    npm install
    
    echo "🚀 Starting filemoon-uploader with PM2..."
    pm2 start server.js --name "filemoon-uploader"
    
elif [ -d "/root/filemoon-uploader" ]; then
    echo "✅ Found filemoon-uploader at /root/filemoon-uploader"
    cd /root/filemoon-uploader
    
    echo "📦 Installing dependencies..."
    npm install
    
    echo "🚀 Starting filemoon-uploader with PM2..."
    pm2 start server.js --name "filemoon-uploader"
    
else
    echo "❌ filemoon-uploader directory not found"
    echo "📁 Available directories in /opt and /root:"
    ls -la /opt/ 2>/dev/null || echo "No /opt directory"
    ls -la /root/ 2>/dev/null || echo "No /root directory"
fi

# * Save PM2 configuration
echo "💾 Saving PM2 configuration..."
pm2 save

# * Show PM2 status
echo "📊 PM2 Status:"
pm2 status

# * Show PM2 logs
echo "📋 PM2 Logs (last 10 lines):"
pm2 logs --lines 10

echo ""
echo "✅ Server restore completed!"
echo "You can now use:"
echo "  pm2 status"
echo "  pm2 logs"
echo "  pm2 restart filemoon-uploader"
echo "Date: $(date)"




