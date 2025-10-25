#!/bin/bash

# 🎬 Streaming Website Analytics - Most Viewed Content (Past Week)
# Run this script on your streaming server (46.62.199.210)

echo "🎬 Most Viewed Movies/Series - Past Week Analysis"
echo "🌐 Streaming Server: $(hostname -I | awk '{print $1}')"
echo "📅 Analyzing logs for the past 7 days..."
echo ""

# * Configuration
NGINX_LOG_PATH="/var/log/nginx/access.log"
BACKUP_LOG_PATH="/var/log/nginx/access.log.1"
DATE_FORMAT="%d/%b/%Y"

# * Get date range for past week
TODAY=$(date +$DATE_FORMAT)
ONE_WEEK_AGO=$(date -d '7 days ago' +$DATE_FORMAT)

echo "📅 Date Range: $ONE_WEEK_AGO to $TODAY"
echo ""

# * Check if log files exist
if [[ ! -f "$NGINX_LOG_PATH" ]]; then
    echo "❌ Nginx access log not found at: $NGINX_LOG_PATH"
    echo "💡 Please check your Nginx configuration and log paths"
    exit 1
fi

echo "📊 Analyzing access logs..."

# * Extract video views from logs (past week)
# * Look for patterns like /watch/123, /api/videos/123, /player/123
# * Count successful requests (2xx status codes)

TEMP_FILE="/tmp/streaming_analytics_$(date +%s).log"

# * Get logs from past week and filter for video-related requests
{
    # * Current log file
    grep -E "$(date -d '7 days ago' +$DATE_FORMAT|sed 's/^/\\[/;s/$/\\]/')" "$NGINX_LOG_PATH" 2>/dev/null || true
    grep -E "$(date -d '6 days ago' +$DATE_FORMAT|sed 's/^/\\[/;s/$/\\]/')" "$NGINX_LOG_PATH" 2>/dev/null || true
    grep -E "$(date -d '5 days ago' +$DATE_FORMAT|sed 's/^/\\[/;s/$/\\]/')" "$NGINX_LOG_PATH" 2>/dev/null || true
    grep -E "$(date -d '4 days ago' +$DATE_FORMAT|sed 's/^/\\[/;s/$/\\]/')" "$NGINX_LOG_PATH" 2>/dev/null || true
    grep -E "$(date -d '3 days ago' +$DATE_FORMAT|sed 's/^/\\[/;s/$/\\]/')" "$NGINX_LOG_PATH" 2>/dev/null || true
    grep -E "$(date -d '2 days ago' +$DATE_FORMAT|sed 's/^/\\[/;s/$/\\]/')" "$NGINX_LOG_PATH" 2>/dev/null || true
    grep -E "$(date -d '1 day ago' +$DATE_FORMAT|sed 's/^/\\[/;s/$/\\]/')" "$NGINX_LOG_PATH" 2>/dev/null || true
    grep -E "$(date +$DATE_FORMAT|sed 's/^/\\[/;s/$/\\]/')" "$NGINX_LOG_PATH" 2>/dev/null || true
    
    # * Backup log file (if exists)
    if [[ -f "$BACKUP_LOG_PATH" ]]; then
        grep -E "$(date -d '7 days ago' +$DATE_FORMAT|sed 's/^/\\[/;s/$/\\]/')" "$BACKUP_LOG_PATH" 2>/dev/null || true
        grep -E "$(date -d '6 days ago' +$DATE_FORMAT|sed 's/^/\\[/;s/$/\\]/')" "$BACKUP_LOG_PATH" 2>/dev/null || true
        grep -E "$(date -d '5 days ago' +$DATE_FORMAT|sed 's/^/\\[/;s/$/\\]/')" "$BACKUP_LOG_PATH" 2>/dev/null || true
        grep -E "$(date -d '4 days ago' +$DATE_FORMAT|sed 's/^/\\[/;s/$/\\]/')" "$BACKUP_LOG_PATH" 2>/dev/null || true
        grep -E "$(date -d '3 days ago' +$DATE_FORMAT|sed 's/^/\\[/;s/$/\\]/')" "$BACKUP_LOG_PATH" 2>/dev/null || true
        grep -E "$(date -d '2 days ago' +$DATE_FORMAT|sed 's/^/\\[/;s/$/\\]/')" "$BACKUP_LOG_PATH" 2>/dev/null || true
        grep -E "$(date -d '1 day ago' +$DATE_FORMAT|sed 's/^/\\[/;s/$/\\]/')" "$BACKUP_LOG_PATH" 2>/dev/null || true
        grep -E "$(date +$DATE_FORMAT|sed 's/^/\\[/;s/$/\\]/')" "$BACKUP_LOG_PATH" 2>/dev/null || true
    fi
} | grep -E "(GET /watch/|GET /api/videos/|GET /player/)" | grep -E " [2-3][0-9][0-9] " > "$TEMP_FILE"

