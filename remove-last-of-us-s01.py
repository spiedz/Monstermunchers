#!/usr/bin/env python3

import sqlite3

def remove_last_of_us_s01():
    print('🗑️ Removing The Last of Us S01 episodes from database...')
    
    db = sqlite3.connect('./server/database/videos.db')
    cursor = db.cursor()
    
    # First, let's see what we're removing
    cursor.execute('''
        SELECT id, title, status, file_path 
        FROM videos 
        WHERE title LIKE '%Last of Us%' 
        AND (title LIKE '%S01%' OR title LIKE '%S1%')
        ORDER BY id
    ''')
    
    episodes = cursor.fetchall()
    
    if not episodes:
        print('✅ No Last of Us S01 episodes found')
        db.close()
        return
    
    print(f'📋 Found {len(episodes)} Last of Us S01 episodes:')
    for video_id, title, status, file_path in episodes:
        file_status = "✅" if file_path and file_path not in ['', 'undefined', 'UNDEFINED'] else "❌"
        print(f'   ID {video_id}: {title} | {status} | {file_status}')
    
    print(f'\n⚠️  About to delete {len(episodes)} episodes...')
    
    # Delete Last of Us S01 episodes
    cursor.execute('''
        DELETE FROM videos 
        WHERE title LIKE '%Last of Us%' 
        AND (title LIKE '%S01%' OR title LIKE '%S1%')
    ''')
    
    deleted_count = cursor.rowcount
    db.commit()
    
    print(f'✅ Successfully deleted {deleted_count} Last of Us S01 episodes')
    
    # Show remaining Last of Us episodes
    cursor.execute('''
        SELECT id, title, status 
        FROM videos 
        WHERE title LIKE '%Last of Us%'
        ORDER BY id
    ''')
    
    remaining = cursor.fetchall()
    
    if remaining:
        print(f'\n📋 Remaining Last of Us episodes ({len(remaining)}):')
        for video_id, title, status in remaining:
            print(f'   ID {video_id}: {title} | {status}')
    else:
        print('\n📋 No Last of Us episodes remaining')
    
    # Show updated status
    cursor.execute('SELECT status, COUNT(*) FROM videos GROUP BY status ORDER BY COUNT(*) DESC')
    print('\n📊 Updated Database Status:')
    for status, count in cursor.fetchall():
        print(f'   {status}: {count}')
    
    db.close()
    print('\n🎉 Last of Us S01 removal completed!')

if __name__ == '__main__':
    remove_last_of_us_s01()




