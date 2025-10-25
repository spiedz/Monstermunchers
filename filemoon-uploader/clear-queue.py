#!/usr/bin/env python3
"""
Clear all queued videos from the database
"""

import sqlite3
import os
from datetime import datetime

def clear_queue():
    # Connect to database
    script_dir = '/root/filemoon-uploader'
    DB_PATH = os.path.join(script_dir, 'server', 'database', 'videos.db')
    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()

    # Clear all queued videos (set status to cancelled)
    cursor.execute('UPDATE videos SET status = "cancelled", updated_at = ? WHERE status = "queued"', (datetime.now().isoformat(),))
    affected = cursor.rowcount

    # Also clear any stuck downloading videos that are ready to upload
    cursor.execute('UPDATE videos SET status = "cancelled", updated_at = ? WHERE status = "downloading" AND download_progress >= 1.0 AND upload_progress = 0.0', (datetime.now().isoformat(),))
    affected2 = cursor.rowcount

    # Clear any stuck uploading videos with 0% progress
    cursor.execute('UPDATE videos SET status = "cancelled", updated_at = ? WHERE status = "uploading" AND upload_progress = 0.0', (datetime.now().isoformat(),))
    affected3 = cursor.rowcount

    conn.commit()
    conn.close()

    print(f'✅ Cleared {affected} queued videos')
    print(f'✅ Cleared {affected2} stuck downloading videos') 
    print(f'✅ Cleared {affected3} stuck uploading videos')
    print(f'📊 Total cleared: {affected + affected2 + affected3} videos')

if __name__ == "__main__":
    clear_queue()


