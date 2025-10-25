#!/usr/bin/env python3

import sqlite3
from datetime import datetime, timedelta

def check_last_of_us_activity():
    print('🔍 Checking Last of Us S01 download activity...\n')
    
    db = sqlite3.connect('./server/database/videos.db')
    cursor = db.cursor()
    
    # Check for any Last of Us episodes in the database
    cursor.execute('''
        SELECT id, title, status, error_message, created_at, updated_at, file_path
        FROM videos 
        WHERE title LIKE '%Last of Us%'
        ORDER BY id DESC
        LIMIT 20
    ''')
    
    episodes = cursor.fetchall()
    
    if episodes:
        print(f'📋 Found {len(episodes)} Last of Us episodes:')
        for video_id, title, status, error, created, updated, file_path in episodes:
            error_text = f' | Error: {error}' if error else ''
            file_status = "✅" if file_path and file_path not in ['', 'undefined', 'UNDEFINED'] else "❌"
            print(f'   ID {video_id}: {title} | {status} | {file_status}{error_text}')
            print(f'      Created: {created} | Updated: {updated}')
            if file_path:
                print(f'      File: {file_path}')
            print()
    else:
        print('❌ No Last of Us episodes found in database')
    
    # Check for any failed videos in the last 2 hours
    cursor.execute('''
        SELECT id, title, status, error_message, created_at
        FROM videos 
        WHERE status = 'failed' 
        AND created_at > datetime('now', '-2 hours')
        ORDER BY id DESC
        LIMIT 10
    ''')
    
    recent_failures = cursor.fetchall()
    
    if recent_failures:
        print(f'⚠️ Recent failures (last 2 hours): {len(recent_failures)}')
        for video_id, title, status, error, created in recent_failures:
            print(f'   ID {video_id}: {title} | {status}')
            print(f'      Error: {error}')
            print(f'      Created: {created}')
            print()
    else:
        print('✅ No recent failures found')
    
    # Check for any videos with "S01" in the title
    cursor.execute('''
        SELECT id, title, status, error_message, created_at
        FROM videos 
        WHERE title LIKE '%S01%' OR title LIKE '%S1%'
        ORDER BY id DESC
        LIMIT 10
    ''')
    
    s01_episodes = cursor.fetchall()
    
    if s01_episodes:
        print(f'📺 S01 episodes found: {len(s01_episodes)}')
        for video_id, title, status, error, created in s01_episodes:
            print(f'   ID {video_id}: {title} | {status}')
            if error:
                print(f'      Error: {error}')
            print(f'      Created: {created}')
            print()
    
    # Check current status distribution
    cursor.execute('SELECT status, COUNT(*) FROM videos GROUP BY status ORDER BY COUNT(*) DESC')
    print('📊 Current Database Status:')
    for status, count in cursor.fetchall():
        print(f'   {status}: {count}')
    
    db.close()

if __name__ == '__main__':
    check_last_of_us_activity()




