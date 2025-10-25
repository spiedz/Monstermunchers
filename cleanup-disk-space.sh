#!/bin/bash

# 🧹 Emergency Disk Cleanup Script
# This script will free up disk space by cleaning old files

echo "🚨 EMERGENCY DISK CLEANUP - Disk is 100% full!"
echo "=============================================="

# * Check current disk usage
echo "📊 Current disk usage:"
df -h /

# * Clean up old season packs (keep only last 3 days)
echo ""
echo "🗂️  Cleaning old season packs (keeping last 3 days)..."
SEASON_PACKS_CLEANED=$(find /root/filemoon-uploader/server/season-packs -name '*.mkv' -type f -mtime +3 -delete -print | wc -l)
echo "✅ Cleaned $SEASON_PACKS_CLEANED old season pack files"

# * Clean up old torrent files
echo ""
echo "🗂️  Cleaning old torrent files (keeping last 1 day)..."
TORRENTS_CLEANED=$(find /root/filemoon-uploader/server/torrents -name '*.mkv' -type f -mtime +1 -delete -print | wc -l)
echo "✅ Cleaned $TORRENTS_CLEANED old torrent files"

# * Clean up uploads directory
echo ""
echo "🗂️  Cleaning uploads directory..."
UPLOADS_CLEANED=$(find /root/filemoon-uploader/server/uploads -type f -mtime +1 -delete -print | wc -l)
echo "✅ Cleaned $UPLOADS_CLEANED old upload files"

# * Clean up logs
echo ""
echo "📋 Cleaning old log files..."
LOG_CLEANED=$(find /root/filemoon-uploader -name "*.log" -type f -mtime +7 -delete -print | wc -l)
echo "✅ Cleaned $LOG_CLEANED old log files"

# * Clean up PM2 logs
echo ""
echo "📋 Cleaning PM2 logs..."
pm2 flush

# * Clean up temporary files
echo ""
echo "🗑️  Cleaning temporary files..."
TEMP_CLEANED=$(find /tmp -type f -mtime +1 -delete -print | wc -l)
echo "✅ Cleaned $TEMP_CLEANED temporary files"

# * Clean up package cache
echo ""
echo "📦 Cleaning package cache..."
apt-get clean
apt-get autoclean

# * Check disk usage after cleanup
echo ""
echo "📊 Disk usage after cleanup:"
df -h /

# * Calculate space freed
echo ""
echo "🎉 Cleanup completed!"
echo "💾 Space freed up for downloads and uploads"

# * Show largest remaining directories
echo ""
echo "📁 Largest remaining directories:"
du -sh /root/filemoon-uploader/server/* | sort -hr | head -5




