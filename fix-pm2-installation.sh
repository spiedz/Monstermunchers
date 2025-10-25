#!/bin/bash
# * Fix PM2 Installation Script
# * Reinstalls PM2 and restores filemoon-uploader services

set -e

echo "🔧 Fixing PM2 Installation..."
echo "Date: $(date)"
echo ""

# * Check if Node.js is installed
echo "📋 Checking Node.js installation..."
if command -v node >/dev/null 2>&1; then
    echo "✅ Node.js version: $(node --version)"
else
    echo "❌ Node.js not found. Installing Node.js..."
    curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
    apt-get install -y nodejs
    echo "✅ Node.js installed: $(node --version)"
fi

if command -v npm >/dev/null 2>&1; then
    echo "✅ NPM version: $(npm --version)"
else
    echo "❌ NPM not found. Please install Node.js first."
    exit 1
fi

echo ""
echo "📦 Installing PM2 globally..."
npm install -g pm2

echo ""
echo "🔍 Verifying PM2 installation..."
if command -v pm2 >/dev/null 2>&1; then
    echo "✅ PM2 installed successfully: $(pm2 --version)"
else
    echo "❌ PM2 installation failed"
    exit 1
fi

echo ""
echo "🔧 Setting up PM2 startup script..."
pm2 startup systemd -u root --hp /root

echo ""
echo "📁 Checking filemoon-uploader directory..."
if [ -d "/opt/filemoon-uploader" ]; then
    cd /opt/filemoon-uploader
    echo "✅ Found filemoon-uploader at /opt/filemoon-uploader"
    
    echo ""
    echo "📦 Installing dependencies..."
    npm install
    
    echo ""
    echo "🚀 Starting filemoon-uploader with PM2..."
    pm2 start server.js --name "filemoon-uploader"
    
    echo ""
    echo "💾 Saving PM2 process list..."
    pm2 save
    
    echo ""
    echo "📊 PM2 Status:"
    pm2 status
    
elif [ -d "/root/filemoon-uploader" ]; then
    cd /root/filemoon-uploader
    echo "✅ Found filemoon-uploader at /root/filemoon-uploader"
    
    echo ""
    echo "📦 Installing dependencies..."
    npm install
    
    echo ""
    echo "🚀 Starting filemoon-uploader with PM2..."
    pm2 start server.js --name "filemoon-uploader"
    
    echo ""
    echo "💾 Saving PM2 process list..."
    pm2 save
    
    echo ""
    echo "📊 PM2 Status:"
    pm2 status
    
else
    echo "❌ filemoon-uploader directory not found"
    echo "Please check if the application is in a different location"
fi

echo ""
echo "🔍 Checking for other Node.js applications..."
find /opt -name "package.json" -type f 2>/dev/null | while read -r package_file; do
    app_dir=$(dirname "$package_file")
    echo "📦 Found Node.js app at: $app_dir"
    
    if [ -f "$app_dir/server.js" ] || [ -f "$app_dir/index.js" ] || [ -f "$app_dir/app.js" ]; then
        app_name=$(basename "$app_dir")
        echo "🚀 Starting $app_name with PM2..."
        cd "$app_dir"
        npm install 2>/dev/null || echo "Dependencies already installed or failed to install"
        pm2 start server.js --name "$app_name" 2>/dev/null || pm2 start index.js --name "$app_name" 2>/dev/null || pm2 start app.js --name "$app_name" 2>/dev/null || echo "Failed to start $app_name"
    fi
done

echo ""
echo "📊 Final PM2 Status:"
pm2 status

echo ""
echo "📋 PM2 Logs (last 20 lines):"
pm2 logs --lines 20

echo ""
echo "✅ PM2 installation and service restoration completed!"
echo "Date: $(date)"




