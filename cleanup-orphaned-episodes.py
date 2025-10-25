#!/usr/bin/env python3

import sqlite3

def cleanup_orphaned_episodes():
    print('🧹 Cleaning up orphaned episodes...')
    
    db = sqlite3.connect('./server/database/videos.db')
    cursor = db.cursor()
    
    # Count orphaned episodes first
    cursor.execute('''
        SELECT COUNT(*) 
        FROM videos 
        WHERE (file_path IS NULL OR file_path = '' OR file_path = 'undefined' OR file_path = 'UNDEFINED') 
        AND (type = 'tv' OR type = 'series')
        AND status IN ('failed', 'queued')
    ''')
    orphaned_count = cursor.fetchone()[0]
    
    print(f'   Found {orphaned_count} orphaned episodes to clean up')
    
    if orphaned_count > 0:
        # Delete orphaned episodes
        cursor.execute('''
            DELETE FROM videos 
            WHERE (file_path IS NULL OR file_path = '' OR file_path = 'undefined' OR file_path = 'UNDEFINED') 
            AND (type = 'tv' OR type = 'series')
            AND status IN ('failed', 'queued')
        ''')
        
        deleted_count = cursor.rowcount
        db.commit()
        
        print(f'✅ Cleaned up {deleted_count} orphaned episodes')
    else:
        print('✅ No orphaned episodes found')
    
    # Show updated status
    cursor.execute('SELECT status, COUNT(*) FROM videos GROUP BY status ORDER BY COUNT(*) DESC')
    print('\n📊 Updated Status:')
    for status, count in cursor.fetchall():
        print(f'   {status}: {count}')
    
    db.close()

if __name__ == '__main__':
    cleanup_orphaned_episodes()




