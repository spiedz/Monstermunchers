#!/usr/bin/env python3

import sqlite3

def check_last_of_us_activity():
    print('🔍 Checking Last of Us S01 download activity...\n')
    
    db = sqlite3.connect('./server/database/videos.db')
    cursor = db.cursor()
    
    # Check for any Last of Us episodes in the database
    cursor.execute('''
        SELECT id, title, status, error_message, file_path
        FROM videos 
        WHERE title LIKE '%Last of Us%'
        ORDER BY id DESC
        LIMIT 20
    ''')
    
    episodes = cursor.fetchall()
    
    if episodes:
        print(f'📋 Found {len(episodes)} Last of Us episodes:')
        for video_id, title, status, error, file_path in episodes:
            error_text = f' | Error: {error}' if error else ''
            file_status = "✅" if file_path and file_path not in ['', 'undefined', 'UNDEFINED'] else "❌"
            print(f'   ID {video_id}: {title} | {status} | {file_status}{error_text}')
            if file_path:
                print(f'      File: {file_path}')
            print()
    else:
        print('❌ No Last of Us episodes found in database')
    
    # Check for any failed videos
    cursor.execute('''
        SELECT id, title, status, error_message
        FROM videos 
        WHERE status = 'failed'
        ORDER BY id DESC
        LIMIT 10
    ''')
    
    failed_videos = cursor.fetchall()
    
    if failed_videos:
        print(f'⚠️ Failed videos: {len(failed_videos)}')
        for video_id, title, status, error in failed_videos:
            print(f'   ID {video_id}: {title} | {status}')
            if error:
                print(f'      Error: {error}')
            print()
    else:
        print('✅ No failed videos found')
    
    # Check for any videos with "S01" in the title
    cursor.execute('''
        SELECT id, title, status, error_message
        FROM videos 
        WHERE title LIKE '%S01%' OR title LIKE '%S1%'
        ORDER BY id DESC
        LIMIT 10
    ''')
    
    s01_episodes = cursor.fetchall()
    
    if s01_episodes:
        print(f'📺 S01 episodes found: {len(s01_episodes)}')
        for video_id, title, status, error in s01_episodes:
            print(f'   ID {video_id}: {title} | {status}')
            if error:
                print(f'      Error: {error}')
            print()
    else:
        print('📺 No S01 episodes found')
    
    # Check current status distribution
    cursor.execute('SELECT status, COUNT(*) FROM videos GROUP BY status ORDER BY COUNT(*) DESC')
    print('📊 Current Database Status:')
    for status, count in cursor.fetchall():
        print(f'   {status}: {count}')
    
    db.close()

if __name__ == '__main__':
    check_last_of_us_activity()




