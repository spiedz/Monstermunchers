#!/usr/bin/env python3
"""
Delete all Stranger Things entries from the database
"""

import sqlite3
import os

def delete_stranger_things():
    """Delete all Stranger Things videos from the database"""
    
    # Connect to database
    db_path = os.path.join('server', 'database', 'videos.db')
    conn = sqlite3.connect(db_path)
    cursor = conn.cursor()
    
    try:
        # First, let's see what Stranger Things entries exist
        cursor.execute("""
            SELECT id, title, type, status, season, episode 
            FROM videos 
            WHERE title LIKE '%Stranger Things%' 
            ORDER BY id
        """)
        
        stranger_things = cursor.fetchall()
        
        if not stranger_things:
            print("❌ No Stranger Things entries found in database")
            return True
        
        print(f"🎬 Found {len(stranger_things)} Stranger Things entries:")
        for video in stranger_things:
            episode_info = ""
            if video[2] == 'tv' and video[4] and video[5]:
                episode_info = f" S{video[4]:02d}E{video[5]:02d}"
            print(f"  ID: {video[0]} | {video[1]}{episode_info} | Type: {video[2]} | Status: {video[3]}")
        
        print(f"\n⚠️  WARNING: About to delete {len(stranger_things)} Stranger Things entries!")
        print("   This action cannot be undone.")
        
        # Confirm deletion
        confirm = input("\nType 'DELETE' to confirm: ")
        if confirm != 'DELETE':
            print("❌ Deletion cancelled")
            return False
        
        # Delete all Stranger Things entries
        cursor.execute("""
            DELETE FROM videos 
            WHERE title LIKE '%Stranger Things%'
        """)
        
        deleted_count = cursor.rowcount
        conn.commit()
        
        print(f"✅ Successfully deleted {deleted_count} Stranger Things entries")
        
        # Verify deletion
        cursor.execute("""
            SELECT COUNT(*) FROM videos 
            WHERE title LIKE '%Stranger Things%'
        """)
        
        remaining_count = cursor.fetchone()[0]
        
        if remaining_count == 0:
            print("✅ All Stranger Things entries have been removed")
        else:
            print(f"⚠️  Warning: {remaining_count} Stranger Things entries still remain")
        
        return True
        
    except Exception as e:
        print(f"❌ Error deleting Stranger Things entries: {e}")
        conn.rollback()
        return False
    finally:
        conn.close()

if __name__ == "__main__":
    success = delete_stranger_things()
    exit(0 if success else 1)

