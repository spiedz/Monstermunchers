#!/bin/bash

# Database Backup Cron Setup Script
# This script sets up automated database backups using cron jobs

PROJECT_DIR="/opt/filemoon-uploader"
BACKUP_SCRIPT="$PROJECT_DIR/scripts/backup-database.js"
LOG_FILE="$PROJECT_DIR/logs/backup.log"

# Ensure log directory exists
mkdir -p "$(dirname "$LOG_FILE")"

echo "🕐 Setting up automated database backups..."

# Create temporary cron file
TEMP_CRON="/tmp/backups_cron"

# Get existing cron jobs for current user
crontab -l 2>/dev/null > "$TEMP_CRON" || touch "$TEMP_CRON"

# Remove existing backup cron jobs to avoid duplicates
grep -v "backup-database.js" "$TEMP_CRON" > "$TEMP_CRON.new" || touch "$TEMP_CRON.new"
mv "$TEMP_CRON.new" "$TEMP_CRON"

# Add new cron jobs
cat >> "$TEMP_CRON" << EOF

# MonsterMunchers Database Backups
# Hourly backup (keeps for 1 day)
0 * * * * cd $PROJECT_DIR && node $BACKUP_SCRIPT backup >> $LOG_FILE 2>&1

# Daily backup at 2 AM (keeps for 7 days)
0 2 * * * cd $PROJECT_DIR && node $BACKUP_SCRIPT backup >> $LOG_FILE 2>&1

# Weekly backup on Sunday at 3 AM (keeps for 4 weeks)
0 3 * * 0 cd $PROJECT_DIR && node $BACKUP_SCRIPT backup >> $LOG_FILE 2>&1

# Monthly backup on 1st at 4 AM (keeps for 12 months)
0 4 1 * * cd $PROJECT_DIR && node $BACKUP_SCRIPT backup >> $LOG_FILE 2>&1

# Cleanup old backups daily at 5 AM
0 5 * * * cd $PROJECT_DIR && node $BACKUP_SCRIPT cleanup >> $LOG_FILE 2>&1

EOF

# Install the new crontab
crontab "$TEMP_CRON"

# Clean up
rm -f "$TEMP_CRON"

echo "✅ Backup cron jobs installed successfully!"
echo ""
echo "Backup Schedule:"
echo "  🕐 Hourly: Every hour (keeps 1 day)"
echo "  📅 Daily: 2:00 AM (keeps 7 days)"
echo "  📆 Weekly: Sunday 3:00 AM (keeps 4 weeks)"
echo "  🗓️  Monthly: 1st of month 4:00 AM (keeps 12 months)"
echo "  🧹 Cleanup: Daily 5:00 AM"
echo ""
echo "📁 Backup Location: $PROJECT_DIR/server/database/backups/"
echo "📋 Log File: $LOG_FILE"
echo ""
echo "To list backups: node $BACKUP_SCRIPT list"
echo "To restore backup: node $BACKUP_SCRIPT restore <filename>"
echo "To view stats: node $BACKUP_SCRIPT stats"

# Show current cron jobs
echo ""
echo "📋 Current cron jobs:"
crontab -l | grep backup-database.js