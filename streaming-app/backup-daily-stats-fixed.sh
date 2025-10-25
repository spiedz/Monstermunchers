#!/bin/bash

# Daily Stats Backup Script (FIXED VERSION)
# Checks both current and rotated nginx logs
# Handles compressed (.gz) and uncompressed rotated logs

DATE=$(date -d "yesterday" +%Y-%m-%d)
NGINX_DATE=$(date -d "yesterday" +"%d/%b/%Y")
STATS_DIR="/var/www/stats"
OUTPUT_FILE="$STATS_DIR/$DATE.json"

# Ensure stats directory exists
mkdir -p "$STATS_DIR"

# * Determine which log file to use (handles log rotation)
USE_ZCAT=false
if [ -f /var/log/nginx/access.log.1.gz ]; then
  LOG_FILE="/var/log/nginx/access.log.1.gz"
  USE_ZCAT=true
  echo "Using compressed rotated log: $LOG_FILE"
elif [ -f /var/log/nginx/access.log.1 ]; then
  LOG_FILE="/var/log/nginx/access.log.1"
  echo "Using uncompressed rotated log: $LOG_FILE"
else
  LOG_FILE="/var/log/nginx/access.log"
  echo "Using current log: $LOG_FILE"
fi

# * Read log file (compressed or not) and filter by yesterday's date
if [ "$USE_ZCAT" = true ]; then
  LOG_DATA=$(zcat "$LOG_FILE" 2>/dev/null | grep "$NGINX_DATE")
else
  LOG_DATA=$(cat "$LOG_FILE" 2>/dev/null | grep "$NGINX_DATE")
fi

# * Parse statistics from log data
TOTAL_REQUESTS=$(echo "$LOG_DATA" | wc -l)
UNIQUE_VISITORS=$(echo "$LOG_DATA" | awk '{print $1}' | sort -u | wc -l)
PAGE_VIEWS=$(echo "$LOG_DATA" | grep -E '(GET|POST)' | grep -v '\.(js|css|png|jpg|jpeg|gif|ico|woff|woff2|svg|webp|ttf|eot|otf|map)' | wc -l)
MOVIE_PAGES=$(echo "$LOG_DATA" | grep -E 'GET /movie/' | wc -l)
SERIES_PAGES=$(echo "$LOG_DATA" | grep -E 'GET /series/' | wc -l)
HOMEPAGE_VIEWS=$(echo "$LOG_DATA" | grep 'GET / HTTP' | wc -l)
SEARCH_QUERIES=$(echo "$LOG_DATA" | grep -E 'GET /search' | wc -l)

# * Create JSON output
cat > "$OUTPUT_FILE" << JSONEOF
{
  "date": "$DATE",
  "totalRequests": ${TOTAL_REQUESTS:-0},
  "uniqueVisitors": ${UNIQUE_VISITORS:-0},
  "pageViews": ${PAGE_VIEWS:-0},
  "moviePages": ${MOVIE_PAGES:-0},
  "seriesPages": ${SERIES_PAGES:-0},
  "homepageViews": ${HOMEPAGE_VIEWS:-0},
  "searchQueries": ${SEARCH_QUERIES:-0},
  "timestamp": "$(date -u +%Y-%m-%dT%H:%M:%SZ)",
  "logFile": "$LOG_FILE"
}
JSONEOF

# Set proper permissions
chmod 644 "$OUTPUT_FILE"
chown www-data:www-data "$OUTPUT_FILE" 2>/dev/null || true

# * Keep only last 90 days of stats
find "$STATS_DIR" -name "*.json" -type f -mtime +90 -delete

# * Log completion with details
echo "$(date): ✅ Backed up stats for $DATE ($TOTAL_REQUESTS requests, $UNIQUE_VISITORS visitors) to $OUTPUT_FILE" >> /var/log/stats-backup.log

# ! Debug output (remove in production if needed)
if [ "$TOTAL_REQUESTS" -eq 0 ]; then
  echo "⚠️  WARNING: No requests found for $DATE in $LOG_FILE" >> /var/log/stats-backup.log
fi

exit 0















