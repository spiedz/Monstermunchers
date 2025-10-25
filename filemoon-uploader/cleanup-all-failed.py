#!/usr/bin/env python3
"""
Clean up all failed videos and reset the system
"""

import sqlite3
import os
from datetime import datetime

# Determine the base directory of the project
script_dir = os.path.dirname(__file__)
base_dir = os.path.abspath(os.path.join(script_dir, '..'))

# Define paths
DB_PATH = os.path.join(script_dir, 'server', 'database', 'videos.db')

def cleanup_all_failed():
    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()
    
    # Get all failed videos
    cursor.execute("SELECT id, title, type, error_message FROM videos WHERE status = 'failed'")
    failed_videos = cursor.fetchall()
    
    if not failed_videos:
        print("No failed videos found.")
        conn.close()
        return
    
    print(f'Found {len(failed_videos)} failed videos:')
    
    # Delete failed videos
    deleted_count = 0
    for video_id, title, video_type, error_message in failed_videos:
        print(f'  Deleting: {title} (ID: {video_id})')
        print(f'      Type: {video_type}, Error: {error_message[:50]}...' if error_message else '      Type: {video_type}')
        cursor.execute("DELETE FROM videos WHERE id = ?", (video_id,))
        deleted_count += 1
    
    # Reset any stuck downloading videos to queued
    cursor.execute("SELECT id, title FROM videos WHERE status = 'downloading'")
    stuck_videos = cursor.fetchall()
    
    if stuck_videos:
        print(f'\nFound {len(stuck_videos)} stuck downloading videos, resetting to queued:')
        for video_id, title in stuck_videos:
            print(f'  Resetting: {title} (ID: {video_id})')
            cursor.execute("""
                UPDATE videos 
                SET status = 'queued', 
                    download_progress = 0.0,
                    upload_progress = 0.0,
                    error_message = NULL,
                    updated_at = ?
                WHERE id = ?
            """, (datetime.now().isoformat(), video_id))
    
    conn.commit()
    conn.close()
    
    print(f'\n✅ Cleanup complete:')
    print(f'   Deleted {deleted_count} failed videos')
    print(f'   Reset {len(stuck_videos)} stuck videos to queued')

if __name__ == "__main__":
    cleanup_all_failed()
