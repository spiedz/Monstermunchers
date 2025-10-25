#!/usr/bin/env python3
"""
Check Game of Thrones S01 episodes status
"""

import sqlite3

def check_episodes():
    conn = sqlite3.connect('./server/database/videos.db')
    cursor = conn.cursor()
    
    cursor.execute("""
        SELECT id, title, status, file_path, download_progress, upload_progress 
        FROM videos 
        WHERE title LIKE 'Game of Thrones S01%' AND type = 'tv' 
        ORDER BY episode
    """)
    episodes = cursor.fetchall()
    
    print('Game of Thrones S01 Episodes:')
    for ep in episodes:
        file_name = ep[3].split('/')[-1] if ep[3] else 'None'
        print(f'  ID: {ep[0]}, Title: {ep[1]}, Status: {ep[2]}, File: {file_name}')
        print(f'      Download: {ep[4]*100:.1f}%, Upload: {ep[5]*100:.1f}%')
    
    conn.close()

if __name__ == "__main__":
    check_episodes()


