#!/bin/bash

# FileMoon Uploader - Server Deployment Script
# Deploys to Linux server (Ubuntu/Debian)

set -e

echo "🚀 FileMoon Uploader - Server Deployment"
echo "=========================================="
echo ""

# * Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# * Check if running as root
if [ "$EUID" -eq 0 ]; then 
   echo -e "${RED}❌ Please do not run as root${NC}"
   exit 1
fi

# * Update system
echo -e "${YELLOW}📦 Updating system packages...${NC}"
sudo apt update
sudo apt upgrade -y

# * Install Node.js 18+ if not installed
if ! command -v node &> /dev/null; then
    echo -e "${YELLOW}📦 Installing Node.js...${NC}"
    curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
    sudo apt install -y nodejs
else
    echo -e "${GREEN}✅ Node.js already installed: $(node -v)${NC}"
fi

# * Install PM2 for process management
if ! command -v pm2 &> /dev/null; then
    echo -e "${YELLOW}📦 Installing PM2...${NC}"
    sudo npm install -g pm2
else
    echo -e "${GREEN}✅ PM2 already installed${NC}"
fi

# * Create app directory
APP_DIR="/opt/filemoon-uploader"
echo -e "${YELLOW}📁 Creating app directory: $APP_DIR${NC}"
sudo mkdir -p $APP_DIR
sudo chown $USER:$USER $APP_DIR

# * Copy files
echo -e "${YELLOW}📋 Copying files...${NC}"
cp -r src package.json $APP_DIR/
cp .env $APP_DIR/ 2>/dev/null || echo "⚠️  .env not found, you'll need to create it"

cd $APP_DIR

# * Create directories
mkdir -p server/torrents server/uploads server/database

# * Install dependencies
echo -e "${YELLOW}📦 Installing dependencies...${NC}"
npm install --production

# * Configure PM2
echo -e "${YELLOW}⚙️  Configuring PM2...${NC}"

# * Stop if already running
pm2 delete filemoon-uploader 2>/dev/null || true

# * Start with PM2
pm2 start src/index.js --name filemoon-uploader --time

# * Save PM2 configuration
pm2 save

# * Setup PM2 to start on boot
sudo env PATH=$PATH:/usr/bin pm2 startup systemd -u $USER --hp /home/$USER

echo ""
echo -e "${GREEN}✅ Deployment complete!${NC}"
echo ""
echo "📊 Service Status:"
pm2 status

echo ""
echo "📝 Useful Commands:"
echo "  pm2 logs filemoon-uploader    - View logs"
echo "  pm2 restart filemoon-uploader - Restart service"
echo "  pm2 stop filemoon-uploader    - Stop service"
echo "  pm2 status                    - Check status"
echo ""
echo "🌐 API: http://YOUR_SERVER_IP:3001"
echo "🔑 API Key: monstermunchers_secret_2025"
echo ""
echo -e "${YELLOW}⚠️  Don't forget to:${NC}"
echo "  1. Configure .env file in $APP_DIR"
echo "  2. Open port 3001 in firewall"
echo "  3. Install Jackett if you want auto-search"
echo ""





