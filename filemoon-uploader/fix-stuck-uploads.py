#!/usr/bin/env python3
"""
Fix stuck uploads by resetting them to queued status
"""

import sqlite3

def fix_stuck_uploads():
    conn = sqlite3.connect('./server/database/videos.db')
    cursor = conn.cursor()
    
    # Get stuck uploading videos (0% upload progress)
    cursor.execute("""
        SELECT id, title, status, download_progress, upload_progress, file_path
        FROM videos 
        WHERE status = 'uploading' 
        AND upload_progress = 0.0
        AND download_progress >= 1.0
        ORDER BY id
    """)
    stuck_videos = cursor.fetchall()
    
    print(f'Found {len(stuck_videos)} stuck uploads:')
    
    for video in stuck_videos:
        print(f'  ID: {video[0]}, Title: {video[1]}')
        print(f'      Download: {video[3]*100:.1f}%, Upload: {video[4]*100:.1f}%')
        print(f'      File: {video[5].split("/")[-1] if video[5] else "No file"}')
        
        # Reset to queued status to trigger upload process
        cursor.execute("""
            UPDATE videos 
            SET status = 'queued', 
                upload_progress = 0.0,
                updated_at = datetime('now')
            WHERE id = ?
        """, (video[0],))
        
        print(f'      ✅ Reset to queued status')
    
    conn.commit()
    conn.close()
    
    print(f'\n✅ Fixed {len(stuck_videos)} stuck uploads')

if __name__ == "__main__":
    fix_stuck_uploads()


