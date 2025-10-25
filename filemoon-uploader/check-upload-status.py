#!/usr/bin/env python3
"""
Check upload status
"""

import sqlite3

def check_upload_status():
    conn = sqlite3.connect('./server/database/videos.db')
    cursor = conn.cursor()
    
    # Get counts
    cursor.execute('SELECT COUNT(*) FROM videos WHERE status = "uploading"')
    uploading_count = cursor.fetchone()[0]
    
    cursor.execute('SELECT COUNT(*) FROM videos WHERE status = "queued" AND title LIKE "Game of Thrones S05%"')
    s05_queued = cursor.fetchone()[0]
    
    cursor.execute('SELECT COUNT(*) FROM videos WHERE status = "downloading"')
    downloading_count = cursor.fetchone()[0]
    
    print(f'Upload Status:')
    print(f'  Currently uploading: {uploading_count}')
    print(f'  S05 episodes queued: {s05_queued}')
    print(f'  Currently downloading: {downloading_count}')
    
    # Check if S05 episodes are being processed
    if s05_queued > 0:
        cursor.execute('SELECT id, title FROM videos WHERE status = "queued" AND title LIKE "Game of Thrones S05%" LIMIT 3')
        s05_samples = cursor.fetchall()
        print(f'\nS05 episodes in queue:')
        for episode in s05_samples:
            print(f'  - {episode[1]} (ID: {episode[0]})')
    
    conn.close()

if __name__ == "__main__":
    check_upload_status()


