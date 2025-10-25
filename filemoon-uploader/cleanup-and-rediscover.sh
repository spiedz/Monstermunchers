#!/bin/bash
# Cleanup Failed Videos & Run Auto-Discovery
# One-command solution to clean up and restart

set -e  # Exit on error

echo "🧹 Cleanup Failed Videos & Restart Auto-Discovery"
echo "================================================================"

cd /opt/filemoon-uploader

# Step 1: Check current status
echo ""
echo "📊 Current Queue Status:"
echo "----------------------------------------------------------------"
sqlite3 server/database/videos.db << 'EOF'
SELECT status, COUNT(*) as count 
FROM videos 
GROUP BY status;
EOF

# Step 2: Count failed videos
FAILED_COUNT=$(sqlite3 server/database/videos.db "SELECT COUNT(*) FROM videos WHERE status = 'failed'")

if [ "$FAILED_COUNT" -eq 0 ]; then
    echo ""
    echo "✅ No failed videos found!"
else
    echo ""
    echo "🗑️  Found $FAILED_COUNT failed videos"
    echo "----------------------------------------------------------------"
    
    # Show examples
    echo ""
    echo "📋 Sample failed videos:"
    sqlite3 server/database/videos.db << 'EOF'
SELECT id, title, substr(error_message, 1, 60) || '...' as error
FROM videos 
WHERE status = 'failed' 
LIMIT 10;
EOF

    # Confirm deletion
    echo ""
    echo "----------------------------------------------------------------"
    read -p "⚠️  Delete ALL $FAILED_COUNT failed videos? (yes/no): " confirm
    
    if [ "$confirm" != "yes" ]; then
        echo "❌ Deletion cancelled"
        exit 0
    fi
    
    # Delete failed videos
    echo ""
    echo "🗑️  Deleting failed videos..."
    sqlite3 server/database/videos.db << 'EOF'
DELETE FROM videos WHERE status = 'failed';
DELETE FROM logs WHERE video_id NOT IN (SELECT id FROM videos);
SELECT changes() as deleted;
EOF
    
    echo "✅ Deleted $FAILED_COUNT failed videos"
fi

# Step 3: Enable auto-discovery
echo ""
echo "🔧 Configuring auto-discovery..."
cat > auto-discovery-config.json << 'EOF'
{
  "enabled": true,
  "movies_per_run": 10,
  "min_vote_average": 7.0,
  "min_vote_count": 1000,
  "priority": 5,
  "bypass_torrent_search": true,
  "include_year_in_title": true,
  "prefer_classic_movies": false,
  "max_pages": 50,
  "last_run": null,
  "total_added": 0
}
EOF

echo "✅ Auto-discovery enabled!"

# Step 4: Clean up disk space
echo ""
echo "🧹 Cleaning up disk space..."
echo "----------------------------------------------------------------"

# Show current disk usage
echo "Before cleanup:"
du -sh server/torrents/ 2>/dev/null || echo "   No torrent dir"
du -sh server/season-packs/ 2>/dev/null || echo "   No season-pack dir"

# Delete old files (older than 1 day)
find server/torrents -type f -mtime +1 -delete 2>/dev/null || true
find server/torrents -type d -empty -delete 2>/dev/null || true
find server/season-packs -type f -mtime +7 -delete 2>/dev/null || true
find server/season-packs -type d -empty -delete 2>/dev/null || true

echo ""
echo "After cleanup:"
du -sh server/torrents/ 2>/dev/null || echo "   No torrent dir"
du -sh server/season-packs/ 2>/dev/null || echo "   No season-pack dir"

df -h /opt | grep -E "Filesystem|/opt"

# Step 5: Run auto-discovery
echo ""
echo "================================================================"
echo "🚀 Running auto-discovery..."
echo "================================================================"
echo ""

# Check which discovery script exists
if [ -f "auto-movie-discovery-bypass.py" ]; then
    echo "📦 Using auto-movie-discovery-bypass.py"
    python3 auto-movie-discovery-bypass.py
elif [ -f "auto-movie-discovery.py" ]; then
    echo "📦 Using auto-movie-discovery.py"
    python3 auto-movie-discovery.py
else
    echo "❌ No auto-discovery script found!"
    exit 1
fi

# Step 6: Show final status
echo ""
echo "================================================================"
echo "📊 Final Queue Status:"
echo "================================================================"
sleep 2  # Wait for database to update

sqlite3 server/database/videos.db << 'EOF'
SELECT status, COUNT(*) as count 
FROM videos 
GROUP BY status;
EOF

echo ""
echo "================================================================"
echo "✅ Cleanup and discovery complete!"
echo "================================================================"
echo ""
echo "💡 Next steps:"
echo "   1. Monitor queue: http://91.98.78.170:3001/queue.html"
echo "   2. Check logs: pm2 logs filemoon-uploader --lines 50"
echo "   3. Watch progress: watch -n 5 'curl -s http://91.98.78.170:3001/api/stats -H \"X-API-Key: monstermunchers_secret_2025\" | jq'"
echo ""
