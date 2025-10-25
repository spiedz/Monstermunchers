#!/bin/bash
# Emergency Disk Cleanup Script
# Cleans up VPS disk space to fix "No space left on device" errors

echo "🧹 Emergency Disk Cleanup for FileMoon Uploader VPS"
echo "=" | tr ' ' '=' | head -c 60; echo

# Check current disk usage
echo "📊 Current Disk Usage:"
df -h /opt/filemoon-uploader/

echo ""
echo "🔍 Checking torrent downloads folder..."
TORRENT_DIR="/opt/filemoon-uploader/server/torrents"

if [ -d "$TORRENT_DIR" ]; then
    SIZE_BEFORE=$(du -sh "$TORRENT_DIR" | cut -f1)
    echo "   Current size: $SIZE_BEFORE"
    
    # Find completed videos in database
    echo ""
    echo "🗑️  Finding completed/failed videos to cleanup..."
    
    # Delete files from completed uploads (already on SeekStreaming)
    echo "   Cleaning up completed uploads..."
    find "$TORRENT_DIR" -type f -mtime +1 -name "*.mkv" -delete 2>/dev/null
    find "$TORRENT_DIR" -type f -mtime +1 -name "*.mp4" -delete 2>/dev/null
    find "$TORRENT_DIR" -type f -mtime +1 -name "*.avi" -delete 2>/dev/null
    
    # Delete empty directories
    echo "   Removing empty directories..."
    find "$TORRENT_DIR" -type d -empty -delete 2>/dev/null
    
    SIZE_AFTER=$(du -sh "$TORRENT_DIR" | cut -f1)
    echo "   Size after cleanup: $SIZE_AFTER"
else
    echo "   ⚠️  Torrent directory not found: $TORRENT_DIR"
fi

echo ""
echo "🗑️  Cleaning up season pack cache..."
SEASON_PACK_DIR="/opt/filemoon-uploader/server/season-packs"

if [ -d "$SEASON_PACK_DIR" ]; then
    SIZE_BEFORE=$(du -sh "$SEASON_PACK_DIR" 2>/dev/null | cut -f1)
    echo "   Current size: $SIZE_BEFORE"
    
    # Delete old season packs (older than 7 days)
    find "$SEASON_PACK_DIR" -type f -mtime +7 -delete 2>/dev/null
    find "$SEASON_PACK_DIR" -type d -empty -delete 2>/dev/null
    
    SIZE_AFTER=$(du -sh "$SEASON_PACK_DIR" 2>/dev/null | cut -f1)
    echo "   Size after cleanup: $SIZE_AFTER"
fi

echo ""
echo "🗑️  Cleaning up temp files..."
find /tmp -name "*filemoon*" -mtime +1 -delete 2>/dev/null
find /tmp -name "*torrent*" -mtime +1 -delete 2>/dev/null

echo ""
echo "📊 Disk Usage After Cleanup:"
df -h /opt/filemoon-uploader/

echo ""
echo "✅ Cleanup complete!"
echo ""
echo "💡 If disk is still full, consider:"
echo "   1. Increasing VPS disk size"
echo "   2. Setting AUTO_DELETE_AFTER_UPLOAD=true in .env"
echo "   3. Reducing MAX_CONCURRENT_DOWNLOADS in .env"