# * Count total log entries
TOTAL_ENTRIES=$(wc -l < "$TEMP_FILE")
echo "✅ Found $TOTAL_ENTRIES video-related requests in the past week"
echo ""

if [[ $TOTAL_ENTRIES -eq 0 ]]; then
    echo "❌ No video requests found in the past week"
    echo "💡 Check your log paths and date formats"
    rm -f "$TEMP_FILE"
    exit 1
fi

# * Extract video IDs and count views
echo "📊 Processing video views..."

# * Extract video IDs from URLs and count views
awk '
{
    # * Extract video ID from URL patterns like /watch/123, /api/videos/123, /player/123
    if (match($7, /\/(watch|api\/videos|player)\/([0-9]+)/, arr)) {
        video_id = arr[2]
        ip = $1
        date_time = $4 " " $5
        
        # * Count views (unique IP per video per day)
        date_key = substr(date_time, 2, 11)  # Extract date part
        unique_key = video_id "-" ip "-" date_key
        
        views[video_id]++
        unique_viewers[video_id, unique_key]++
        last_access[video_id] = date_time
    }
}
END {
    # * Sort by view count
    n = 0
    for (video_id in views) {
        video_list[n++] = video_id
    }
    
    # * Simple bubble sort by view count (descending)
    for (i = 0; i < n-1; i++) {
        for (j = 0; j < n-i-1; j++) {
            if (views[video_list[j]] < views[video_list[j+1]]) {
                temp = video_list[j]
                video_list[j] = video_list[j+1]
                video_list[j+1] = temp
            }
        }
    }
    
    # * Print top 20 most viewed videos
    print "🏆 TOP 20 MOST VIEWED VIDEOS (Past Week):"
    print "=========================================="
    
    for (i = 0; i < 20 && i < n; i++) {
        video_id = video_list[i]
        
        # * Count unique viewers for this video
        unique_count = 0
        for (key in unique_viewers) {
            split(key, parts, SUBSEP)
            if (parts[1] == video_id) {
                unique_count++
            }
        }
        
        printf "%d. Video ID: %s\n", i+1, video_id
        printf "   Total Views: %d\n", views[video_id]
        printf "   Unique Viewers: %d\n", unique_count
        printf "   Last Access: %s\n", last_access[video_id]
        print ""
    }
    
    # * Calculate totals
    total_views = 0
    total_unique = 0
    for (i = 0; i < n; i++) {
        video_id = video_list[i]
        total_views += views[video_id]
        
        for (key in unique_viewers) {
            split(key, parts, SUBSEP)
            if (parts[1] == video_id) {
                total_unique++
            }
        }
    }
    
    print "📊 SUMMARY STATISTICS:"
    print "======================"
    printf "Total Video Views: %d\n", total_views
    printf "Total Unique Viewers: %d\n", total_unique
    printf "Average Views per Video: %.1f\n", (total_views / n)
    print ""
    print "💡 Note: This analysis is based on Nginx access logs"
    print "💡 Views are counted as successful HTTP requests (2xx status codes)"
    print "💡 For detailed video metadata, use the JavaScript version with API integration"
}
' "$TEMP_FILE"

# * Cleanup
rm -f "$TEMP_FILE"

echo ""
echo "✅ Analysis complete!"
echo ""
echo "💡 To get video titles and metadata, run:"
echo "   node get-most-viewed-streaming.js"
echo ""
echo "💡 Or integrate with your FileMoon API to fetch video details"




