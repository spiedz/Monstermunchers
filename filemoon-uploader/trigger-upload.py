#!/usr/bin/env python3
"""
Manually trigger upload for Game of Thrones episodes
"""

import sqlite3

def trigger_upload():
    conn = sqlite3.connect('./server/database/videos.db')
    cursor = conn.cursor()
    
    # Get Game of Thrones S01 episodes that are stuck in downloading
    cursor.execute("""
        SELECT id, title, status, download_progress, upload_progress, file_path
        FROM videos 
        WHERE title LIKE 'Game of Thrones S01%' 
        AND type = 'tv' 
        AND status = 'downloading'
        AND download_progress >= 1.0
        ORDER BY episode
    """)
    episodes = cursor.fetchall()
    
    print(f'Found {len(episodes)} episodes ready for upload:')
    
    for ep in episodes:
        print(f'  ID: {ep[0]}, Title: {ep[1]}, Status: {ep[2]}, Download: {ep[3]*100:.1f}%, Upload: {ep[4]*100:.1f}%')
        
        # Update status to uploading to trigger upload process
        cursor.execute("""
            UPDATE videos 
            SET status = 'uploading', 
                upload_progress = 0.0,
                updated_at = datetime('now')
            WHERE id = ?
        """, (ep[0],))
        
        print(f'    ✅ Updated to uploading status')
    
    conn.commit()
    conn.close()
    
    print(f'\n✅ Updated {len(episodes)} episodes to uploading status')

if __name__ == "__main__":
    trigger_upload()


