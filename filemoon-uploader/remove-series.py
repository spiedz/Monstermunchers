#!/usr/bin/env python3
"""
Remove specific series from database
"""

import sqlite3
import os

def remove_series():
    db_path = "./server/database/videos.db"
    
    print("🗑️  Removing Game of Thrones, Breaking Bad, and The Walking Dead from database...")
    
    # Connect to database
    conn = sqlite3.connect(db_path)
    cursor = conn.cursor()
    
    # Get initial count
    cursor.execute("SELECT COUNT(*) FROM videos")
    initial_count = cursor.fetchone()[0]
    print(f"📊 Total videos in database: {initial_count}")
    
    # Series to remove
    series_to_remove = [1399, 1396, 1402]  # Game of Thrones, Breaking Bad, The Walking Dead
    series_names = {
        1399: 'Game of Thrones',
        1396: 'Breaking Bad', 
        1402: 'The Walking Dead'
    }
    
    removed_count = 0
    
    for tmdb_id in series_to_remove:
        # Find videos for this series
        cursor.execute("SELECT id, title, status FROM videos WHERE tmdb_id = ?", (tmdb_id,))
        series_videos = cursor.fetchall()
        
        if series_videos:
            print(f"\n📺 Found {len(series_videos)} videos for {series_names[tmdb_id]} (TMDB ID: {tmdb_id})")
            
            for video_id, title, status in series_videos:
                print(f"   - {title} (ID: {video_id}, Status: {status})")
                
                # Mark as cancelled instead of deleting to preserve data integrity
                cursor.execute("""
                    UPDATE videos 
                    SET status = 'cancelled', 
                        error_message = 'Removed for autonomous system testing',
                        updated_at = datetime('now')
                    WHERE id = ?
                """, (video_id,))
                
                removed_count += 1
        else:
            print(f"   ⏭️  No videos found for {series_names[tmdb_id]} (TMDB ID: {tmdb_id})")
    
    # Commit changes
    conn.commit()
    
    # Get updated count
    cursor.execute("SELECT COUNT(*) FROM videos")
    updated_count = cursor.fetchone()[0]
    
    # Check remaining series
    cursor.execute("SELECT COUNT(*) FROM videos WHERE tmdb_id IN (1399, 1396, 1402)")
    remaining_series = cursor.fetchone()[0]
    
    conn.close()
    
    print(f"\n✅ Removed {removed_count} videos from database")
    print("   Note: Videos marked as 'cancelled' to preserve data integrity")
    print(f"📊 Updated total videos: {updated_count}")
    print(f"📊 Remaining series videos: {remaining_series}")

if __name__ == "__main__":
    remove_series()


