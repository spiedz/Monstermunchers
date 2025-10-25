#!/usr/bin/env python3
"""
Remove All Failed Videos & Restart Auto-Discovery
Cleans up failed videos and triggers a fresh discovery run
"""

import sqlite3
import os
import sys
import requests
import json
import time

DB_PATH = os.path.join(os.path.dirname(__file__), 'server/database/videos.db')
CONFIG_FILE = os.path.join(os.path.dirname(__file__), 'auto-discovery-config.json')
API_URL = 'http://91.98.78.170:3001'
API_KEY = 'monstermunchers_secret_2025'

def remove_all_failed():
    """Delete all failed videos from database"""
    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()
    
    # Count failed videos first
    cursor.execute("SELECT COUNT(*) FROM videos WHERE status = 'failed'")
    failed_count = cursor.fetchone()[0]
    
    if failed_count == 0:
        print("✅ No failed videos found!")
        conn.close()
        return 0
    
    print(f"🗑️  Found {failed_count} failed videos")
    print("=" * 60)
    
    # Show some examples
    cursor.execute("""
        SELECT id, title, error_message 
        FROM videos 
        WHERE status = 'failed' 
        LIMIT 10
    """)
    
    examples = cursor.fetchall()
    print("\n📋 Sample failed videos:")
    for video_id, title, error in examples:
        print(f"   [{video_id}] {title}")
        if error:
            error_short = error[:80] + "..." if len(error) > 80 else error
            print(f"       Error: {error_short}")
    
    if failed_count > 10:
        print(f"   ... and {failed_count - 10} more")
    
    # Confirm deletion
    print("\n" + "=" * 60)
    confirmation = input(f"⚠️  Delete ALL {failed_count} failed videos? (yes/no): ")
    
    if confirmation.lower() != 'yes':
        print("❌ Deletion cancelled")
        conn.close()
        return 0
    
    # Delete all failed videos
    cursor.execute("DELETE FROM videos WHERE status = 'failed'")
    deleted = cursor.rowcount
    
    # Also delete logs for failed videos
    cursor.execute("""
        DELETE FROM logs 
        WHERE video_id NOT IN (SELECT id FROM videos)
    """)
    
    conn.commit()
    conn.close()
    
    print(f"\n✅ Deleted {deleted} failed videos")
    return deleted

def enable_auto_discovery():
    """Enable auto-discovery and configure it"""
    if os.path.exists(CONFIG_FILE):
        with open(CONFIG_FILE, 'r') as f:
            config = json.load(f)
    else:
        config = {}
    
    # Update config
    config.update({
        'enabled': True,
        'movies_per_run': 10,
        'min_vote_average': 7.0,
        'min_vote_count': 1000,
        'priority': 5,
        'bypass_torrent_search': True,
        'include_year_in_title': True,
        'prefer_classic_movies': False,
        'max_pages': 50
    })
    
    with open(CONFIG_FILE, 'w') as f:
        json.dump(config, f, indent=2)
    
    print(f"\n✅ Auto-discovery enabled!")
    print(f"   Config: {CONFIG_FILE}")
    print(f"   Movies per run: {config['movies_per_run']}")

def run_auto_discovery():
    """Trigger auto-discovery script"""
    print("\n" + "=" * 60)
    print("🚀 Running auto-discovery...")
    print("=" * 60 + "\n")
    
    # Import and run the discovery script
    try:
        # Try the bypass version first (better for adding movies)
        if os.path.exists('auto-movie-discovery-bypass.py'):
            print("📦 Using auto-movie-discovery-bypass.py")
            import subprocess
            result = subprocess.run(
                ['python3', 'auto-movie-discovery-bypass.py'],
                cwd=os.path.dirname(__file__),
                capture_output=True,
                text=True
            )
            
            print(result.stdout)
            if result.stderr:
                print("Errors:", result.stderr)
            
            return result.returncode == 0
        else:
            print("📦 Using auto-movie-discovery.py")
            import subprocess
            result = subprocess.run(
                ['python3', 'auto-movie-discovery.py'],
                cwd=os.path.dirname(__file__),
                capture_output=True,
                text=True
            )
            
            print(result.stdout)
            if result.stderr:
                print("Errors:", result.stderr)
            
            return result.returncode == 0
            
    except Exception as e:
        print(f"❌ Error running discovery: {e}")
        return False

def check_queue_status():
    """Check current queue status via API"""
    try:
        response = requests.get(
            f'{API_URL}/api/stats',
            headers={'X-API-Key': API_KEY},
            timeout=10
        )
        
        if response.status_code == 200:
            stats = response.json()
            print("\n📊 Queue Status:")
            print("=" * 60)
            print(f"   Queued: {stats.get('queued', 0)}")
            print(f"   Downloading: {stats.get('downloading', 0)}")
            print(f"   Uploading: {stats.get('uploading', 0)}")
            print(f"   Completed: {stats.get('completed', 0)}")
            print(f"   Failed: {stats.get('failed', 0)}")
            print("=" * 60)
        else:
            print(f"⚠️  Could not fetch stats (HTTP {response.status_code})")
            
    except Exception as e:
        print(f"⚠️  Could not fetch queue status: {e}")

def main():
    print("🧹 Remove All Failed & Restart Auto-Discovery")
    print("=" * 60 + "\n")
    
    if not os.path.exists(DB_PATH):
        print(f"❌ Database not found: {DB_PATH}")
        sys.exit(1)
    
    # Step 1: Show current status
    check_queue_status()
    
    # Step 2: Remove all failed videos
    deleted = remove_all_failed()
    
    if deleted == 0:
        print("\n💡 No failed videos to clean up")
    
    # Step 3: Enable auto-discovery
    enable_auto_discovery()
    
    # Step 4: Run auto-discovery
    success = run_auto_discovery()
    
    # Step 5: Show final status
    print("\n" + "=" * 60)
    time.sleep(2)  # Wait for database to update
    check_queue_status()
    
    print("\n" + "=" * 60)
    if success:
        print("✅ Auto-discovery completed successfully!")
    else:
        print("⚠️  Auto-discovery completed with warnings")
    
    print("\n💡 Next steps:")
    print("   1. Monitor queue: http://91.98.78.170:3001/queue.html")
    print("   2. Check logs: pm2 logs filemoon-uploader")
    print("   3. Discovery will run automatically every interval")
    print("=" * 60)

if __name__ == '__main__':
    try:
        main()
    except KeyboardInterrupt:
        print('\n\n⚠️  Interrupted by user')
        sys.exit(0)
    except Exception as e:
        print(f'\n❌ Fatal error: {e}')
        import traceback
        traceback.print_exc()
        sys.exit(1)
