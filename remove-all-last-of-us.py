#!/usr/bin/env python3

import sqlite3

def remove_all_last_of_us():
    print('🗑️ Removing all Last of Us episodes from database...\n')
    
    db = sqlite3.connect('./server/database/videos.db')
    cursor = db.cursor()
    
    # First, let's see what we're removing
    cursor.execute('''
        SELECT id, title, status, upload_progress
        FROM videos 
        WHERE title LIKE '%Last of Us%' 
        ORDER BY id
    ''')
    
    episodes = cursor.fetchall()
    
    if not episodes:
        print('✅ No Last of Us episodes found')
        db.close()
        return
    
    print(f'📋 Found {len(episodes)} Last of Us episodes to remove:')
    for video_id, title, status, progress in episodes:
        status_icon = "🚀" if status == "uploading" else "⏳" if status == "queued" else "✅" if status == "completed" else "❌"
        print(f'   {status_icon} ID {video_id}: {title} | {status} | Progress: {progress}%')
    
    print(f'\n⚠️  About to delete {len(episodes)} Last of Us episodes...')
    
    # Delete all Last of Us episodes
    cursor.execute('''
        DELETE FROM videos 
        WHERE title LIKE '%Last of Us%'
    ''')
    
    deleted_count = cursor.rowcount
    db.commit()
    
    print(f'✅ Successfully deleted {deleted_count} Last of Us episodes')
    
    # Show updated status
    cursor.execute('SELECT status, COUNT(*) FROM videos GROUP BY status ORDER BY COUNT(*) DESC')
    print('\n📊 Updated Database Status:')
    for status, count in cursor.fetchall():
        print(f'   {status}: {count}')
    
    # Check if any Last of Us episodes remain
    cursor.execute('SELECT COUNT(*) FROM videos WHERE title LIKE "%Last of Us%"')
    remaining = cursor.fetchone()[0]
    
    if remaining == 0:
        print('\n✅ All Last of Us episodes successfully removed')
    else:
        print(f'\n⚠️  {remaining} Last of Us episodes still remain')
    
    db.close()
    print('\n🎉 Last of Us removal completed!')

if __name__ == '__main__':
    remove_all_last_of_us()




