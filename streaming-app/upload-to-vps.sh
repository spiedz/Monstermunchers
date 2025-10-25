#!/bin/bash

# Upload MonsterMunchers to Hetzner VPS
# Usage: ./upload-to-vps.sh your-server-ip

if [ -z "$1" ]; then
    echo "❌ Please provide your VPS IP address"
    echo "Usage: ./upload-to-vps.sh your-server-ip"
    exit 1
fi

VPS_IP=$1
echo "🚀 Uploading MonsterMunchers to VPS: $VPS_IP"

# Build the app first
echo "📦 Building the app..."
npm run build

if [ $? -ne 0 ]; then
    echo "❌ Build failed. Please fix errors and try again."
    exit 1
fi

# Create a temporary directory with all necessary files
echo "📁 Preparing files for upload..."
mkdir -p temp-upload
cp -r build/* temp-upload/
cp deploy-vps.sh temp-upload/
cp VPS-SETUP.md temp-upload/

# Upload to VPS
echo "⬆️ Uploading files to VPS..."
scp -r temp-upload/* root@$VPS_IP:/root/monster-munchers/

if [ $? -eq 0 ]; then
    echo "✅ Upload successful!"
    echo ""
    echo "🔧 Next steps on your VPS:"
    echo "1. SSH into your VPS: ssh root@$VPS_IP"
    echo "2. Run: cd /root/monster-munchers"
    echo "3. Run: chmod +x deploy-vps.sh"
    echo "4. Run: ./deploy-vps.sh"
    echo ""
    echo "🌐 Your app will be available at: http://$VPS_IP"
else
    echo "❌ Upload failed. Please check your VPS IP and SSH access."
fi

# Cleanup
rm -rf temp-upload



















































