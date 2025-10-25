#!/usr/bin/env python3
"""
Check current system status
"""

import sqlite3

def check_status():
    conn = sqlite3.connect('./server/database/videos.db')
    cursor = conn.cursor()
    
    # Get uploading videos
    cursor.execute("""
        SELECT id, title, status, download_progress, upload_progress, file_path
        FROM videos 
        WHERE status = 'uploading' 
        ORDER BY id
    """)
    uploading = cursor.fetchall()
    
    print('Currently Uploading:')
    for video in uploading:
        file_name = video[5].split('/')[-1] if video[5] else 'No file'
        print(f'  ID: {video[0]}, Title: {video[1]}')
        print(f'      Download: {video[3]*100:.1f}%, Upload: {video[4]*100:.1f}%')
        print(f'      File: {file_name}')
    
    # Get queued season packs
    cursor.execute("""
        SELECT id, title, status, error_message
        FROM videos 
        WHERE type = 'season_pack' AND status = 'queued'
        ORDER BY id
        LIMIT 5
    """)
    queued = cursor.fetchall()
    
    print(f'\nQueued Season Packs (showing first 5):')
    for video in queued:
        error = video[3][:50] + '...' if video[3] and len(video[3]) > 50 else video[3] or 'None'
        print(f'  ID: {video[0]}, Title: {video[1]}, Error: {error}')
    
    # Get recent completed videos
    cursor.execute("""
        SELECT id, title, status, completed_at
        FROM videos 
        WHERE status = 'completed' 
        ORDER BY completed_at DESC
        LIMIT 5
    """)
    completed = cursor.fetchall()
    
    print(f'\nRecently Completed (last 5):')
    for video in completed:
        completed_time = video[3][:19] if video[3] else 'Unknown'
        print(f'  ID: {video[0]}, Title: {video[1]}, Completed: {completed_time}')
    
    conn.close()

if __name__ == "__main__":
    check_status()


