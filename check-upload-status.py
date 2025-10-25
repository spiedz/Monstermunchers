#!/usr/bin/env python3

import sqlite3

def check_upload_status():
    print('🔍 Checking upload status after smart fix...\n')
    
    db = sqlite3.connect('./server/database/videos.db')
    cursor = db.cursor()
    
    # Check Last of Us S01 episodes
    cursor.execute('''
        SELECT id, title, status, upload_progress
        FROM videos 
        WHERE title LIKE '%Last of Us%' 
        AND title LIKE '%S01%'
        ORDER BY id
    ''')
    
    episodes = cursor.fetchall()
    
    print(f'📋 Last of Us S01 episodes ({len(episodes)}):')
    for video_id, title, status, progress in episodes:
        status_icon = "🚀" if status == "uploading" else "⏳" if status == "queued" else "✅" if status == "completed" else "❌"
        print(f'   {status_icon} ID {video_id}: {title} | {status} | Progress: {progress}%')
    
    # Check overall upload activity
    cursor.execute('SELECT status, COUNT(*) FROM videos GROUP BY status ORDER BY COUNT(*) DESC')
    print(f'\n📊 Overall Status:')
    for status, count in cursor.fetchall():
        print(f'   {status}: {count}')
    
    # Check if upload process is working
    cursor.execute('SELECT COUNT(*) FROM videos WHERE status = "uploading"')
    currently_uploading = cursor.fetchone()[0]
    
    if currently_uploading > 0:
        print(f'\n✅ Upload process is active: {currently_uploading} videos uploading')
    else:
        print(f'\n⚠️ No videos currently uploading - upload process may not be running')
    
    db.close()

if __name__ == '__main__':
    check_upload_status()




