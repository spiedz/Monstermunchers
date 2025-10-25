#!/bin/bash

# 🧹 Automatic Disk Cleanup Script
# Runs daily to prevent disk space issues

LOG_FILE="/root/filemoon-uploader/cleanup.log"

echo "$(date): Starting automatic cleanup..." >> "$LOG_FILE"

# * Check disk usage
DISK_USAGE=$(df / | awk 'NR==2 {print $5}' | sed 's/%//')
echo "$(date): Current disk usage: ${DISK_USAGE}%" >> "$LOG_FILE"

# * If disk usage is above 85%, perform cleanup
if [ "$DISK_USAGE" -gt 85 ]; then
    echo "$(date): Disk usage critical (${DISK_USAGE}%), starting cleanup..." >> "$LOG_FILE"
    
    # * Clean old season packs (keep last 2 days)
    SEASON_CLEANED=$(find /root/filemoon-uploader/server/season-packs -name '*.mkv' -type f -mtime +2 -delete -print | wc -l)
    echo "$(date): Cleaned $SEASON_CLEANED season pack files" >> "$LOG_FILE"
    
    # * Clean old torrent files (keep last 12 hours)
    TORRENT_CLEANED=$(find /root/filemoon-uploader/server/torrents -name '*.mkv' -type f -mtime +0.5 -delete -print | wc -l)
    echo "$(date): Cleaned $TORRENT_CLEANED torrent files" >> "$LOG_FILE"
    
    # * Clean old upload files
    UPLOAD_CLEANED=$(find /root/filemoon-uploader/server/uploads -type f -mtime +0.5 -delete -print | wc -l)
    echo "$(date): Cleaned $UPLOAD_CLEANED upload files" >> "$LOG_FILE"
    
    # * Clean logs older than 3 days
    LOG_CLEANED=$(find /root/filemoon-uploader -name "*.log" -type f -mtime +3 -delete -print | wc -l)
    echo "$(date): Cleaned $LOG_CLEANED log files" >> "$LOG_FILE"
    
    # * Check disk usage after cleanup
    NEW_DISK_USAGE=$(df / | awk 'NR==2 {print $5}' | sed 's/%//')
    echo "$(date): Disk usage after cleanup: ${NEW_DISK_USAGE}%" >> "$LOG_FILE"
    
else
    echo "$(date): Disk usage OK (${DISK_USAGE}%), no cleanup needed" >> "$LOG_FILE"
fi

echo "$(date): Cleanup completed" >> "$LOG_FILE"
echo "" >> "$LOG_FILE"




