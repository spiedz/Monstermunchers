#!/usr/bin/env python3
"""
Fix Auto-Discovery Bugs Script
Fixes movies that were incorrectly marked as TV shows
"""

import sqlite3
import os
import sys

DB_PATH = os.path.join(os.path.dirname(__file__), 'server/database/videos.db')

def fix_incorrect_type_detection():
    """Fix movies that were incorrectly detected as TV shows"""
    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()
    
    # Find videos with type='tv' but no season/episode (incorrectly detected)
    cursor.execute("""
        SELECT id, title, type, season, episode, status
        FROM videos
        WHERE type = 'tv' 
          AND (season IS NULL OR episode IS NULL)
          AND status != 'completed'
    """)
    
    incorrect_videos = cursor.fetchall()
    
    if not incorrect_videos:
        print("✅ No incorrectly typed videos found!")
        conn.close()
        return
    
    print(f"🔍 Found {len(incorrect_videos)} videos with incorrect type detection:")
    print("=" * 60)
    
    fixed_count = 0
    
    for video_id, title, video_type, season, episode, status in incorrect_videos:
        print(f"\n[{video_id}] {title}")
        print(f"   Current: type='{video_type}', season={season}, episode={episode}")
        print(f"   Status: {status}")
        
        # Check if title matches S##E## pattern
        import re
        if re.search(r'\bS\d+E\d+\b', title, re.IGNORECASE):
            print(f"   ⚠️  Title contains S##E## - keeping as TV show")
            continue
        
        # Fix: Change type to 'movie'
        cursor.execute("""
            UPDATE videos
            SET type = 'movie',
                season = NULL,
                episode = NULL
            WHERE id = ?
        """, (video_id,))
        
        fixed_count += 1
        print(f"   ✅ FIXED: Changed type to 'movie'")
    
    conn.commit()
    conn.close()
    
    print("\n" + "=" * 60)
    print(f"📊 Summary: Fixed {fixed_count} videos")
    print("=" * 60)

def fix_failed_validation_errors():
    """Fix videos that failed with 'episode created before season pack download' error"""
    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()
    
    # Find videos with this specific error
    cursor.execute("""
        SELECT id, title, type, status, error_message
        FROM videos
        WHERE status = 'failed'
          AND error_message LIKE '%episode created before season pack download%'
    """)
    
    failed_videos = cursor.fetchall()
    
    if not failed_videos:
        print("\n✅ No validation error videos found!")
        conn.close()
        return
    
    print(f"\n🔍 Found {len(failed_videos)} videos with validation errors:")
    print("=" * 60)
    
    fixed_count = 0
    
    for video_id, title, video_type, status, error_msg in failed_videos:
        print(f"\n[{video_id}] {title}")
        print(f"   Type: {video_type}")
        print(f"   Error: {error_msg}")
        
        # These should be movies, not TV shows
        if video_type == 'tv':
            cursor.execute("""
                UPDATE videos
                SET type = 'movie',
                    status = 'queued',
                    season = NULL,
                    episode = NULL,
                    error_message = NULL,
                    download_progress = 0,
                    upload_progress = 0
                WHERE id = ?
            """, (video_id,))
            
            fixed_count += 1
            print(f"   ✅ FIXED: Reset to 'movie' type and queued for retry")
        else:
            print(f"   ⚠️  Already type='{video_type}' - skipping")
    
    conn.commit()
    conn.close()
    
    print("\n" + "=" * 60)
    print(f"📊 Summary: Fixed {fixed_count} validation error videos")
    print("=" * 60)

def main():
    print("🛠️  Auto-Discovery Bug Fix Tool")
    print("=" * 60)
    
    if not os.path.exists(DB_PATH):
        print(f"❌ Database not found: {DB_PATH}")
        sys.exit(1)
    
    print(f"📂 Database: {DB_PATH}\n")
    
    # Fix #1: Incorrect type detection
    fix_incorrect_type_detection()
    
    # Fix #2: Failed validation errors
    fix_failed_validation_errors()
    
    print("\n✅ All fixes applied!")
    print("\n💡 Next steps:")
    print("   1. Restart the filemoon-uploader service")
    print("   2. The fixed videos will be automatically retried")
    print("   3. Monitor the queue to ensure they process correctly")

if __name__ == '__main__':
    try:
        main()
    except Exception as e:
        print(f"\n❌ Fatal error: {e}")
        import traceback
        traceback.print_exc()
        sys.exit(1)
