#!/bin/bash
# * Quick PM2 Fix Script
# * Run this directly on the server

echo "🔧 Quick PM2 Fix..."
echo ""

# * Install PM2 globally
echo "📦 Installing PM2..."
npm install -g pm2

# * Check if installation worked
if command -v pm2 >/dev/null 2>&1; then
    echo "✅ PM2 installed successfully"
    pm2 --version
else
    echo "❌ PM2 installation failed"
    exit 1
fi

# * Go to filemoon-uploader directory and start
echo ""
echo "🚀 Starting filemoon-uploader..."

if [ -d "/opt/filemoon-uploader" ]; then
    cd /opt/filemoon-uploader
    echo "Using /opt/filemoon-uploader"
elif [ -d "/root/filemoon-uploader" ]; then
    cd /root/filemoon-uploader
    echo "Using /root/filemoon-uploader"
else
    echo "❌ filemoon-uploader directory not found"
    exit 1
fi

# * Install dependencies if needed
echo "📦 Installing dependencies..."
npm install

# * Start with PM2
echo "🚀 Starting with PM2..."
pm2 start server.js --name "filemoon-uploader"

# * Save PM2 configuration
pm2 save

echo ""
echo "📊 PM2 Status:"
pm2 status

echo ""
echo "✅ Done! You can now use 'pm2 logs' and 'pm2 restart filemoon-uploader'"




