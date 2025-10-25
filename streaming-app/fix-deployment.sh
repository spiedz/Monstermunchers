#!/bin/bash

echo "🔧 Fixing MonsterMunchers deployment..."

# Check current directory contents
echo "📁 Current directory contents:"
ls -la /var/www/monster-munchers/

# Check if build directory exists
if [ ! -d "/var/www/monster-munchers/build" ]; then
    echo "❌ Build directory not found. Creating proper structure..."
    
    # Create the correct directory structure
    mkdir -p /var/www/monster-munchers
    
    # Check if we have the files in the right place
    echo "📁 Checking for build files in /root/monster-munchers..."
    ls -la /root/monster-munchers/
    
    # Copy build files if they exist
    if [ -d "/root/monster-munchers/build" ]; then
        echo "📋 Copying build files..."
        cp -r /root/monster-munchers/build/* /var/www/monster-munchers/
    else
        echo "❌ No build files found. Need to upload them first."
        echo "Please run the upload script from your local machine first."
        exit 1
    fi
fi

# Check if index.html exists and has content
if [ -f "/var/www/monster-munchers/index.html" ]; then
    echo "✅ index.html found"
    echo "📄 File size: $(wc -c < /var/www/monster-munchers/index.html) bytes"
    echo "📄 First few lines:"
    head -5 /var/www/monster-munchers/index.html
else
    echo "❌ index.html not found"
fi

# Set proper permissions
echo "🔐 Setting proper permissions..."
chown -R www-data:www-data /var/www/monster-munchers/
chmod -R 755 /var/www/monster-munchers/

# Restart services
echo "🔄 Restarting services..."
systemctl reload nginx
pm2 restart monster-munchers

echo "✅ Fix complete! Check http://46.62.199.210"
