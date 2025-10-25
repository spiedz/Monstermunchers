#!/usr/bin/env python3
"""
Fix stuck S05 episodes by resetting them to queued status
"""

import sqlite3

def fix_s05_uploads():
    conn = sqlite3.connect('./server/database/videos.db')
    cursor = conn.cursor()
    
    # Get stuck S05 episodes (downloading with 100% download progress)
    cursor.execute("""
        SELECT id, title, status, download_progress, upload_progress
        FROM videos 
        WHERE title LIKE 'Game of Thrones S05%' 
        AND status = 'downloading' 
        AND download_progress >= 1.0
        ORDER BY id
    """)
    stuck_episodes = cursor.fetchall()
    
    print(f'Found {len(stuck_episodes)} stuck S05 episodes:')
    
    for episode in stuck_episodes:
        print(f'  ID: {episode[0]}, Title: {episode[1]}')
        print(f'      Download: {episode[3]*100:.1f}%, Upload: {episode[4]*100:.1f}%')
        
        # Reset to queued status to trigger upload process
        cursor.execute("""
            UPDATE videos 
            SET status = 'queued', 
                upload_progress = 0.0,
                updated_at = datetime('now')
            WHERE id = ?
        """, (episode[0],))
        
        print(f'      ✅ Reset to queued status')
    
    conn.commit()
    conn.close()
    
    print(f'\n✅ Fixed {len(stuck_episodes)} stuck S05 episodes')

if __name__ == "__main__":
    fix_s05_uploads()


