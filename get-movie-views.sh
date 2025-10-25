#!/bin/bash

# 🎬 MonsterMunchers Movie Views Analysis
# Analyzes /movies/tmdb_id page views from Nginx logs

echo "🎬 Most Viewed Movies - MonsterMunchers.club"
echo "📅 Analyzing /movies/tmdb_id page views for the past 7 days..."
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

echo "📊 Analyzing movie page views..."

# * Extract movie page views from logs (past week)
TEMP_FILE="/tmp/movie_views_$(date +%s).log"

# * Get logs from past week and filter for /movies/ requests
{
    # * Current log file
    grep -E "$(date -d '7 days ago' +$DATE_FORMAT|sed 's/^/\\[/;s/$/\\]/')" "$NGINX_LOG_PATH" 2>/dev/null | grep "GET /movie/" || true
    grep -E "$(date -d '6 days ago' +$DATE_FORMAT|sed 's/^/\\[/;s/$/\\]/')" "$NGINX_LOG_PATH" 2>/dev/null | grep "GET /movie/" || true
    grep -E "$(date -d '5 days ago' +$DATE_FORMAT|sed 's/^/\\[/;s/$/\\]/')" "$NGINX_LOG_PATH" 2>/dev/null | grep "GET /movie/" || true
    grep -E "$(date -d '4 days ago' +$DATE_FORMAT|sed 's/^/\\[/;s/$/\\]/')" "$NGINX_LOG_PATH" 2>/dev/null | grep "GET /movie/" || true
    grep -E "$(date -d '3 days ago' +$DATE_FORMAT|sed 's/^/\\[/;s/$/\\]/')" "$NGINX_LOG_PATH" 2>/dev/null | grep "GET /movie/" || true
    grep -E "$(date -d '2 days ago' +$DATE_FORMAT|sed 's/^/\\[/;s/$/\\]/')" "$NGINX_LOG_PATH" 2>/dev/null | grep "GET /movie/" || true
    grep -E "$(date -d '1 day ago' +$DATE_FORMAT|sed 's/^/\\[/;s/$/\\]/')" "$NGINX_LOG_PATH" 2>/dev/null | grep "GET /movie/" || true
    grep -E "$(date +$DATE_FORMAT|sed 's/^/\\[/;s/$/\\]/')" "$NGINX_LOG_PATH" 2>/dev/null | grep "GET /movie/" || true
    
    # * Backup log file (if exists)
    if [[ -f "$BACKUP_LOG_PATH" ]]; then
        grep -E "$(date -d '7 days ago' +$DATE_FORMAT|sed 's/^/\\[/;s/$/\\]/')" "$BACKUP_LOG_PATH" 2>/dev/null | grep "GET /movie/" || true
        grep -E "$(date -d '6 days ago' +$DATE_FORMAT|sed 's/^/\\[/;s/$/\\]/')" "$BACKUP_LOG_PATH" 2>/dev/null | grep "GET /movie/" || true
        grep -E "$(date -d '5 days ago' +$DATE_FORMAT|sed 's/^/\\[/;s/$/\\]/')" "$BACKUP_LOG_PATH" 2>/dev/null | grep "GET /movie/" || true
        grep -E "$(date -d '4 days ago' +$DATE_FORMAT|sed 's/^/\\[/;s/$/\\]/')" "$BACKUP_LOG_PATH" 2>/dev/null | grep "GET /movie/" || true
        grep -E "$(date -d '3 days ago' +$DATE_FORMAT|sed 's/^/\\[/;s/$/\\]/')" "$BACKUP_LOG_PATH" 2>/dev/null | grep "GET /movie/" || true
        grep -E "$(date -d '2 days ago' +$DATE_FORMAT|sed 's/^/\\[/;s/$/\\]/')" "$BACKUP_LOG_PATH" 2>/dev/null | grep "GET /movie/" || true
        grep -E "$(date -d '1 day ago' +$DATE_FORMAT|sed 's/^/\\[/;s/$/\\]/')" "$BACKUP_LOG_PATH" 2>/dev/null | grep "GET /movie/" || true
        grep -E "$(date +$DATE_FORMAT|sed 's/^/\\[/;s/$/\\]/')" "$BACKUP_LOG_PATH" 2>/dev/null | grep "GET /movie/" || true
    fi
} | grep -E " [2-3][0-9][0-9] " > "$TEMP_FILE"

