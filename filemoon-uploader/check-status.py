#!/usr/bin/env python3
"""
Check current system status
"""

import sqlite3
import os
from datetime import datetime

def check_status():
    # Connect to database
    script_dir = '/root/filemoon-uploader'
    DB_PATH = os.path.join(script_dir, 'server', 'database', 'videos.db')
    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()

    # Get counts by status
    cursor.execute('SELECT status, COUNT(*) FROM videos GROUP BY status')
    status_counts = dict(cursor.fetchall())

    # Get recent completed videos (last 5)
    cursor.execute('SELECT title, completed_at FROM videos WHERE status = "completed" ORDER BY completed_at DESC LIMIT 5')
    recent_completed = cursor.fetchall()

    # Get currently downloading videos
    cursor.execute('SELECT title, download_progress FROM videos WHERE status = "downloading"')
    downloading = cursor.fetchall()

    # Get currently uploading videos
    cursor.execute('SELECT title, upload_progress FROM videos WHERE status = "uploading"')
    uploading = cursor.fetchall()

    # Get cancelled videos (recently cleared)
    cursor.execute('SELECT COUNT(*) FROM videos WHERE status = "cancelled" AND updated_at > datetime("now", "-1 hour")')
    recently_cancelled = cursor.fetchone()[0]

    conn.close()

    print("📊 CURRENT SYSTEM STATUS:")
    print("=" * 50)
    
    # Status breakdown
    total = sum(status_counts.values())
    print(f"📈 Total Videos: {total}")
    print(f"⏳ Queued: {status_counts.get('queued', 0)}")
    print(f"⬇️  Downloading: {status_counts.get('downloading', 0)}")
    print(f"⬆️  Uploading: {status_counts.get('uploading', 0)}")
    print(f"✅ Completed: {status_counts.get('completed', 0)}")
    print(f"❌ Failed: {status_counts.get('failed', 0)}")
    print(f"⏸️  Paused: {status_counts.get('paused', 0)}")
    print(f"🚫 Cancelled: {status_counts.get('cancelled', 0)} (recently cleared: {recently_cancelled})")
    
    print("\n🔄 CURRENTLY DOWNLOADING:")
    if downloading:
        for title, progress in downloading:
            print(f"  - {title} ({progress*100:.1f}%)")
    else:
        print("  No downloads in progress")
    
    print("\n📤 CURRENTLY UPLOADING:")
    if uploading:
        for title, progress in uploading:
            print(f"  - {title} ({progress*100:.1f}%)")
    else:
        print("  No uploads in progress")
    
    print("\n✅ RECENTLY COMPLETED:")
    if recent_completed:
        for title, completed_at in recent_completed:
            print(f"  - {title} ({completed_at})")
    else:
        print("  No recent completions")

if __name__ == "__main__":
    check_status()


