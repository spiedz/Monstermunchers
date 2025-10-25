#!/usr/bin/env python3
"""
Check the current queue status
"""

import sqlite3

def check_queue():
    conn = sqlite3.connect('./server/database/videos.db')
    cursor = conn.cursor()
    
    # Get total counts
    cursor.execute('SELECT COUNT(*) FROM videos WHERE type = "season_pack" AND status = "queued"')
    queued_count = cursor.fetchone()[0]
    
    cursor.execute('SELECT COUNT(*) FROM videos WHERE type = "season_pack" AND status = "downloading"')
    downloading_count = cursor.fetchone()[0]
    
    cursor.execute('SELECT COUNT(*) FROM videos WHERE type = "season_pack" AND status = "completed"')
    completed_count = cursor.fetchone()[0]
    
    print(f'Season Pack Status:')
    print(f'  Queued: {queued_count}')
    print(f'  Downloading: {downloading_count}')
    print(f'  Completed: {completed_count}')
    
    # Get recent season packs
    cursor.execute('SELECT title FROM videos WHERE type = "season_pack" AND status = "queued" ORDER BY id DESC LIMIT 15')
    recent_packs = cursor.fetchall()
    
    print(f'\nRecent queued season packs:')
    for pack in recent_packs:
        print(f'  - {pack[0]}')
    
    conn.close()

if __name__ == "__main__":
    check_queue()


