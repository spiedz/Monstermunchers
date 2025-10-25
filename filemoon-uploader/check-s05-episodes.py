#!/usr/bin/env python3
"""
Check Game of Thrones S05 episodes status
"""

import sqlite3

def check_s05_episodes():
    conn = sqlite3.connect('./server/database/videos.db')
    cursor = conn.cursor()
    
    # Get S05 episodes
    cursor.execute("""
        SELECT id, title, status, download_progress, upload_progress, file_path
        FROM videos 
        WHERE title LIKE 'Game of Thrones S05%' 
        ORDER BY id
    """)
    s05_episodes = cursor.fetchall()
    
    print(f'Game of Thrones S05 Episodes ({len(s05_episodes)} total):')
    for episode in s05_episodes:
        file_name = episode[5].split('/')[-1] if episode[5] else 'No file'
        print(f'  ID: {episode[0]}, Title: {episode[1]}')
        print(f'      Status: {episode[2]}, Download: {episode[3]*100:.1f}%, Upload: {episode[4]*100:.1f}%')
        print(f'      File: {file_name}')
        print()
    
    # Check if they're stuck in downloading status
    stuck_episodes = [ep for ep in s05_episodes if ep[2] == 'downloading' and ep[3] >= 1.0]
    if stuck_episodes:
        print(f'⚠️  Found {len(stuck_episodes)} episodes stuck in downloading status:')
        for episode in stuck_episodes:
            print(f'  - {episode[1]} (ID: {episode[0]})')
    
    conn.close()

if __name__ == "__main__":
    check_s05_episodes()


