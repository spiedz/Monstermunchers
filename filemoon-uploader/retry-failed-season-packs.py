#!/usr/bin/env python3
"""
Retry failed season packs by resetting them to queued status
"""

import sqlite3

def retry_failed_season_packs():
    conn = sqlite3.connect('./server/database/videos.db')
    cursor = conn.cursor()
    
    # Get failed season packs
    cursor.execute("""
        SELECT id, title, status, error_message
        FROM videos 
        WHERE type = 'season_pack' 
        AND (status = 'failed' OR error_message LIKE '%Torrent no longer exists%')
        ORDER BY id
    """)
    failed_packs = cursor.fetchall()
    
    print(f'Found {len(failed_packs)} failed season packs:')
    
    for pack in failed_packs:
        print(f'  ID: {pack[0]}, Title: {pack[1]}')
        print(f'      Status: {pack[2]}, Error: {pack[3][:50] if pack[3] else "None"}...')
        
        # Reset to queued status to retry
        cursor.execute("""
            UPDATE videos 
            SET status = 'queued', 
                error_message = NULL,
                torrent_magnet = NULL,
                torrent_hash = NULL,
                download_progress = 0.0,
                upload_progress = 0.0,
                updated_at = datetime('now')
            WHERE id = ?
        """, (pack[0],))
        
        print(f'      ✅ Reset to queued status for retry')
    
    conn.commit()
    conn.close()
    
    print(f'\n✅ Reset {len(failed_packs)} failed season packs for retry')

if __name__ == "__main__":
    retry_failed_season_packs()


