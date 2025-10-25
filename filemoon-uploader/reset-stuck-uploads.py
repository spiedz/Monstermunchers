#!/usr/bin/env python3
"""
Reset stuck uploads back to queued status
"""

import sqlite3
import os

def reset_stuck_uploads():
    """Reset stuck uploads back to queued status"""
    
    # Connect to database
    db_path = os.path.join('server', 'database', 'videos.db')
    conn = sqlite3.connect(db_path)
    cursor = conn.cursor()
    
    try:
        # Find stuck uploads (uploading status with 0% progress)
        cursor.execute("""
            SELECT id, title, upload_progress, created_at 
            FROM videos 
            WHERE status = 'uploading' 
            AND (upload_progress IS NULL OR upload_progress = 0)
            ORDER BY id DESC
        """)
        
        stuck_uploads = cursor.fetchall()
        
        if not stuck_uploads:
            print("✅ No stuck uploads found")
            return True
        
        print(f"🔍 Found {len(stuck_uploads)} stuck uploads:")
        for video in stuck_uploads:
            progress = video[2] if video[2] is not None else 0
            print(f"  ID: {video[0]} | {video[1]} | Progress: {progress}%")
        
        print(f"\n⚠️  About to reset {len(stuck_uploads)} stuck uploads to 'queued' status")
        
        # Reset stuck uploads to queued
        cursor.execute("""
            UPDATE videos 
            SET status = 'queued',
                upload_progress = 0.0,
                error_message = NULL
            WHERE status = 'uploading' 
            AND (upload_progress IS NULL OR upload_progress = 0)
        """)
        
        updated_count = cursor.rowcount
        conn.commit()
        
        print(f"✅ Successfully reset {updated_count} stuck uploads to 'queued' status")
        
        # Verify reset
        cursor.execute("""
            SELECT COUNT(*) FROM videos 
            WHERE status = 'uploading' 
            AND (upload_progress IS NULL OR upload_progress = 0)
        """)
        
        remaining_stuck = cursor.fetchone()[0]
        
        if remaining_stuck == 0:
            print("✅ All stuck uploads have been reset")
        else:
            print(f"⚠️  Warning: {remaining_stuck} stuck uploads still remain")
        
        return True
        
    except Exception as e:
        print(f"❌ Error resetting stuck uploads: {e}")
        conn.rollback()
        return False
    finally:
        conn.close()

if __name__ == "__main__":
    success = reset_stuck_uploads()
    exit(0 if success else 1)

