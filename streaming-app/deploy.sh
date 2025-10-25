#!/bin/bash

# MonsterMunchers Deployment Script
# Usage: ./deploy.sh [server-ip] [username] [web-directory]

set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Configuration
SERVER_IP=${1:-"your-server-ip"}
USERNAME=${2:-"your-username"}
WEB_DIR=${3:-"/var/www/html"}
LOCAL_BUILD_DIR="build"
REMOTE_BUILD_DIR="$WEB_DIR/build"

echo -e "${BLUE}🚀 Starting MonsterMunchers Deployment...${NC}"

# Check if build directory exists
if [ ! -d "$LOCAL_BUILD_DIR" ]; then
    echo -e "${YELLOW}📦 Building application...${NC}"
    npm run build
fi

# Check if build was successful
if [ ! -d "$LOCAL_BUILD_DIR" ]; then
    echo -e "${RED}❌ Build failed! Please check your code.${NC}"
    exit 1
fi

echo -e "${GREEN}✅ Build completed successfully!${NC}"

# Create backup on server
echo -e "${YELLOW}💾 Creating backup on server...${NC}"
ssh $USERNAME@$SERVER_IP "cd $WEB_DIR && if [ -d 'build' ]; then mv build build_backup_$(date +%Y%m%d_%H%M%S); fi"

# Upload files
echo -e "${YELLOW}📤 Uploading files to server...${NC}"
rsync -avz --delete $LOCAL_BUILD_DIR/ $USERNAME@$SERVER_IP:$REMOTE_BUILD_DIR/

# Set permissions
echo -e "${YELLOW}🔐 Setting permissions...${NC}"
ssh $USERNAME@$SERVER_IP "chmod -R 755 $REMOTE_BUILD_DIR && chown -R www-data:www-data $REMOTE_BUILD_DIR"

# Restart web server
echo -e "${YELLOW}🔄 Restarting web server...${NC}"
ssh $USERNAME@$SERVER_IP "sudo systemctl reload nginx"

echo -e "${GREEN}🎉 Deployment completed successfully!${NC}"
echo -e "${BLUE}🌐 Your app should be available at: http://$SERVER_IP${NC}"
