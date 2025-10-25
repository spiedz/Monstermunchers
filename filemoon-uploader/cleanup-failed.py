#!/usr/bin/env python3
"""
Clean up failed videos from the database
"""

import sqlite3

def cleanup_failed():
    conn = sqlite3.connect('./server/database/videos.db')
    cursor = conn.cursor()
    
    # Get failed videos
    cursor.execute("""
        SELECT id, title, status, error_message, type
        FROM videos 
        WHERE status = 'failed' 
        ORDER BY id
    """)
    failed = cursor.fetchall()
    
    print(f'Found {len(failed)} failed videos:')
    
    for video in failed:
        error = video[3][:60] + '...' if video[3] and len(video[3]) > 60 else video[3] or 'None'
        print(f'  ID: {video[0]}, Title: {video[1]}, Type: {video[4]}, Error: {error}')
    
    if len(failed) > 0:
        # Delete failed videos
        cursor.execute("DELETE FROM videos WHERE status = 'failed'")
        conn.commit()
        print(f'\n✅ Deleted {len(failed)} failed videos')
    else:
        print('\n✅ No failed videos to clean up')
    
    conn.close()

if __name__ == "__main__":
    cleanup_failed()


