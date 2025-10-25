#!/usr/bin/env python3
"""
Fix Rick and Morty S07E07 single episode that was incorrectly processed as season pack
"""

import sqlite3
import os
import sys

def fix_rick_morty_single_episode():
    """Fix the Rick and Morty single episode that was processed as season pack"""
    
    # Connect to database
    db_path = os.path.join('server', 'database', 'videos.db')
    conn = sqlite3.connect(db_path)
    cursor = conn.cursor()
    
    try:
        # Find the Rick and Morty season pack that failed
        cursor.execute("""
            SELECT * FROM videos 
            WHERE title LIKE '%Rick and Morty%' 
            AND type = 'season_pack' 
            AND status = 'failed'
            ORDER BY created_at DESC 
            LIMIT 1
        """)
        
        season_pack = cursor.fetchone()
        
        if not season_pack:
            print("❌ No failed Rick and Morty season pack found")
            return False
        
        print(f"🎬 Found failed season pack:")
        print(f"   ID: {season_pack[0]}")
        print(f"   Title: {season_pack[1]}")
        print(f"   Status: {season_pack[8]}")
        print(f"   File Path: {season_pack[7]}")
        
        # Check if the file path exists and is a file
        file_path = season_pack[7]
        if not file_path or file_path == 'UNDEFINED':
            print("❌ No file path found for season pack")
            return False
        
        if not os.path.exists(file_path):
            print(f"❌ File does not exist: {file_path}")
            return False
        
        if not os.path.isfile(file_path):
            print(f"❌ Path is not a file: {file_path}")
            return False
        
        print(f"✅ File exists and is a single file: {os.path.basename(file_path)}")
        
        # Convert season pack to individual episode
        cursor.execute("""
            UPDATE videos 
            SET type = 'tv',
                status = 'completed',
                download_progress = 1.0,
                upload_progress = 0.0,
                error_message = NULL,
                season = 7,
                episode = 7
            WHERE id = ?
        """, (season_pack[0],))
        
        conn.commit()
        
        print(f"✅ Converted season pack to individual episode:")
        print(f"   Type: season_pack → tv")
        print(f"   Status: failed → completed")
        print(f"   Season: 7, Episode: 7")
        print(f"   File: {os.path.basename(file_path)}")
        
        return True
        
    except Exception as e:
        print(f"❌ Error: {e}")
        return False
    finally:
        conn.close()

if __name__ == "__main__":
    success = fix_rick_morty_single_episode()
    sys.exit(0 if success else 1)

