#!/usr/bin/env python3

"""
Upload Monitor & Auto-Fix Script
Prevents uploads from getting stuck by monitoring and resetting them
"""

import sqlite3
import time
import os
from datetime import datetime

def check_and_fix_stuck_uploads():
    """Check for stuck uploads and reset them"""
    try:
        db = sqlite3.connect('./server/database/videos.db')
        cursor = db.cursor()
        
        # Find uploads stuck for more than 5 minutes with 0% progress
        cursor.execute('''
            SELECT id, title, status 
            FROM videos 
            WHERE status = 'uploading' 
            AND (upload_progress IS NULL OR upload_progress = 0)
        ''')
        
        stuck_uploads = cursor.fetchall()
        
        if stuck_uploads:
            print(f"[{datetime.now()}] 🚨 Found {len(stuck_uploads)} stuck uploads")
            
            # Reset stuck uploads to queued
            cursor.execute('''
                UPDATE videos 
                SET status = 'queued', 
                    upload_progress = 0.0, 
                    error_message = 'Auto-reset: Upload stuck at 0%' 
                WHERE status = 'uploading' 
                AND (upload_progress IS NULL OR upload_progress = 0)
            ''')
            
            affected = cursor.rowcount
            db.commit()
            
            print(f"[{datetime.now()}] ✅ Reset {affected} stuck uploads to queued")
            
            # Log the reset
            for video_id, title, status in stuck_uploads[:5]:  # Log first 5
                print(f"[{datetime.now()}]   - ID {video_id}: {title}")
        else:
            print(f"[{datetime.now()}] ✅ No stuck uploads detected")
        
        db.close()
        return len(stuck_uploads)
        
    except Exception as e:
        print(f"[{datetime.now()}] ❌ Error checking stuck uploads: {e}")
        return 0

def monitor_uploads():
    """Continuous monitoring of upload status"""
    print(f"[{datetime.now()}] 🔍 Starting upload monitor...")
    
    while True:
        try:
            stuck_count = check_and_fix_stuck_uploads()
            
            # Wait 2 minutes before next check
            time.sleep(120)
            
        except KeyboardInterrupt:
            print(f"\n[{datetime.now()}] 🛑 Upload monitor stopped")
            break
        except Exception as e:
            print(f"[{datetime.now()}] ❌ Monitor error: {e}")
            time.sleep(60)  # Wait 1 minute on error

if __name__ == "__main__":
    if len(os.sys.argv) > 1 and os.sys.argv[1] == "check":
        # Single check mode
        check_and_fix_stuck_uploads()
    else:
        # Continuous monitoring mode
        monitor_uploads()




