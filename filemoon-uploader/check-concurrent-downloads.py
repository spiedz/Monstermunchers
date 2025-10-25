#!/usr/bin/env python3
"""
Check current concurrent downloads
"""

import sqlite3
import os

# Define paths
script_dir = os.path.dirname(__file__)
DB_PATH = os.path.join(script_dir, 'server', 'database', 'videos.db')

def check_concurrent_downloads():
    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()
    
    # Count currently downloading videos
    cursor.execute('SELECT COUNT(*) FROM videos WHERE status = "downloading"')
    downloading_count = cursor.fetchone()[0]
    
    # Count season packs downloading
    cursor.execute('SELECT COUNT(*) FROM videos WHERE type = "season_pack" AND status = "downloading"')
    season_pack_downloading = cursor.fetchone()[0]
    
    # Get list of downloading videos
    cursor.execute('SELECT title FROM videos WHERE status = "downloading" LIMIT 10')
    downloading_videos = cursor.fetchall()
    
    print(f'Currently downloading: {downloading_count} videos')
    print(f'Season packs downloading: {season_pack_downloading}')
    print('\nDownloading videos:')
    for title in downloading_videos:
        print(f'  - {title[0]}')
    
    conn.close()

if __name__ == "__main__":
    check_concurrent_downloads()