# * Count total movie page requests
TOTAL_REQUESTS=$(wc -l < "$TEMP_FILE")
echo "✅ Found $TOTAL_REQUESTS movie page requests in the past week"
echo ""

if [[ $TOTAL_REQUESTS -eq 0 ]]; then
    echo "❌ No movie page requests found in the past week"
    echo "💡 Check your log paths and date formats"
    rm -f "$TEMP_FILE"
    exit 1
fi

# * Extract TMDB IDs and count views
echo "📊 Processing movie views..."

# * Extract TMDB IDs from URLs and count views
awk '
{
    # * Extract TMDB ID from URL pattern /movie/123456
    if (match($7, /^\/movie\/([0-9]+)/, arr)) {
        tmdb_id = arr[1]
        ip = $1
        date_time = $4 " " $5
        
        # * Count views (unique IP per movie per day)
        date_key = substr(date_time, 2, 11)  # Extract date part
        unique_key = tmdb_id "-" ip "-" date_key
        
        views[tmdb_id]++
        unique_viewers[tmdb_id, unique_key]++
        last_access[tmdb_id] = date_time
        ips[tmdb_id, ip]++
    }
}
END {
    # * Sort by view count
    n = 0
    for (tmdb_id in views) {
        movie_list[n++] = tmdb_id
    }
    
    # * Simple bubble sort by view count (descending)
    for (i = 0; i < n-1; i++) {
        for (j = 0; j < n-i-1; j++) {
            if (views[movie_list[j]] < views[movie_list[j+1]]) {
                temp = movie_list[j]
                movie_list[j] = movie_list[j+1]
                movie_list[j+1] = temp
            }
        }
    }
    
    # * Print top 30 most viewed movies
    print "🏆 TOP 30 MOST VIEWED MOVIES (Past Week):"
    print "=========================================="
    print "Format: TMDB ID | Views | Unique Viewers | Last Access"
    print ""
    
    for (i = 0; i < 30 && i < n; i++) {
        tmdb_id = movie_list[i]
        
        # * Count unique viewers for this movie
        unique_count = 0
        ip_count = 0
        for (key in unique_viewers) {
            split(key, parts, SUBSEP)
            if (parts[1] == tmdb_id) {
                unique_count++
            }
        }
        
        for (key in ips) {
            split(key, parts, SUBSEP)
            if (parts[1] == tmdb_id) {
                ip_count++
            }
        }
        
        printf "%d. TMDB ID: %s\n", i+1, tmdb_id
        printf "   URL: https://monstermunchers.club/movies/%s\n", tmdb_id
        printf "   Total Views: %d\n", views[tmdb_id]
        printf "   Unique Viewers: %d\n", unique_count
        printf "   Unique IPs: %d\n", ip_count
        printf "   Last Access: %s\n", last_access[tmdb_id]
        print ""
    }
    
    # * Calculate totals
    total_views = 0
    total_unique = 0
    for (i = 0; i < n; i++) {
        tmdb_id = movie_list[i]
        total_views += views[tmdb_id]
        
        for (key in unique_viewers) {
            split(key, parts, SUBSEP)
            if (parts[1] == tmdb_id) {
                total_unique++
            }
        }
    }
    
    print "📊 SUMMARY STATISTICS:"
    print "======================"
    printf "Total Movie Page Views: %d\n", total_views
    printf "Total Unique Viewers: %d\n", total_unique
    printf "Average Views per Movie: %.1f\n", (total_views / n)
    print ""
    
    # * Export top 10 TMDB IDs
    print "📋 TOP 10 TMDB IDs (for API lookup):"
    tmdb_list = ""
    for (i = 0; i < 10 && i < n; i++) {
        if (i > 0) tmdb_list = tmdb_list ","
        tmdb_list = tmdb_list movie_list[i]
    }
    print tmdb_list
    print ""
    
    print "💡 Note: This shows /movies/tmdb_id page views"
    print "💡 Views are counted as successful HTTP requests (2xx-3xx status codes)"
    print "💡 Use the TMDB IDs above to fetch movie details from TMDB API"
}
' "$TEMP_FILE"

# * Cleanup
rm -f "$TEMP_FILE"

echo ""
echo "✅ Analysis complete!"
echo ""
echo "💡 To get movie titles and details, use TMDB API:"
echo "   https://api.themoviedb.org/3/movie/{tmdb_id}?api_key=YOUR_TMDB_API_KEY"
